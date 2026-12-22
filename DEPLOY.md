# Free deployment guide

VectorForge is a static single-page app that can be hosted on any free static hosting
plan. Without extra configuration it is a pure local build: no server, no database, no
required environment variable, and Pro stays locked on Free. The optional accounts and
payments layer runs on a free Supabase project (Auth + Postgres + SQL RPCs), so
you still do not need to rent or manage a server.

## خلاصه فارسی

### انتشار رایگان سایت

1. روی سیستم خودتان `npm ci && npm run build` را اجرا کنید تا پوشه `dist` ساخته شود.
2. ساده‌ترین گزینه **Cloudflare Pages** (رایگان و بدون کارت بانکی) است: در داشبورد
   Cloudflare به بخش Workers & Pages → Create → Pages بروید و پوشه `dist` را مستقیماً
   آپلود کنید (Direct Upload). آدرس رایگان `https://<project>.pages.dev` تحویل می‌گیرید.
3. گزینه‌های جایگزین رایگان: **Netlify Drop** (کشیدن پوشه `dist` در app.netlify.com/drop)،
   **Vercel** (با فایل `vercel.json` آماده) یا **GitHub Pages**.
4. برای **GitHub Pages**: کد در ریپازیتوری `amirgames2400/vectorforge` قرار دارد؛ در
   Settings → Pages گزینه Source را روی **GitHub Actions** بگذارید؛ ورک‌فلو
   `.github/workflows/deploy-pages.yml` خودکار سایت را بیلد و در
   `https://amirgames2400.github.io/vectorforge/` منتشر می‌کند.
5. آدرس واقعی سایت (`https://amirgames2400.github.io/vectorforge/`) الان در
   `index.html`، `src/hooks/useSeo.ts`، `public/sitemap.xml`، `public/robots.txt` و
   تگ‌های Open Graph تنظیم شده است. اگر بعداً دامنه اختصاصی وصل کردید، همه را با هم
   عوض کنید. فایل تأیید گوگل سرچ کنسول هم در
   `public/google544f3d9543e60209.html` قرار دارد.

### فعال‌سازی اختیاری حساب کاربری و پرداخت Pro

بدون این مرحله سایت کامل کار می‌کند و Pro قفل می‌ماند. برای فعال‌سازی خرید واقعی Pro:

6. در <https://supabase.com> یک حساب و یک پروژه رایگان (بدون کارت بانکی) بسازید.
7. در Supabase به **Project Settings → API** بروید و مقدار **Project URL** و کلید
   **anon public** را کپی کنید. در گیت‌هاب به **Settings → Secrets and variables →
   Actions → Variables** بروید و دو متغیر بسازید:
   `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY`.
   ⚠️ هرگز کلید `service_role` را در متغیرهای فرانت‌اند یا در کد نگذارید.
8. **دو** فایل SQL را در **Supabase → SQL Editor** اجرا کنید (هر کدام در یک New query):
   - `supabase/migrations/20261221000000_accounts_and_payments.sql`
   - `supabase/migrations/20261221010000_billing_rpc.sql`
   محتوای هر فایل را کامل بچسبانید و **Run** بزنید. (جایگزین: `npx supabase db push`.)
9. همین! **نیازی به deploy کردن Edge Function یا تنظیم secret نیست.** پرداخت ارزی از
   طریق توابع SQL داخل خود Supabase انجام می‌شود و ایمیل شما (`amirgames2400@gmail.com`)
   به‌صورت پیش‌فرض در جدول `billing_admins` مجوز ادمین دارد. زرین‌پال غیرفعال است.
10. در Supabase به **Authentication → URL Configuration** بروید: Site URL را
    `https://amirgames2400.github.io/vectorforge` و در Redirect URLs آدرس
    `https://amirgames2400.github.io/vectorforge/app/billing` را اضافه کنید.
11. یک بار ورک‌فلو را اجرا کنید (Actions → Deploy to GitHub Pages → Run workflow).
    حالا در سایت دکمه **Sign in** ظاهر می‌شود؛ ورود با لینک ایمیلی (Magic Link) بدون
    رمز کار می‌کند. برای فعال کردن دکمه گوگل، بخش ۶.۴ پایین را ببینید.
