-- VectorForge accounts, Pro entitlements, and payment requests.
-- Apply in the Supabase SQL editor or with `supabase db push`.
--
-- Security model:
--   * profiles.plan is the single source of truth for Pro access.
--   * Browser clients (authenticated role) can only SELECT their own profile
--     and payment requests. They cannot write either table or change a plan.
--   * Only SECURITY DEFINER functions called by Edge Functions (service_role)
--     can approve payments and extend Pro.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  plan_expires_at timestamptz,
  plan_source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  user_email text,
  provider text not null check (provider in ('zarinpal', 'crypto')),
  plan_days integer not null default 30 check (plan_days > 0 and plan_days <= 3660),
  amount_usd numeric(10, 2) not null default 4.99,
  currency text not null,
  amount_irr bigint,
  crypto_asset text check (crypto_asset is null or crypto_asset in ('USDT', 'ETH', 'BTC')),
  crypto_network text,
  tx_hash text,
  provider_ref text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  user_note text,
  admin_note text,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payment_requests_user_created_idx
  on public.payment_requests (user_id, created_at desc);

-- One payment row per Zarinpal authority / crypto transaction hash.
create unique index if not exists payment_requests_provider_ref_idx
  on public.payment_requests (provider, provider_ref)
  where provider_ref is not null;

-- Keep updated_at current on every write.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists payment_requests_set_updated_at on public.payment_requests;
create trigger payment_requests_set_updated_at
  before update on public.payment_requests
  for each row execute function public.set_updated_at();

-- Create a Free profile automatically for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for accounts that existed before this migration.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- Row Level Security ---------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.payment_requests enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "payment_requests_select_own" on public.payment_requests;
create policy "payment_requests_select_own" on public.payment_requests
  for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.payment_requests from anon, authenticated;
grant select on table public.profiles to authenticated;
grant select on table public.payment_requests to authenticated;
grant all on table public.profiles to service_role;
grant all on table public.payment_requests to service_role;

-- Internal helper: extend Pro by p_days from whichever is later: now or the
-- current expiry. Keeping the remainder of an active period is intentional.
create or replace function public._apply_pro(
  p_user_id uuid,
  p_days integer,
  p_source text
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expires timestamptz;
begin
  if p_days is null or p_days <= 0 or p_days > 3660 then
    raise exception 'Invalid plan duration';
  end if;

  update public.profiles
     set plan = 'pro',
         plan_expires_at = greatest(now(), coalesce(plan_expires_at, now()))
                           + make_interval(days => p_days),
         plan_source = p_source
   where id = p_user_id
  returning plan_expires_at into v_expires;

  if v_expires is null then
    raise exception 'Profile not found';
  end if;

  return v_expires;
end;
$$;

-- Atomically approve a pending payment request and extend Pro.
create or replace function public.approve_payment_request(
  p_request_id uuid,
  p_admin_email text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.payment_requests%rowtype;
  v_expires timestamptz;
begin
  select * into v_request
    from public.payment_requests
   where id = p_request_id
   for update;

  if not found then
    raise exception 'Payment request not found';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'Payment request is already %', v_request.status;
  end if;

  update public.payment_requests
     set status = 'approved',
         admin_note = nullif(btrim(coalesce(p_note, '')), ''),
         reviewed_by = nullif(btrim(coalesce(p_admin_email, '')), ''),
         reviewed_at = now()
   where id = v_request.id;

  v_expires := public._apply_pro(
    v_request.user_id,
    v_request.plan_days,
    'payment:' || v_request.provider
  );

  return jsonb_build_object(
    'ok', true,
    'user_id', v_request.user_id,
    'plan_expires_at', v_expires
  );
end;
$$;

-- Atomically reject a pending payment request without granting Pro.
create or replace function public.reject_payment_request(
  p_request_id uuid,
  p_admin_email text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.payment_requests%rowtype;
begin
  select * into v_request
    from public.payment_requests
   where id = p_request_id
   for update;

  if not found then
    raise exception 'Payment request not found';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'Payment request is already %', v_request.status;
  end if;

  update public.payment_requests
     set status = 'rejected',
         admin_note = nullif(btrim(coalesce(p_note, '')), ''),
         reviewed_by = nullif(btrim(coalesce(p_admin_email, '')), ''),
         reviewed_at = now()
   where id = v_request.id;

  return jsonb_build_object('ok', true, 'user_id', v_request.user_id);
end;
$$;

-- Lock down function execution. Triggers still fire regardless of EXECUTE
-- grants; only the service role (Edge Functions) may call the payment helpers.
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public._apply_pro(uuid, integer, text) from public, anon, authenticated;
revoke all on function public.approve_payment_request(uuid, text, text) from public, anon, authenticated;
revoke all on function public.reject_payment_request(uuid, text, text) from public, anon, authenticated;

grant execute on function public._apply_pro(uuid, integer, text) to service_role;
grant execute on function public.approve_payment_request(uuid, text, text) to service_role;
grant execute on function public.reject_payment_request(uuid, text, text) to service_role;
