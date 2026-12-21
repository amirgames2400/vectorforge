# Free deployment guide

VectorForge is a static single-page app: there is no server, database, or required
environment variable. The production build in `dist/` can be hosted on any free static
hosting plan. SPA routing (`/app/*`, `/docs/*`, `/tools/*`, etc.) works through the
included rewrite rules.

## خلاصه فارسی

برای انتشار رایگان بدون خرید سرور:

1. روی سیستم خودتان `npm ci && npm run build` را اجرا کنید تا پوشه `dist` ساخته شود.
2. ساده‌ترین گزینه **Cloudflare Pages** (رایگان و بدون کارت بانکی) است: در داشبورد
   Cloudflare به بخش Workers & Pages → Create → Pages بروید و پوشه `dist` را مستقیماً
   آپلود کنید (Direct Upload). آدرس رایگان `https://<project>.pages.dev` تحویل می‌گیرید.
3. گزینه‌های جایگزین رایگان: **Netlify Drop** (کشیدن پوشه `dist` در app.netlify.com/drop)،
   **Vercel** (با فایل `vercel.json` آماده) یا **GitHub Pages**.
4. برای **GitHub Pages**: کد را در یک ریپازیتوری GitHub بگذارید، در Settings → Pages
   گزینه Source را روی **GitHub Actions** بگذارید؛ ورک‌فلو `.github/workflows/deploy-pages.yml`
   خودکار سایت را با مسیر درست (ریشه یا `/<repo>/`) بیلد و منتشر می‌کند. آدرس رایگان:
   `https://<username>.github.io/<repo>/` (یا `https://<username>.github.io/` اگر نام ریپو
   دقیقاً `<username>.github.io` باشد).
5. بعد از انتشار، آدرس واقعی سایت را در `index.html`، `src/hooks/useSeo.ts`،
   `public/sitemap.xml`، `public/robots.txt` و تگ‌های Open Graph جایگزین کنید
   (فعلاً `https://vectorforge.app` به‌عنوان دامنه نمونه قرار دارد).
6. هیچ بک‌اند یا پرداختی متصل نیست؛ Pro همچنان قفل است و آدرس‌های حمایت کریپتو در
   صفحه‌های Pricing و Contact نمایش داده می‌شوند.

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

## 6. After the first deploy

Update the placeholder production URL (`https://vectorforge.app`) with your real free
subdomain (for example `https://vectorforge.pages.dev`) before sharing the site widely:

- `index.html` — canonical, `og:url`, `og:image`, `twitter:image`
- `src/hooks/useSeo.ts` — `SITE_URL`
- `public/sitemap.xml` — all `<loc>` entries
- `public/robots.txt` — `Sitemap:` line

When you are ready to buy a server or custom domain later, the same `dist/` output can
be moved to any static host or server without code changes. No billing provider is
connected yet; Pro features remain locked and the crypto tip addresses on the Pricing
and Contact pages do not unlock Pro.

## Notes

- Never put secrets in the frontend: there are none required for this build.
- The contact form only opens a `mailto:` draft to `amirgames2400@gmail.com`.
- The tip wallets are defined once in `src/config/support.ts` if they ever change.