12. پرداخت‌های کریپتو (USDT روی ERC-20، ETH یا BTC) دستی بررسی می‌شوند: کاربر هش
    تراکنش را ثبت می‌کند، شما با ایمیل `amirgames2400@gmail.com` وارد `/app/admin`
    می‌شوید، تراکنش را در Etherscan یا mempool.space چک می‌کنید و Approve می‌زنید.

نکته: ایمیل Magic Link با سرویس پیش‌فرض Supabase محدودیت تعداد دارد؛ اگر کاربران زیاد
شدند، یک SMTP اختصاصی در Supabase تنظیم کنید. بدون مرحله ۶ به بعد، هیچ داده‌ای به
سروری ارسال نمی‌شود و همه چیز مثل قبل کاملاً محلی است.

## 1. Build locally

```bash
npm ci
npm run build
```

The static site is written to `dist/`. You can test the production build locally with:

```bash
npm run preview
```

## 2. Option A — Cloudflare Pages (recommended, free)

Cloudflare Pages has a free tier with no credit card required and supports the
existing `public/_redirects` and `public/_headers` files automatically.

**Direct upload (no Git repository needed):**

1. Sign in at <https://dash.cloudflare.com/> and open **Workers & Pages**.
2. Choose **Create** → **Pages** → **Upload assets** (Direct Upload).
3. Enter a project name, for example `vectorforge`.
4. Drag the entire `dist` folder into the upload area and click **Deploy site**.
5. Your site is live at `https://<project>.pages.dev`.

**Git-connected build (optional):**

- Connect the repository, set build command to `npm run build`, output directory to
  `dist`, and root directory to the project root (`vectorforge` if nested).

## 3. Option B — Netlify (free)

**Netlify Drop (fastest):**

1. Open <https://app.netlify.com/drop>.
2. Drag and drop the `dist` folder.
3. Netlify gives you a free `https://<name>.netlify.app` URL. The included
   `public/_redirects` and `public/_headers` are used automatically.

**Git-connected build (optional):**

- Netlify reads `netlify.toml`: build command `npm run build`, publish directory `dist`.

## 4. Option C — Vercel (free)

- Import the repository in Vercel. `vercel.json` supplies the build command, output
  directory, SPA rewrite, and security/cache headers.
- Or run `npx vercel` locally after signing in to the Vercel CLI.

## 5. Option D — GitHub Pages (free)

GitHub Pages is free for public repositories and deploys through GitHub Actions.
This repository includes `.github/workflows/deploy-pages.yml`.

1. Create a repository on GitHub (for example `vectorforge`) and push this project
   to its `main` branch.
2. Open the repository on GitHub → **Settings** → **Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Push to `main` (or run the workflow manually from the **Actions** tab). The
   workflow runs `npm ci`, `npm test`, and `npm run build`, then publishes `dist/`.
5. Your site is live at:
   - `https://<username>.github.io/<repo>/` for a normal project repository
   - `https://<username>.github.io/` if the repository is named
     `<username>.github.io`
6. The workflow automatically sets `BASE_PATH` to `/<repo>/` for project sites and
   `/` for `<username>.github.io` repositories. If you later connect a custom domain
   at the root while keeping a project repository name, add an Actions repository
   variable `BASE_PATH` with value `/` (Settings → Secrets and variables → Actions →
   Variables).

**How routing works on GitHub Pages:** GitHub Pages has no rewrite rules, so the
build creates `dist/404.html` as a copy of `index.html` (via `npm run postbuild`) and
a `.nojekyll` marker. Direct visits to `/app/optimizer`, `/docs/plans`, etc. load the
app through `404.html` and React Router resolves the route with the matching
basename. The same `BASE_PATH` build also works for any sub-path static host.

## 6. Optional — enable real accounts and Pro payments

