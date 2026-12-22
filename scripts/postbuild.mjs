import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { PUBLIC_ROUTES, SITE_URL, fullTitleFor } from './routes.mjs';

/**
 * GitHub Pages (and other static hosts that cannot rewrite every path) need:
 * - static route directories with their own index.html so deep links return HTTP 200
 *   instead of a 404 fallback,
 * - per-route title/description/canonical/OG tags in the raw HTML for crawlers,
 * - a 404.html fallback for app-only routes (/app/...) and unknown paths,
 * - a .nojekyll marker so folders and hashed asset names are served as-is.
 */
const dist = join(process.cwd(), 'dist');
const template = await readFile(join(dist, 'index.html'), 'utf8');

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const escapeAttr = (value) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function setMetaContent(html, attr, key, content) {
  const pattern = new RegExp(
    `(<meta\\s+${attr}="${escapeRegExp(key)}"[^>]*?\\bcontent=")[^"]*(")`,
    'i',
  );
  if (!pattern.test(html)) return html;
  return html.replace(pattern, (_match, prefix, suffix) => `${prefix}${escapeAttr(content)}${suffix}`);
}

function renderRoute(route) {
  const url = `${SITE_URL}${route.path === '/' ? '/' : route.path}`;
  const fullTitle = fullTitleFor(route);
  let html = template;

  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeAttr(fullTitle)}</title>`);
  html = setMetaContent(html, 'name', 'description', route.description);
  html = setMetaContent(html, 'property', 'og:title', fullTitle);
  html = setMetaContent(html, 'property', 'og:description', route.description);
  html = setMetaContent(html, 'property', 'og:url', url);
  html = setMetaContent(html, 'property', 'og:image', `${SITE_URL}/og-image.png`);
  html = setMetaContent(html, 'name', 'twitter:title', fullTitle);
  html = setMetaContent(html, 'name', 'twitter:description', route.description);
  html = setMetaContent(html, 'name', 'twitter:image', `${SITE_URL}/og-image.png`);
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/i,
    `<link rel="canonical" href="${escapeAttr(url)}" />`,
  );

  return html;
}

// Rewrite every public page (including the home page) with this deployment's origin.
for (const route of PUBLIC_ROUTES) {
  const outFile =
    route.path === '/'
      ? join(dist, 'index.html')
      : join(dist, route.path.replace(/^\/+|\/+$/g, ''), 'index.html');
  await mkdir(dirname(outFile), { recursive: true });
  await writeFile(outFile, renderRoute(route));
}

// 404.html boots the SPA for app routes and unknown URLs, but should never be indexed.
const notFound = template.replace(
  /<\/head>/i,
  '    <meta name="robots" content="noindex, nofollow" />\n  </head>',
);
await writeFile(join(dist, '404.html'), notFound);
await writeFile(join(dist, '.nojekyll'), '');

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...PUBLIC_ROUTES.map(
    (route) =>
      `  <url><loc>${SITE_URL}${route.path === '/' ? '/' : route.path}</loc><priority>${route.priority}</priority></url>`,
  ),
  '</urlset>',
  '',
].join('\n');
await writeFile(join(dist, 'sitemap.xml'), sitemap);
await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

console.log(
  `Postbuild: wrote ${PUBLIC_ROUTES.length} static route pages, dist/sitemap.xml, dist/robots.txt, dist/404.html, and dist/.nojekyll (origin ${SITE_URL}).`,
);
