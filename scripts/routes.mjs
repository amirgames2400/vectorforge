/**
 * Public, indexable routes. Shared by the postbuild step to generate:
 * - static nested `index.html` files so GitHub Pages serves deep links with HTTP 200
 *   (GitHub Pages cannot rewrite unknown paths to a single HTML file),
 * - a sitemap whose URLs match those static pages exactly,
 * - per-route title, description, canonical, and Open Graph metadata in the raw HTML
 *   so crawlers that do not execute JavaScript still see the right content.
 *
 * Keep this list in sync with `src/App.tsx`, `src/content/tools.ts`, and
 * `src/content/docs.ts`.
 */
// Public origin used for canonical URLs, Open Graph, sitemap, and robots.txt.
// Defaults to the GitHub Pages project site; override with VITE_SITE_URL when
// building a mirror on another host (for example https://vectorforge.pages.dev).
export const SITE_URL = (
  process.env.VITE_SITE_URL?.trim() || 'https://amirgames2400.github.io/vectorforge'
).replace(/\/+$/, '');
export const SITE_NAME = 'VectorForge';

const docSections = [
  ['getting-started', 'Getting started', 'What VectorForge is, how it handles your files, and how to open your first SVG.'],
  ['workspace', 'Workspace and recent files', 'How the dashboard, session files, recent files, and local storage work.'],
  ['optimizer', 'SVG Optimizer', 'Presets, precision, plugin controls, multipass, and how to read the before/after report.'],
  ['preview', 'SVG Preview', 'Zoom, pan, backgrounds, checkerboard, and keyboard shortcuts for the preview stage.'],
  ['sprite-builder', 'SVG Sprite Builder', 'How symbols are generated, how IDs are managed, and what the Pro options change.'],
  ['color-editor', 'SVG Color Editor', 'How palette detection works, what replacement changes, and the Pro HSL and export tools.'],
  ['converter', 'SVG Converter', 'Scale math, custom dimensions, backgrounds, quality settings, and plan limits.'],
  ['inspector', 'SVG Inspector', 'Source view, structure tree, element inventory, style metrics, accessibility audit, and JSON export.'],
  ['privacy-security', 'Privacy and security', 'The local-only data model, SVG sanitization rules, and what is stored in your browser.'],
  ['plans', 'Plans and Pro access', 'Free versus Pro limits, how locked Pro controls work, and how accounts and payments activate Pro.'],
  ['keyboard-shortcuts', 'Keyboard shortcuts and accessibility', 'Shortcuts in the Preview tool, focus behavior, and accessibility support in the interface.'],
  ['troubleshooting', 'Troubleshooting', 'Common issues with files, previews, downloads, and local storage, and how to resolve them.'],
];

export const PUBLIC_ROUTES = [
  {
    path: '/',
    title: 'VectorForge — Make SVG work better',
    rawTitle: true,
    description:
      'VectorForge is a professional, local-first SVG toolkit. Optimize, preview, recolor, convert, and inspect SVG files right in your browser. No uploads, no account required.',
    priority: '1.0',
  },
  {
    path: '/tools/',
    title: 'SVG Tools — Optimize, Preview, Build Sprites, Edit Colors, Convert and Inspect',
    description:
      'Explore the six VectorForge SVG tools: optimizer, preview, sprite builder, color editor, converter, and inspector. All run locally in your browser.',
    priority: '0.9',
  },
  {
    path: '/tools/svg-optimizer/',
    title: 'SVG Optimizer — Compress and Clean SVG Files Online',
    description:
      'Free online SVG optimizer powered by SVGO. Remove comments and metadata, round numbers, merge paths, compare before/after sizes, and batch download optimized SVGs. Runs entirely in your browser.',
    priority: '0.8',
  },
  {
    path: '/tools/svg-preview/',
    title: 'SVG Preview — View and Test SVG Files on Any Background',
    description:
      'Preview SVG files in your browser with zoom, pan, fit-to-screen, checkerboard transparency, and light or dark backgrounds. Open multiple files, compare renders, and download the SVG safely.',
    priority: '0.8',
  },
  {
    path: '/tools/svg-sprite-builder/',
    title: 'SVG Sprite Builder — Create SVG Symbol Sprites Online',
    description:
      'Build an SVG sprite from multiple SVG icons in your browser. Edit symbol IDs, detect duplicates, reorder icons, preview the sprite sheet, and copy HTML, React, or CSS usage examples.',
    priority: '0.8',
  },
  {
    path: '/tools/svg-color-editor/',
    title: 'SVG Color Editor — Replace SVG Colors Online',
    description:
      'Detect and edit colors in SVG files. Change fills, strokes, gradient stops, and CSS colors, replace a color everywhere at once, preview live, undo changes, and download the edited SVG. Runs locally in your browser.',
    priority: '0.8',
  },
  {
    path: '/tools/svg-converter/',
    title: 'SVG to PNG Converter — Export SVG to WebP and JPEG',
    description:
      'Convert SVG to PNG, WebP, or JPEG in your browser. Choose scale or custom dimensions, set a background, batch convert multiple files, and download individually or as a ZIP. No uploads required.',
    priority: '0.8',
  },
  {
    path: '/tools/svg-inspector/',
    title: 'SVG Inspector — View SVG Structure, Metadata and Accessibility',
    description:
      'Inspect SVG files in your browser. View syntax-highlighted source, dimensions, viewBox, element counts, IDs, classes, styles, and a structure tree, plus an accessibility audit and JSON export on Pro.',
    priority: '0.8',
  },
  {
    path: '/pricing/',
    title: 'Pricing — Free SVG Toolkit and VectorForge Pro',
    description:
      'Use every VectorForge tool free in your browser. Pro adds advanced SVGO controls, WebP and JPEG export, larger batches, palette export, and accessibility audits for $4.99 per 30 days.',
    priority: '0.8',
  },
  {
    path: '/docs/',
    title: 'Documentation — Guides for Every SVG Tool',
    description:
      'Learn how to use VectorForge: getting started, optimizer presets, preview controls, sprite sheets, color editing, PNG/WebP/JPEG export, inspection, plans, security, and troubleshooting.',
    priority: '0.7',
  },
  ...docSections.map(([id, title, summary]) => ({
    path: `/docs/${id}/`,
    title: `${title} — Documentation`,
    description: summary,
    priority: '0.6',
  })),
  {
    path: '/about/',
    title: 'About VectorForge — Local-First SVG Tools',
    description:
      'VectorForge is a local-first SVG toolkit built around privacy, speed, and craft. Learn why it exists, how it works, and the principles behind every tool.',
    priority: '0.5',
  },
  {
    path: '/contact/',
    title: 'Contact — Questions, Bug Reports, and Feedback',
    description:
      'Get in touch about VectorForge. This site has no contact backend: the form prepares an email in your own mail app so your message is never stored on a server.',
    priority: '0.5',
  },
  {
    path: '/privacy/',
    title: 'Privacy Policy — Local-First by Design',
    description:
      'VectorForge processes files entirely in your browser. Read what stays on your device, what is stored in localStorage, and what this site does not collect.',
    priority: '0.3',
  },
  {
    path: '/terms/',
    title: 'Terms of Use — VectorForge',
    description:
      'The terms that apply when you use VectorForge: licence, acceptable use, local processing, plans and payments, disclaimers, and liability.',
    priority: '0.3',
  },
];

export function fullTitleFor(route) {
  if (route.rawTitle || route.title.includes(SITE_NAME)) return route.title;
  return `${route.title} — ${SITE_NAME}`;
}