Skip this whole section to keep the pure static build (accounts hidden, Pro locked,
no runtime network calls). Everything below uses free tiers: Supabase for accounts and
payment requests plus manual crypto review for USDT (ERC-20) / ETH / BTC. You do not
need a credit card for Supabase, and you do not need a server, Edge Functions, or
server secrets.

### 6.1 Create the Supabase project (free)

1. Sign up at <https://supabase.com> and create a new project (choose a region close to
   your users, e.g. Frankfurt or Bahrain). Save the database password you choose.
2. Open **Project Settings → API** and copy:
   - **Project URL** (looks like `https://<project-ref>.supabase.co`)
   - **anon / public** API key
3. In GitHub go to **Settings → Secrets and variables → Actions → Variables** and add
   two repository variables (or put them in `.env.local` for local development, see
   `.env.example`):
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon public key

**Never** put the `service_role` key or your database password in GitHub Actions
*variables*, Vite `.env` files, or any frontend code. Only the public Project URL and
anon/publishable key belong in the frontend build.

### 6.2 Create the database tables, RLS policies, and RPCs

**Option A — SQL editor (no CLI needed):**

1. Open your Supabase project → **SQL Editor** → **New query**.
2. Paste the full contents of
   `supabase/migrations/20261221000000_accounts_and_payments.sql`, then click **Run**.
   This creates `profiles`, `payment_requests`, a trigger that creates a Free profile on
   first sign-in, Row Level Security (users can read only their own rows), and the
   Pro-extension helpers.
3. Open **New query** again, paste
   `supabase/migrations/20261221010000_billing_rpc.sql`, and click **Run**. This creates
   `billing_admins` (seeded with `amirgames2400@gmail.com`) and the callable RPCs
   `is_billing_admin`, `submit_crypto_payment`, `admin_list_payment_requests`, and
   `admin_review_payment`. Both files are safe to run again.

**Option B — Supabase CLI:**

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

### 6.3 Admin allowlist and Zarinpal status

- The crypto flow needs **no Edge Functions and no server secrets**. Payment writes go
  through `SECURITY DEFINER` SQL functions that the browser calls with the public anon
  key; the admin table is not readable by browser roles.
- By default `amirgames2400@gmail.com` can review payments. To add another admin, run
  this in the SQL editor:

  ```sql
  insert into public.billing_admins (email)
  values ('another-admin@example.com')
  on conflict (email) do nothing;
  ```

- Zarinpal is **disabled** in this build. The files under `supabase/functions/` and the
  `/app/billing/callback` page are optional legacy code and do not need to be deployed.

### 6.4 Configure Auth URLs and email sign-in

1. In Supabase go to **Authentication → URL Configuration**.
2. Set **Site URL** to `https://amirgames2400.github.io/vectorforge`.
3. Under **Redirect URLs**, add:
   - `https://amirgames2400.github.io/vectorforge/app/billing`
   - For local development also add `http://localhost:5173/app/billing`
4. Email magic links work out of the box with Supabase's built-in email service. Its
   default rate limit is low (fine for testing and early users). For production traffic,
   configure your own SMTP provider under **Authentication → Emails → SMTP Settings**.
5. Re-run the deploy workflow (Actions → **Deploy to GitHub Pages** → **Run workflow**)
   or push a commit so the build picks up `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`. The **Sign in** button appears in the site header and the
   app header; `/app/billing` and `/app/admin` become functional.

**Optional Google sign-in:** email magic links need no Google setup. To also show
“Continue with Google”:

1. In Google Cloud Console create an OAuth client ID of type **Web application** with
   authorized redirect URI `https://<your-project-ref>.supabase.co/auth/v1/callback`.
2. In Supabase open **Authentication → Providers → Google**, enable it, and paste the
   client ID and client secret.
3. Add the GitHub Actions repository variable `VITE_GOOGLE_AUTH_ENABLED=true`, then
   re-run the deploy workflow.

### 6.5 Crypto payments (manual review, enabled automatically)

Crypto checkout is always available to signed-in users once Supabase is connected. It
uses the same wallets as the support section, defined in `src/config/support.ts` and
`src/services/billing/crypto.ts`:

