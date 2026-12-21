# Free deployment guide

VectorForge is a static single-page app that can be hosted on any free static hosting
plan. Without extra configuration it is a pure local build: no server, no database, no
required environment variable, and Pro stays locked on Free. The optional accounts and
payments layer runs on a free Supabase project (Auth + Postgres + Edge Functions), so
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
5. بعد از انتشار، آدرس واقعی سایت را در `index.html`، `src/hooks/useSeo.ts`،
   `public/sitemap.xml`، `public/robots.txt` و تگ‌های Open Graph جایگزین کنید
   (فعلاً `https://vectorforge.app` به‌عنوان دامنه نمونه قرار دارد).

### فعال‌سازی اختیاری حساب کاربری و پرداخت Pro

بدون این مرحله سایت کامل کار می‌کند و Pro قفل می‌ماند. برای فعال‌سازی خرید واقعی Pro:

6. در <https://supabase.com> یک حساب و یک پروژه رایگان (بدون کارت بانکی) بسازید.
7. در Supabase به **Project Settings → API** بروید و مقدار **Project URL** و کلید
   **anon public** را کپی کنید. در گیت‌هاب به **Settings → Secrets and variables →
   Actions → Variables** بروید و دو متغیر بسازید:
   `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY`.
   ⚠️ هرگز کلید `service_role` را در متغیرهای فرانت‌اند یا در کد نگذارید.
8. فایل `supabase/migrations/20261221000000_accounts_and_payments.sql` را در
   **Supabase → SQL Editor** باز کنید، محتوایش را کامل بچسبانید و **Run** بزنید.
   (جایگزین: با Supabase CLI دستور `npx supabase db push`.)
9. پنج Edge Function را منتشر کنید (بخش ۶ راهنمای انگلیسی پایین را ببینید):
   `billing-config`، `create-zarinpal-payment`، `verify-zarinpal-payment`،
   `submit-crypto-payment`، `admin-review-payment`.
10. Secretهای سرور را تنظیم کنید:
    `APP_URL=https://amirgames2400.github.io/vectorforge`
    و `ADMIN_EMAILS=amirgames2400@gmail.com` (اختیاری چند ایمیل با کاما).
11. برای **زرین‌پال**: `ZARINPAL_MERCHANT_ID` (مرچنت آیدی پنل زرین‌پال) و
    `ZARINPAL_AMOUNT_IRR` (مبلغ به **ریال**؛ مثلاً برای ۴۹۹ هزار تومان مقدار
    `4990000` بگذارید) را به‌عنوان secret اضافه کنید. برای تست اولیه می‌توانید
    `ZARINPAL_SANDBOX=true` بگذارید. پرداخت زرین‌پال خودکار تأیید و Pro فعال می‌شود.
12. در Supabase به **Authentication → URL Configuration** بروید: Site URL را
    `https://amirgames2400.github.io/vectorforge` و در Redirect URLs آدرس
    `https://amirgames2400.github.io/vectorforge/app/billing` را اضافه کنید.
13. یک بار ورک‌فلو را اجرا کنید (Actions → Deploy to GitHub Pages → Run workflow).
    حالا در سایت دکمه **Sign in** ظاهر می‌شود؛ ورود با لینک ایمیلی (Magic Link) بدون
    رمز کار می‌کند. برای فعال کردن دکمه گوگل، بخش ۶.۴ پایین را ببینید.
14. پرداخت‌های کریپتو (USDT روی ERC-20، ETH یا BTC) دستی بررسی می‌شوند: کاربر هش
    تراکنش را ثبت می‌کند، شما با ایمیل `amirgames2400@gmail.com` وارد `/app/admin`
    می‌شوید، تراکنش را در Etherscan یا mempool.space چک می‌کنید و Approve می‌زنید.
    پرداخت‌های زرین‌پال بدون کار دستی و خودکار تأیید می‌شوند.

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
payment requests, Zarinpal (optional) for Iranian card payments, and manual crypto
review for USDT (ERC-20) / ETH / BTC. You do not need a credit card for Supabase and
you do not need a server of your own.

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

**Never** put the `service_role` key, Zarinpal merchant ID, or `ADMIN_EMAILS` in
GitHub Actions *variables*, Vite `.env` files, or any frontend code. Those stay in
Supabase Edge Function secrets only.

### 6.2 Create the database tables, RLS policies, and RPCs

**Option A — SQL editor (no CLI needed):**

1. Open your Supabase project → **SQL Editor** → **New query**.
2. Copy the full contents of
   `supabase/migrations/20261221000000_accounts_and_payments.sql` from this repository,
   paste it, and click **Run**. It is safe to run again.
3. This creates `profiles`, `payment_requests`, a trigger that creates a Free profile on
   first sign-in, Row Level Security (users can read only their own rows), and the
   service-role-only functions `_apply_pro`, `approve_payment_request`, and
   `reject_payment_request`.

**Option B — Supabase CLI:**

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

### 6.3 Deploy the Edge Functions and set secrets

Install the Supabase CLI if needed, sign in, and link the project (`npx supabase login`,
`npx supabase link --project-ref <your-project-ref>`). Then from the repository root:

```bash
npx supabase functions deploy \
  billing-config \
  create-zarinpal-payment \
  verify-zarinpal-payment \
  submit-crypto-payment \
  admin-review-payment \
  --project-ref <your-project-ref>
```

