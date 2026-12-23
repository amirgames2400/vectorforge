# VectorForge

**Make SVG work better.** A local-first, browser-first SVG toolkit for optimizing, previewing, editing, building sprites from, converting, and inspecting SVG files. Built with React 19, TypeScript, Vite 8, and SVGO 4 — no file uploads, no accounts required for Free, and optional accounts/payments for Pro when a Supabase project is connected.

Every file stays in the browser tab that opened it. The workspace remembers files while the tab is open, recent files can be kept in `localStorage` on the device, and SVG files are never sent to a server.

---

## Table of contents

- [Features](#features)
- [Plans: Free and Pro](#plans-free-and-pro)
- [Privacy and security model](#privacy-and-security-model)
- [Installation and running locally](#installation-and-running-locally)
- [Using the ZIP archive](#using-the-zip-archive)
- [Routes](#routes)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Configuration](#configuration)
- [Testing](#testing)
- [Browser support](#browser-support)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)
- [Acknowledgements](#acknowledgements)

---

## Features

### Public site

- **Home, Tools, Pricing, Docs, About, Contact, Privacy, Terms, 404** — complete public pages with responsive layouts, dark and light themes, SEO metadata, sitemap, robots.txt, and Open Graph artwork.
- **Six tool landing pages** (`/tools/svg-optimizer`, etc.) with workflow details, FAQ-style content, and calls to action that open the matching tool in the workspace.
- **Documentation** (`/docs` and `/docs/:sectionId`) with 12 sections, sidebar navigation, previous/next paging, and keyboard shortcuts reference.
- **Pricing** with Free/Pro comparison, plan FAQ, and optional crypto support addresses. When accounts/payments are configured, the page offers real sign-in and Pro checkout with crypto (USDT-ERC20 / ETH / BTC); without configuration it explains that Pro is locked in the build.
- **Contact form** that validates input and opens a prefilled `mailto:` draft in the user's email app, plus a direct contact email (`amirgames2400@gmail.com`) and voluntary BTC / ETH tip addresses. The contact form itself submits nothing to a server.
- **Optional accounts and billing** (`/app/billing`, `/app/admin`): email magic-link sign-in (Google OAuth optional), a 30-day one-time Pro pass, and manually reviewed crypto payments (USDT-ERC20 / ETH / BTC). Hidden with zero network calls when the Supabase build variables are absent.

### Workspace and shared file handling

- **Workspace dashboard** (`/app`) with stats, drag-and-drop or browse upload, session files, a "Open in" menu to hand a file to any of the six tools, recent files, and confirmations for destructive actions.
- **Validation** for type, empty files, broken/malformed XML, missing `<svg>` roots, and oversized files. Invalid files are listed with clear error messages and can be removed individually.
- **Batch processing** per plan limits (Free: 3 valid files per tool batch, 2 MB each; Pro when active: 25 files, 10 MB each). Extra valid files are skipped with an explanation; invalid files are reported separately.
- **Session workspace** capped at 40 files, in memory only. Duplicate uploads are reused instead of added twice.
- **Recent files** (up to 8, valid files only) stored with `localStorage` under `vf.recent.v1`; can be reopened, removed individually, cleared, or turned off in Settings.
- **Individual and bulk downloads** — every tool supports single-file downloads and the batch tools (Optimizer, Converter) produce ZIP archives via JSZip.
- **Sanitized previews** — every rendered SVG goes through the sanitizer and is shown through an `<img>` backed by a short-lived `blob:` URL. No raw SVG markup is ever injected into the page.

### Six working tools

1. **SVG Optimizer** (`/app/optimizer`)
   - Manual **Optimize / Re-run** and optional auto-optimize when files or options change.
   - Three presets: **Safe**, **Balanced**, **Aggressive**.
   - Before/after stats: original bytes, optimized bytes, savings, savings %, optimization time.
   - Result tabs: rendered **Preview** (checkerboard/light/dark), **Optimized source**, **Original source**, both syntax highlighted, with copy buttons.
   - **Download SVG** per file and **Download ZIP** for all optimized files.
   - Pro: precision, multipass, pretty-print, and 14 individual SVGO plugin toggles.
2. **SVG Preview** (`/app/preview`)
   - Zoom (buttons, slider, `+`/`-` keys), fit-to-stage (`0` or Home), pan by dragging or with arrow keys, Ctrl/⌘ + mouse-wheel zoom around the pointer, reset view.
   - Backgrounds: checkerboard, light, dark, custom hex color with validation.
   - Multi-file switching, original dimensions, pixel dimensions at the current zoom, download, and saving a copy to the workspace.
3. **SVG Sprite Builder** (`/app/sprite`)
   - Converts uploaded icons into one `<symbol>` sprite with editable, validated, unique symbol IDs derived from filenames.
   - Duplicate-ID detection blocks broken downloads; invalid IDs are highlighted with a cleaned-up preview fallback.
   - Reorder with drag handles or move up/down buttons; thumbnails to select a row; remove individual icons.
   - Internal ID collision warnings (gradients, clip paths, masks) with Pro prefix fix.
   - Preview sheet, usage snippets for **HTML**, **React**, and **CSS** (copy or download), highlighted sprite source, **Download sprite** / **Download example**.
   - Pro: ID prefix, accessible titles, optimize icons first, prefix internal IDs, minified output.
4. **SVG Color Editor** (`/app/colors`)
   - Detects palette colors in fills, strokes, stop colors, inline styles, and `<style>` blocks, with usage counts.
   - Edit colors inline as hex, rgba, named colors, or via color picker; set alpha; replace all uses of a color; Reset.
   - Full **Undo/Redo** history; live sanitized preview with checkerboard/light/dark backgrounds.
   - Download edited SVG (original source preserved, only colors rewritten).
   - Pro: HSL sliders and palette export (CSS custom properties and JSON).
5. **SVG Converter** (`/app/converter`)
   - Real Canvas rasterization of SVGs to **PNG** on Free (up to 2× and 2048 px per side); Pro adds **WebP** and **JPEG** (opaque background enforced) up to 4× and 4096 px.
   - Scale mode (1×–4×) and custom width/height with aspect-ratio lock, validation, and plan limit notices.
   - Backgrounds: transparent (PNG/WebP), white, dark, custom hex. JPEG quality slider for lossy formats.
   - Output preview, per-file result cards, individual downloads (`icon-star.png`, `.webp`, `.jpg`), batch **Download all as ZIP** (`vectorforge-images.zip`).
   - Changing format, size, or background clears stale results so exported files always match the visible options.
6. **SVG Inspector** (`/app/inspector`)
   - Overview stats: file size, lines, elements, nesting depth, dimensions, viewBox, intrinsic size, document profile.
   - **Source** tab with syntax highlighting, sanitized source download, copy sanitized source.
   - **Structure** tab with a collapsible, keyboard-navigable tree; **Elements** tab with tag counts; **Styles** tab with style blocks, IDs, classes, and sanitization report.
   - Sanitized rendering notice listing removed unsafe items (scripts, event handlers, `foreignObject`, `javascript:` links, external references).
   - Pro: accessibility audit (titles, labels, viewBox, dimensions, ids, etc.) and JSON structure report with copy/download (`<name>-report.json`).

### Settings, theming, and accessibility

- **Settings** (`/app/settings`): theme (Dark / Light / System), checkerboard toggle, auto-optimize toggle, save-recent-files toggle, local storage usage meter, clear workspace / recent files, reset settings, and plan panel (Free/Pro status, limits, and a link to Plan & billing when accounts are connected).
- **Themes**: dark palette (default) and a complete light theme, with no flash on first paint (inline preload script in `index.html`).
- **Accessibility**: skip links, semantic landmarks, aria-labelledby regions, keyboard-operable tabs (arrow keys/Home/End), menus (Escape closes), dialogs (autofocus, focus trap, Escape), visible focus rings, reduced-motion support, and labelled icon buttons.
- **Responsive**: works from 390 px phones (off-canvas app navigation and public menu) up to wide desktops.

---

## Plans: Free and Pro

Plan definitions live in `src/config/plans.ts`.

| | Free | Pro (requires verified payment) |
|---|---|---|
| Price | $0 forever | $4.99 / 30 days (one-time, no auto-renewal) |
| Files per tool batch | 3 | 25 |
| Max file size | 2 MB | 10 MB |
| Max output side | 2048 px | 4096 px |
| Max raster scale | 2× | 4× |
| Export formats | PNG | PNG, WebP, JPEG |
| Optimizer | 3 presets | Presets + precision, multipass, pretty-print, 14 plugin toggles |
| Sprite builder | IDs, reorder, usage snippets, preview | ID prefix, titles, icon optimization, internal-ID prefixing, minify |
| Color editor | Detect, replace, undo/redo, download | HSL sliders, CSS/JSON palette export |
| Inspector | Overview, source, structure, elements, styles | Accessibility audit, JSON report |
| Workspace | 40 session files, 8 recent files | Same |
| Privacy | 100% local | Same |
| Account | Not required | Required (email magic link or Google) |

**Plans are derived only from the server.** `PlanProvider` gets `isPro` from the optional Supabase profile (`plan = 'pro'` with an expiry in the future or unset). There is no local unlock toggle, preview flag, or trial bypass, and any legacy `vf.plan.v1` flag from earlier prototypes is ignored and cleared on startup. Without `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, the site behaves like a pure static build: no account UI, no network calls, and everyone stays on Free.

**How Pro works when accounts are enabled:**

- **Sign-in**: passwordless email magic link (primary; no Google Cloud setup required) and optional Google OAuth when `VITE_GOOGLE_AUTH_ENABLED=true`. New accounts are created on first sign-in. Free tools work fully without an account.
- **Pro pass**: US$4.99 for 30 days, one-time, no automatic renewal. Paying again extends from `max(now, current expiry)` by 30 days atomically in SQL.
- **Crypto (manual review)**: the user sends USDT (ERC-20), ETH, or BTC to the fixed wallet for that asset/network and submits the transaction hash; the browser calls the `submit_crypto_payment` RPC directly through Supabase. Emails listed in `public.billing_admins` (seeded with `amirgames2400@gmail.com`) can open `/app/admin`, verify the transaction on Etherscan or mempool.space, and approve or reject via `admin_list_payment_requests` and `admin_review_payment`. A unique index on `(provider, provider_ref)` prevents the same transaction hash from being submitted twice.
- **Server-only writes**: browser clients can only `SELECT` their own `profiles` row and `payment_requests` rows under Row Level Security. All writes go through `SECURITY DEFINER` RPCs in Postgres (`submit_crypto_payment`, `admin_list_payment_requests`, `admin_review_payment`, and the internal `approve_payment_request` / `reject_payment_request` helpers). The admin allowlist table is not readable by browser roles. No Edge Functions, server secrets, or service-role key are required for the crypto flow.
- **Zarinpal is disabled** in this build. The optional Edge Functions and `/app/billing/callback` page remain in the repository as legacy code but are never called by the crypto-only checkout.

Pro controls are fully implemented behind `ProGate`. On Free, each gated section keeps its real controls mounted inside a blurred, dimmed preview layer (`filter: blur(...)`, low opacity) covered by a single veil button. The preview layer is `inert`, `aria-hidden="true"`, and `pointer-events: none`, and capture-phase click, focus, and key handlers guard it as a fallback. Nothing inside a gate can be clicked, focused, selected, or reached from the keyboard; the veil is the only interactive element and simply opens the upgrade dialog. Gated areas cover:

- Optimizer: precision, multipass, pretty-print, and all 14 plugin toggles.
- Sprite Builder: ID prefix, accessible titles, icon optimization, internal-ID prefixing, and minify.
- Color Editor: HSL sliders and palette export.
- Converter: WebP/JPEG formats and 3×/4× scale factors.
- Inspector: Accessibility audit and JSON report tabs.

With accounts enabled, `PlanProvider` derives `isPro` from the Supabase profile returned by `AuthProvider`; the `isPro`, `plan`, `limits`, and `openUpgrade` API and all tools/gates are unchanged. **Security note:** `ProGate` remains client-side UI gating, but the entitlement itself is now server-verified: `profiles.plan` and `plan_expires_at` can only be changed by `SECURITY DEFINER` RPCs, and the browser reads its own row via RLS. SVG files never leave the browser and are not part of Pro delivery, so there are no server-side Pro assets to protect.

---

## Privacy and security model

- **Zero network calls when accounts are not configured** (the default build). Fonts are bundled through `@fontsource-variable/*`; icons are local React components; SVGO runs in the browser. When accounts are enabled, the browser talks only to Supabase (auth and database RPCs). SVG files and workspace contents are never included in any request.
- **No `dangerouslySetInnerHTML` anywhere.** Syntax highlighting builds React nodes from tokenized text; previews render sanitized SVG strings through `blob:` URLs in `<img>` elements; rasterization loads the sanitized blob into an `Image` and draws it to a `<canvas>`.
- **SVG sanitization** (`src/services/svg/sanitize.ts`) runs before any SVG is rendered or rasterized. It removes:
  - `<script>`, `<foreignObject>`, `<iframe>`, `<embed>`, `<object>`, `<audio>`, `<video>`, `<canvas>`, `<link>`, `<meta>`, and `<base>` elements
  - inline event handler attributes (`on*`)
  - `javascript:`, `vbscript:`, and `data:` URLs in links and external references
  - external or non-local `href`/`xlink:href` references and external `<image>` sources
  - `@import` and external `url(...)` references in `<style>` and inline styles
  - non-SVG namespace elements and other unsafe markup
  - Every removal is counted and reported in the Inspector's sanitized-source and Styles panels.
- **Blob URLs are revoked** when replaced or unmounted (`useSvgObjectUrl`).
- **localStorage only** for preferences (`vf.settings.v1`), recent files (`vf.recent.v1`), and — only if you sign in — the Supabase session (`vf.auth.v1`, PKCE). No plan or subscription flag is stored; the plan is always read from the server profile, and a legacy `vf.plan.v1` key is inactive and cleared on startup. A pending Zarinpal return is briefly kept in `vf.zarinpal.callback` so verification can finish after sign-in. Recent file copies are capped at 8 files and roughly 320k characters total. Turning off "Save recent files" clears `vf.recent.v1` immediately.
- **Memory-only workspace**: session files live in React memory and disappear when the tab closes. Clearing workspace/recent files requires confirmation.
- **No XSS sink for user text**: filenames, error messages, IDs, and clipboard values are rendered as text. Short unique IDs use `crypto.randomUUID` where available with a fallback for older engines.

---

## Installation and running locally

### Prerequisites

- **Node.js 20.19+** (Node 22 or 24 LTS recommended; the project uses Vite 8 and Vitest 5). `package.json` declares `"engines": { "node": ">=20.19.0" }`.
- npm 10+ (bundled with Node).
- A modern Chromium, Firefox, or Safari browser for Canvas/SVG export features.

### Steps

```bash
cd vectorforge
npm install          # installs exact versions from package-lock.json
npm run dev          # start the Vite dev server (http://localhost:5173)
```

Production build and local preview:

```bash
npm run build        # type-check (tsc -b) and build to dist/
npm run preview      # serve dist/ at http://localhost:4173
```

Other checks:

```bash
npm run typecheck    # TypeScript project build check only
npm test             # Vitest unit/component tests (12 files, 125 tests)
npm run test:watch   # Vitest in watch mode
```

---

## Using the ZIP archive

The deliverable archive `vectorforge.zip` (next to the project folder, at `/home/igor/Documents/Default Project/vectorforge.zip`) contains the full source tree without `node_modules` or `dist`. To run it:

```bash
unzip vectorforge.zip -d vectorforge
cd vectorforge
npm install
npm run build
npm run preview
# or: npm run dev
```

The archive includes `package-lock.json`, so `npm install` resolves the same pinned dependency versions.

---

## Routes

### Public site

| Path | Page |
|---|---|
| `/` | Home |
| `/tools` | Tools overview |
| `/tools/svg-optimizer` | SVG Optimizer landing |
| `/tools/svg-preview` | SVG Preview landing |
| `/tools/svg-sprite-builder` | SVG Sprite Builder landing |
| `/tools/svg-color-editor` | SVG Color Editor landing |
| `/tools/svg-converter` | SVG Converter landing |
| `/tools/svg-inspector` | SVG Inspector landing |
| `/pricing` | Pricing and plan comparison |
| `/docs` | Docs overview |
| `/docs/:sectionId` | Docs section (`getting-started`, `workspace`, `optimizer`, `preview`, `sprite-builder`, `color-editor`, `converter`, `inspector`, `privacy-security`, `plans`, `keyboard-shortcuts`, `troubleshooting`) |
| `/about` | About |
| `/contact` | Contact form (mailto draft) |
| `/privacy` | Privacy policy |
| `/terms` | Terms of use |
| `*` | 404 page |

### Workspace app

| Path | Page |
|---|---|
| `/app` | Workspace dashboard |
| `/app/optimizer` | SVG Optimizer |
| `/app/preview` | SVG Preview |
| `/app/sprite` | SVG Sprite Builder |
| `/app/colors` | SVG Color Editor |
| `/app/converter` | SVG Converter |
| `/app/inspector` | SVG Inspector |
| `/app/billing` | Plan & billing (sign-in, crypto checkout, payment history) |
| `/app/admin` | Payment approvals (email allowlist in `billing_admins`) |
| `/app/billing/callback` | Legacy Zarinpal return page (disabled) |
| `/app/settings` | Settings |
| `/app/*` | 404 page |

Routes are code-split with `React.lazy` behind a shared `<Suspense>` loader. `ScrollToTop` restores scroll position on navigation.

---

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | `tsc -b` then `vite build` into `dist/` |
| `npm run preview` | Serves `dist/` on port 4173 |
| `npm run typecheck` | TypeScript build check only |
| `npm test` | Runs all Vitest suites once |
| `npm run test:watch` | Runs Vitest in watch mode |

---

## Project structure

```text
vectorforge/
├── index.html                  # theme preload, meta tags, app mount
├── package.json / package-lock.json
├── vite.config.ts              # React plugin, Vitest config, @ alias
├── tsconfig*.json
├── .env.example                # optional Supabase / Google build variables
├── supabase/
│   ├── config.toml
│   ├── migrations/             # profiles, payment_requests, RLS, billing RPCs
│   └── functions/              # optional legacy Edge Functions (not needed for crypto)
├── public/
│   ├── _redirects              # SPA fallback (Netlify-style)
│   ├── _headers                # security headers and asset caching
│   ├── favicon.svg, og-image.png
│   ├── robots.txt, sitemap.xml
│   └── examples/               # sample SVGs used by landing pages and docs
└── src/
    ├── main.tsx                # provider tree and router mount
    ├── App.tsx                 # public + app route tables, global UpgradeDialog
    ├── config/                 # plans, support email/wallets
    ├── content/                # tool metadata and docs sections
    ├── contexts/               # Settings, Auth, Plan, Workspace, Toast, Status providers
    ├── hooks/                  # useSvgIntake, useToolFiles, useSvgObjectUrl, useSeo
    ├── lib/                    # optional Supabase client + auth redirect helpers
    ├── services/
    │   ├── account/            # effective plan resolver (expiry-aware)
    │   ├── billing/            # billing API, crypto assets/hash validation, format/callback
    │   ├── file/               # validation, recent-file persistence
    │   ├── svg/                # parse, sanitize, optimize, colors, sprite, inspect
    │   └── export/             # browser download helpers, Canvas rasterization
    ├── components/
    │   ├── account/            # SignInForm, AuthDialog, AccountMenu
    │   ├── billing/            # PaymentPanel (crypto checkout + history)
    │   ├── common/             # buttons, Modal, ConfirmDialog, Tabs, Toggle, ProGate…
    │   ├── editor/             # SvgPreview, SvgImage, background helpers
    │   ├── files/              # Dropzone, ToolFilesPanel, ToolOnboarding, picker
    │   ├── layout/             # public header/footer, app shell, tool shell
    │   └── public/             # ToolCard and marketing components
    ├── pages/
    │   ├── public/             # Home, Tools, ToolLanding, Pricing, Docs, About…
    │   └── app/                # Dashboard, Settings, Billing, Admin and the six tools
    ├── styles/                 # tokens, base, components, layout, pages, tools
    ├── utils/                  # clipboard, formatting, storage, xmlHighlight, misc
    ├── types/                  # shared TypeScript types
    └── test/setup.ts           # jsdom polyfills for Vitest
```

Provider order in `src/main.tsx`:

```text
StrictMode → ErrorBoundary → SettingsProvider → ToastProvider → AuthProvider → PlanProvider → WorkspaceProvider → StatusProvider → BrowserRouter
→ WorkspaceProvider → StatusProvider → BrowserRouter → App
```

### Where the logic lives

- **Optimizer**: `src/services/svg/optimize.ts` wraps `svgo/browser` with presets, plugin overrides, and result stats.
- **Sanitizer**: `src/services/svg/sanitize.ts` walks the parsed DOM, removes unsafe nodes/attributes, and returns a clean serialized SVG plus a report.
- **Color editor**: `src/services/svg/colors.ts` extracts palette entries and rewrites occurrences across attributes, inline styles, and `<style>` blocks, with an undo/redo stack in `ColorTool`.
- **Sprite builder**: `src/services/svg/sprite.ts` builds `<symbol>` elements with viewBox normalization, ID collisions detection, internal reference prefixing, title injection, and optional minification.
- **Converter**: `src/services/export/png.ts` rasterizes sanitized SVGs via `Image` + `<canvas>` and encodes PNG/WebP/JPEG with `toBlob`.
- **Inspector**: `src/services/svg/inspect.ts` analyses structure, tags, IDs, classes, styles, and produces the accessibility audit and JSON report data.
- **Download / ZIP**: `src/services/export/download.ts` and JSZip create per-file downloads and batch archives.

---

## Configuration

- **Plan limits, price, and feature lists**: `src/config/plans.ts` (`PLANS`, `PRO_PRICE`, `PRO_FEATURES`, `PLAN_COMPARISON`). Copy that says "14 plugin" appears in the home page, pricing page, docs, and plan config — update together if the number changes.
- **Contact email and support wallets**: defined once in `src/config/support.ts` (`CONTACT_EMAIL`, `CRYPTO_WALLETS`) and shown on the Contact and Pricing pages and in legal pages. Current email: `amirgames2400@gmail.com`; wallets: Bitcoin (Bech32) `bc1qs9kgjrqky6ye37at6hp2fdvgegmgpzwpxujls2` and Ethereum/EVM `0x264e0fe794b9B6677D34A5e948408fa5dd3BF8a4` (ETH and ERC-20 tokens such as USDT/USDC on Ethereum). The contact form opens the user's mail app and stores/sends nothing itself. Never publish a token contract address as a receive address: USDT on Ethereum is sent to the EVM wallet above.
- **Canonical origin / SEO files**: `VITE_SITE_URL` (no trailing slash) sets the canonical origin at build time. When unset it defaults to `https://amirgames2400.github.io/vectorforge`; the Cloudflare Pages project builds with `VITE_SITE_URL=https://vectorforge-app.pages.dev`. `scripts/postbuild.mjs` writes `dist/sitemap.xml`, `dist/robots.txt`, and per-route canonical/Open Graph tags from that origin, while `src/hooks/useSeo.ts` uses the same env value for client-side navigation (stripping the Vite base path on project sites). `public/google544f3d9543e60209.html` and the matching meta tag in `index.html` verify ownership in Google Search Console for the GitHub Pages `/vectorforge/` URL-prefix property.
- **Storage keys**:
  - `vf.settings.v1` — `{ theme, checkerboard, autoOptimize, saveRecent }`
  - `vf.recent.v1` — up to 8 recent valid files
  - `vf.auth.v1` — Supabase session (only after sign-in)
  - `vf.zarinpal.callback` — pending Zarinpal return authority (temporary)
- **Accounts and payments (optional)**: copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and optionally `VITE_GOOGLE_AUTH_ENABLED=true`. Apply both migrations in `supabase/migrations/` (`20261221000000_accounts_and_payments.sql` and `20261221010000_billing_rpc.sql`) in the Supabase SQL editor. No Edge Functions, server secrets, or service-role key are needed for crypto billing. Only public values belong in Vite env variables (`VITE_*`). See `DEPLOY.md` for step-by-step setup.
- **Examples**: `public/examples/*.svg` are referenced by docs and landing pages (including `unsafe-demo.svg` to demonstrate sanitization).
- **Dependencies**: exact versions are pinned in `package.json` and locked in `package-lock.json`.

---

## Testing

- **Unit and service tests** live next to the code as `src/**/*.test.ts` and run with Vitest in a jsdom environment (`src/test/setup.ts` polyfills `URL.createObjectURL`, `matchMedia`, `ResizeObserver`, etc.).
  - Current status: **15 test files, 147 tests passing** (`npm test`).
  - Coverage includes file validation, SVG parsing, sanitization, color extraction/replacement, inspector analysis, SVGO optimization, sprite building, recent-file persistence, XML highlighting, formatting helpers, `ProGate`/`PlanContext` access control (legacy preview flag cleared, inert/hidden gated controls, click/keyboard interception, and no local unlock in the upgrade dialog), support wallet copying/configuration, effective plan/expiry resolution, crypto payment asset mapping and transaction hash validation, and Zarinpal billing formatting/callback storage.
- **Type checking**: `npm run typecheck` passes with zero errors; `npm run build` succeeds.
- **Browser verification**: the production build was exercised end-to-end with system Chrome (headless) over CDP against `vite preview` on port 4173 at desktop (1440×960) and mobile (390×844) sizes, covering public and app routes, every tool flow (optimizer presets/gated Pro controls/ZIP, preview zoom/pan/backgrounds, sprite IDs/duplicates/reordering/gated Pro options, color replacement/undo/alpha/gated HSL/export, real Canvas PNG/WebP/JPEG conversions and ZIP verification, inspector tabs/gated audit/JSON report, unsafe SVG sanitization with zero external requests), dashboard/workspace, settings, pricing, docs, contact validation and `mailto:` draft, 404, and mobile navigation. Gating checks confirm the blurred Pro sections stay inert and hidden from assistive technology, reject clicks and keyboard focus, and that the upgrade dialog offers no local unlock. These browser checks are a verification harness rather than part of the shipped test suite; only Vitest tests live in the repository.

---

## Browser support

Built for current evergreen browsers:

- Chrome / Edge 111+ (recommended; full Canvas WebP/JPEG/PNG encoding)
- Firefox 113+
- Safari 16.4+ (WebP export depends on the browser's Canvas encoder; if a format cannot be encoded, the Converter reports an error instead of producing a broken file)

Raster formats are produced with the browser's own `canvas.toBlob` encoders, so exact encoder output can vary slightly between browsers. PNG is always available and lossless. `crypto.randomUUID` has a fallback path for older engines.

---

## Deployment

The build output in `dist/` is a static site and can be hosted for free on Cloudflare Pages, Netlify, Vercel, or any static host (S3 + CloudFront, Nginx, etc.). No server of your own is required: accounts and payments are optional and run on a free Supabase project (edge functions + Postgres) when configured. Without the `VITE_SUPABASE_*` build variables, no backend is contacted at all.

**Free deployment (no server purchase):** see [`DEPLOY.md`](./DEPLOY.md) for step-by-step Cloudflare Pages, Netlify Drop, Vercel, and GitHub Pages instructions (with a Persian summary). `netlify.toml`, `vercel.json`, `public/_redirects`, `public/_headers`, and the GitHub Actions workflow `.github/workflows/deploy-pages.yml` are already included. Two live deployments are configured:

- **Cloudflare Pages (root domain, recommended mirror):** `https://vectorforge-app.pages.dev/` — project `vectorforge-app` connected to GitHub `amirgames2400/vectorforge` (`main`), auto-deployed on every push. Build command `npm run build`, output directory `dist`, and build variables `VITE_SITE_URL=https://vectorforge-app.pages.dev`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `NODE_VERSION=24`. `public/_redirects` proxies `/app` and `/app/*` to `/` so account, billing, and admin routes boot the SPA, while `public/_headers` adds security and asset-cache headers.
- **GitHub Pages (project site):** `https://amirgames2400.github.io/vectorforge/` — `.github/workflows/deploy-pages.yml` builds under `/vectorforge/` via `BASE_PATH` and the default GitHub `VITE_SITE_URL`. A companion root repo `amirgames2400/amirgames2400.github.io` serves `https://amirgames2400.github.io/robots.txt`, `/sitemap.xml`, and a redirect at `/` to `/vectorforge/`.

`scripts/postbuild.mjs` uses the public route list in `scripts/routes.mjs` to generate a static `<route>/index.html` (with its own title, description, canonical, and Open Graph tags) for every public page and sitemap URL, so deep links return HTTP 200 on both hosts. It also writes `dist/sitemap.xml`, `dist/robots.txt`, `dist/404.html` (noindex fallback for unknown paths), and `.nojekyll` — all using `VITE_SITE_URL` (default `https://amirgames2400.github.io/vectorforge`).

1. `npm ci && npm run build` (optionally `VITE_SITE_URL=https://your-host.example npm run build`)
2. Upload the contents of `dist/` (or connect the repository to a static host, as Cloudflare Pages does).
3. Configure **SPA history fallback** for app-only routes (React Router handles `/app/*`, `/tools/*`, `/docs/*`, and the 404 page client-side).
   - `public/_redirects` proxies `/app` and `/app/*` to `/` for Cloudflare Pages (`200` rewrites; proxying to `/index.html` gets a 308 to `/`, so target `/`). Public pages are served by their pre-rendered static files first.
   - `public/_headers` adds `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, and long-lived caching for `/assets/*` (Netlify and Cloudflare Pages).
   - `vercel.json` provides the equivalent SPA rewrite and security/cache headers for Vercel.
   - GitHub Pages cannot rewrite `/app/*`; the static public routes generated by `scripts/postbuild.mjs` return 200, while app routes are served by `404.html` (the SPA still boots).
   - On other hosts, replicate those rules (e.g. Nginx `try_files $uri /index.html;`) or use hash routing if the host cannot rewrite.
4. If you move to a custom domain or another host, set `VITE_SITE_URL` (no trailing slash) for canonical/sitemap/robots/Open Graph URLs and update `BASE_PATH` if the site is not at the domain root. Add the new `https://<host>/app/billing` URL to Supabase Auth **Redirect URLs**.
5. `BASE_PATH` in `vite.config.ts` controls Vite's `base`, and `main.tsx` derives the router `basename` from it; the default `/` needs no changes for root hosts (Cloudflare Pages) or local development.

---

## Known limitations

- **Accounts and payments require Supabase configuration.** Email magic link + optional Google OAuth, the `profiles`, `payment_requests`, and `billing_admins` tables, RLS, and the billing RPCs live in `supabase/`. Without a Supabase project and its public build variables, account UI is hidden, Pro stays locked on Free, and there is no checkout. With Supabase configured, only the manually reviewed crypto flow is offered; Zarinpal is disabled.
- **Crypto payments are reviewed manually.** The site does not run a blockchain indexer; the admin checks the submitted transaction hash on Etherscan or mempool.space before approving. Only USDT on Ethereum (ERC-20), ETH, and BTC on their mainnets are supported; sending another asset or using the wrong network may result in lost funds.
- **Payments use third-party services.** Supabase (free tier) is an external service with its own limits, availability, and terms. Payments are one-time 30-day passes with no auto-renewal; refunds and account deletion are handled by emailing `amirgames2400@gmail.com`.
- **Session workspace is ephemeral.** Files in the workspace are kept in memory and disappear when the tab closes; only valid recent files (up to 8) persist in `localStorage`. The recent-file cap also limits stored characters to roughly 320k.
- **Contact form does not send mail itself.** It validates and opens a `mailto:` draft to `amirgames2400@gmail.com`; delivery depends on the user's configured mail app. The public site runs on the free GitHub Pages URL (`https://amirgames2400.github.io/vectorforge/`); a custom domain can be connected later.
- **Tool-specific limits**: 40 workspace files; plan batch limits (3 Free / 25 Pro when active); 2 MB / 10 MB per file; 2048 px / 4096 px max raster side and 2× / 4× max scale; Pro raster area capped at 16.7 megapixels to protect the tab.
- **SVG sanitization is protective, not a formal security proof.** It strips scripts, event handlers, foreignObject, external references, `javascript:` URLs, and unsafe CSS from previews and rasterization. The Optimizer deliberately processes source markup with SVGO and exports optimized source text; review optimized source before publishing it. Previews never execute SVG scripts.
- **Color editor scope**: edits colors in presentation attributes, inline style declarations, and `<style>` blocks; it does not rewrite colors inside scripts (stripped by the sanitizer) or external stylesheets.
- **Sprite builder** produces `<symbol>` sprites with `<use>` snippets; it does not generate raster sprites or CSS sprite sheets with background positions.
- **Converter** produces raster output via Canvas; very large exports or formats unsupported by the browser's encoder show a clear error. JPEG always uses an opaque background; WebP quality is used when supported.
- **Dependency audit**: `npm audit --omit=dev` reports 3 moderate advisories transitively through SVGO 4.1.0 → `css-select` / `css-what` (deeply nested selector parsing and related issues). The only automated fix is downgrading to SVGO 3.x, which is a breaking change; SVGO 4.1.0 is pinned intentionally. Because processing is local, the practical impact is limited to a malicious local file causing CPU/stack pressure during optimization; the app does not use these selectors to style its own UI.
- **E2E harness not bundled**: automated browser flows were run during development with system Chrome over CDP, but the shipped repository's automated test suite is Vitest-based.
- **Asset placeholders**: `og-image.png` and example SVGs are sample content for this build; contact email and tip wallets are configured in `src/config/support.ts`.

---

## Acknowledgements

- [React](https://react.dev/) and [React Router](https://reactrouter.com/)
- [Vite](https://vite.dev/) and [Vitest](https://vitest.dev/)
- [SVGO](https://github.com/svg/svgo) for SVG optimization in the browser
- [JSZip](https://stuk.github.io/jszip/) for batch archives
- [Lucide](https://lucide.dev/) for icons
- [Inter](https://rsms.me/inter/) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/) via Fontsource
