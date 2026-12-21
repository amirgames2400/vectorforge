-- VectorForge billing without Edge Functions.
--
-- Run this file in the Supabase SQL editor after
-- 20261221000000_accounts_and_payments.sql. It adds the small set of
-- SECURITY DEFINER RPCs that the browser calls directly through PostgREST, so
-- crypto payments work on a free Supabase project without deploying any Edge
-- Functions or storing any server secrets.
--
-- Security model:
--   * The caller must be signed in (auth.uid() is not null).
--   * Only emails listed in public.billing_admins may list or review payments.
--   * The admin table is not readable or writable by browser roles.
--   * Users can only read their own payment rows through the existing RLS
--     policy; all writes go through these functions.

create table if not exists public.billing_admins (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.billing_admins enable row level security;
revoke all on table public.billing_admins from public, anon, authenticated;
grant all on table public.billing_admins to service_role;

insert into public.billing_admins (email)
values ('amirgames2400@gmail.com')
on conflict (email) do nothing;

-- True when the signed-in caller's verified email is in the admin allowlist.
create or replace function public.is_billing_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.billing_admins a
     where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_billing_admin() from public, anon;
grant execute on function public.is_billing_admin() to authenticated;

-- Submit a crypto transaction hash for manual on-chain review.
create or replace function public.submit_crypto_payment(
  p_asset text,
  p_tx_hash text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_email text := nullif(auth.jwt() ->> 'email', '');
  v_asset text := upper(btrim(coalesce(p_asset, '')));
  v_hash text := btrim(coalesce(p_tx_hash, ''));
  v_network text;
  v_pending integer;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'Sign in is required.';
  end if;

  if v_asset not in ('USDT', 'ETH', 'BTC') then
    raise exception 'Choose a supported crypto asset (USDT, ETH, or BTC).';
  end if;

  if v_asset = 'BTC' then
    if v_hash !~ '^[0-9a-fA-F]{64}$' then
      raise exception 'Enter a valid Bitcoin transaction ID (64 hexadecimal characters).';
    end if;
    v_hash := lower(v_hash);
    v_network := 'bitcoin';
  else
    if v_hash !~ '^0x[0-9a-fA-F]{64}$' then
      raise exception 'Enter a valid Ethereum transaction hash (0x followed by 64 hexadecimal characters).';
    end if;
    v_hash := '0x' || lower(substr(v_hash, 3));
    v_network := 'ethereum';
  end if;

  select count(*) into v_pending
    from public.payment_requests
   where user_id = v_user
     and status = 'pending';

  if v_pending >= 10 then
    raise exception 'You already have several pending payments. Wait for them to be reviewed before submitting more.';
  end if;

  insert into public.payment_requests (
    user_id,
    user_email,
    provider,
    plan_days,
    amount_usd,
    currency,
    crypto_asset,
    crypto_network,
    tx_hash,
    provider_ref,
    status,
    user_note
  ) values (
    v_user,
    v_email,
    'crypto',
    30,
    4.99,
    v_asset,
    v_asset,
    v_network,
    v_hash,
    v_hash,
    'pending',
    nullif(left(btrim(coalesce(p_note, '')), 500), '')
  )
  on conflict (provider, provider_ref) where provider_ref is not null do nothing
  returning id into v_id;

  if v_id is null then
    raise exception 'This transaction hash has already been submitted. If you think this is a mistake, contact support.';
  end if;

  return jsonb_build_object('requestId', v_id, 'status', 'pending');
end;
$$;

revoke all on function public.submit_crypto_payment(text, text, text) from public, anon;
grant execute on function public.submit_crypto_payment(text, text, text) to authenticated;

-- Admin-only list of the newest payment requests (including user email).
create or replace function public.admin_list_payment_requests()
returns setof public.payment_requests
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_billing_admin() then
    raise exception 'Admin access is required.';
  end if;

  return query
    select *
      from public.payment_requests
     order by created_at desc
     limit 100;
end;
$$;

revoke all on function public.admin_list_payment_requests() from public, anon;
grant execute on function public.admin_list_payment_requests() to authenticated;

-- Admin-only approve/reject. Approval extends Pro atomically through the
-- existing approve_payment_request helper.
create or replace function public.admin_review_payment(
  p_request_id uuid,
  p_approve boolean,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := nullif(auth.jwt() ->> 'email', '');
begin
  if not public.is_billing_admin() then
    raise exception 'Admin access is required.';
  end if;

  if p_approve then
    return public.approve_payment_request(p_request_id, v_email, p_note);
  end if;

  return public.reject_payment_request(p_request_id, v_email, p_note);
end;
$$;

revoke all on function public.admin_review_payment(uuid, boolean, text) from public, anon;
grant execute on function public.admin_review_payment(uuid, boolean, text) to authenticated;

-- Ask PostgREST to pick up the new functions immediately.
notify pgrst, 'reload schema';