Supabase automatically provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and
`SUPABASE_SERVICE_ROLE_KEY` to Edge Functions — do not set those yourself. Set the
project-specific secrets:

```bash
npx supabase secrets set \
  APP_URL=https://amirgames2400.github.io/vectorforge \
  ADMIN_EMAILS=amirgames2400@gmail.com \
  --project-ref <your-project-ref>
```

- `APP_URL` is your public site base URL without a trailing slash. Zarinpal returns
  buyers to `${APP_URL}/app/billing/callback`.
- `ADMIN_EMAILS` is a comma-separated allowlist of emails allowed to review payments
  in `/app/admin`. Defaults to `amirgames2400@gmail.com` if omitted.

Keep `ZARINPAL_MERCHANT_ID` / `ZARINPAL_AMOUNT_IRR` unset at first if you want to test
the crypto flow only. Zarinpal stays hidden until both are set.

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

### 6.5 Enable Zarinpal (optional)

1. Get your 36-character merchant ID from your Zarinpal panel (a verified Iranian bank
   account is required by Zarinpal; the site itself does not need to be on an Iranian
   host).
2. Choose the Pro price in **Rials** (Toman × 10). For example, 499,000 Toman is
   `ZARINPAL_AMOUNT_IRR=4990000`. The checkout page displays Rials ÷ 10 as Toman.
3. Set the secrets:

   ```bash
   npx supabase secrets set \
     ZARINPAL_MERCHANT_ID=<your-merchant-id> \
     ZARINPAL_AMOUNT_IRR=4990000 \
     --project-ref <your-project-ref>
   ```

4. For sandbox testing first, add `ZARINPAL_SANDBOX=true` to the same command, test a
   payment end to end, then set `ZARINPAL_SANDBOX=false` (or remove the secret) for the
   live gateway.

Flow: `create-zarinpal-payment` creates a pending row and returns the StartPay URL →
the user pays on Zarinpal → Zarinpal redirects to `/app/billing/callback` →
`verify-zarinpal-payment` checks the authority and Rials amount with Zarinpal (codes
100/101) → `approve_payment_request` atomically marks the row approved and extends Pro
by 30 days. A cancelled or failed verification marks the request rejected; a network
error in verification leaves it pending so the user can retry.

### 6.6 Crypto payments (manual review, enabled automatically)

Crypto checkout is always available to signed-in users once Supabase is connected. It
uses the same wallets as the support section, defined in `src/config/support.ts` and
`src/services/billing/crypto.ts`:

- **USDT (ERC-20)** and **ETH** on Ethereum mainnet → `0x264e0fe794b9B6677D34A5e948408fa5dd3BF8a4`
- **BTC** on Bitcoin mainnet → `bc1qs9kgjrqky6ye37at6hp2fdvgegmgpzwpxujls2`

(USDT is sent to the EVM wallet above — never to the USDT token contract address.)

The buyer sends the amount and submits the transaction hash. To review:

1. Sign in at `/app/billing` with an email listed in `ADMIN_EMAILS`.
2. Open `/app/admin` (also linked from the account menu for admins).
3. Click through the transaction to Etherscan or mempool.space, confirm the asset,
   network, amount, recipient address, and confirmations.
4. Add an optional reviewer note and click **Approve & activate Pro** (or **Reject**).
   Approval adds 30 days from the later of now or the current expiry.

Each transaction hash and Zarinpal authority can only be submitted once
(`unique (provider, provider_ref)`). Only the service-role Edge Functions can insert or
update payment rows.

### 6.7 Verify the live setup

1. Open `https://amirgames2400.github.io/vectorforge/app/billing` and sign in with your
   email magic link.
2. Confirm `/app/admin` is visible in your account menu and lists requests.
3. Test Zarinpal (sandbox or a small live amount) or submit a small crypto transaction
   and approve it from `/app/admin`.
4. Confirm the **Pro** badge appears and Pro controls unlock in a tool, then check that
   signing out returns the browser to Free immediately.

## 7. After the first deploy

Update the placeholder production URL (`https://vectorforge.app`) with your real free
subdomain or GitHub Pages URL before sharing the site widely:

- `index.html` — canonical, `og:url`, `og:image`, `twitter:image`
- `src/hooks/useSeo.ts` — `SITE_URL`
- `public/sitemap.xml` — all `<loc>` entries
- `public/robots.txt` — `Sitemap:` line
- Supabase Edge Function secret `APP_URL` and Auth Site URL / Redirect URLs

When you are ready to buy a server or custom domain later, the same `dist/` output can
be moved to any static host or server without code changes. Without the Supabase build
variables, billing stays unconnected and Pro features remain locked on Free.

## Notes

- Never put secrets in the frontend. Only `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
  and `VITE_GOOGLE_AUTH_ENABLED` are public build-time values. Keep the service-role key,
  Zarinpal merchant ID, `ZARINPAL_AMOUNT_IRR`, and `ADMIN_EMAILS` in Supabase secrets.
- The contact form only opens a `mailto:` draft to `amirgames2400@gmail.com`.
- Tip wallets and Pro payment wallets are defined once in `src/config/support.ts` and
  `src/services/billing/crypto.ts` (keep the latter in sync with
  `supabase/functions/_shared/plans.ts` and `PaymentPanel`).
- Pro is a prepaid 30-day pass with no auto-renewal. Paying again extends the expiry
  from the later of now or the current expiry.
- `.env` and `.env.*` (except `.env.example`) are git-ignored. Never commit real
  credentials.