- **USDT (ERC-20)** and **ETH** on Ethereum mainnet → `0x264e0fe794b9B6677D34A5e948408fa5dd3BF8a4`
- **BTC** on Bitcoin mainnet → `bc1qs9kgjrqky6ye37at6hp2fdvgegmgpzwpxujls2`

(USDT is sent to the EVM wallet above — never to the USDT token contract address.)

The buyer sends the amount and submits the transaction hash. To review:

1. Sign in at `/app/billing` with an email listed in `billing_admins`
   (`amirgames2400@gmail.com` by default).
2. Open `/app/admin` (also linked from the account menu for admins).
3. Click through the transaction to Etherscan or mempool.space, confirm the asset,
   network, amount, recipient address, and confirmations.
4. Add an optional reviewer note and click **Approve & activate Pro** (or **Reject**).
   Approval adds 30 days from the later of now or the current expiry.

Each transaction hash can only be submitted once
(`unique (provider, provider_ref)`). Browser roles cannot insert or update payment
rows directly; all writes go through the SQL RPCs.

### 6.6 Verify the live setup

1. Open `https://amirgames2400.github.io/vectorforge/app/billing` and sign in with your
   email magic link.
2. Confirm `/app/admin` is visible in your account menu and lists requests.
3. Submit a small crypto transaction (or have a test account submit one) and approve it
   from `/app/admin`.
4. Confirm the **Pro** badge appears and Pro controls unlock in a tool, then check that
   signing out returns the browser to Free immediately.

## 7. After the first deploy

The production URL is already set to `https://amirgames2400.github.io/vectorforge/` in:

- `index.html` — canonical, `og:url`, `og:image`, `twitter:image`, Google verification meta
- `src/hooks/useSeo.ts` — `SITE_URL`
- `public/sitemap.xml` — all `<loc>` entries
- `public/robots.txt` — `Sitemap:` line
- `public/google544f3d9543e60209.html` — Google Search Console HTML verification file

If you connect a custom domain or move to a root host, update all of these together,
plus the Supabase Auth Site URL / Redirect URLs. In Google Search Console, add the
**URL-prefix** property `https://amirgames2400.github.io/vectorforge/` (not the domain
root) and submit `https://amirgames2400.github.io/vectorforge/sitemap.xml` (or
`https://amirgames2400.github.io/sitemap.xml`). The companion repo
`amirgames2400/amirgames2400.github.io` provides root `robots.txt` and `sitemap.xml`
plus a redirect from the domain root to `/vectorforge/`. `scripts/postbuild.mjs` writes
a static `<route>/index.html` for every public page and docs section (see
`scripts/routes.mjs`), so GitHub Pages serves deep links such as `/vectorforge/tools/`
and `/vectorforge/pricing/` with HTTP 200 and per-page metadata.

When you are ready to buy a server or custom domain later, the same `dist/` output can
be moved to any static host or server without code changes. Without the Supabase build
variables, billing stays unconnected and Pro features remain locked on Free.

## Notes

- Never put secrets in the frontend. Only `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
  and `VITE_GOOGLE_AUTH_ENABLED` are public build-time values. Keep the service-role key
  and database password out of the frontend and repository.
- Admins are managed in the `public.billing_admins` table (seeded with
  `amirgames2400@gmail.com`). The table is not readable by browser roles.
- Zarinpal is disabled. The `supabase/functions/` Edge Functions and the callback page
  are optional legacy code and are not part of the live crypto checkout.
- The contact form only opens a `mailto:` draft to `amirgames2400@gmail.com`.
- Tip wallets and Pro payment wallets are defined once in `src/config/support.ts` and
  `src/services/billing/crypto.ts`; keep the latter in sync with `PaymentPanel`.
- Pro is a prepaid 30-day pass with no auto-renewal. Paying again extends the expiry
  from the later of now or the current expiry.
- `.env` and `.env.*` (except `.env.example`) are git-ignored. Never commit real
  credentials.
