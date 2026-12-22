import { useEffect } from 'react';

const DEFAULT_SITE_URL = 'https://amirgames2400.github.io/vectorforge';

/**
 * Public origin of this deployment (no trailing slash). Defaults to the GitHub
 * Pages project site; override with `VITE_SITE_URL` for a root-domain mirror
 * such as Cloudflare Pages (`https://vectorforge.pages.dev`).
 */
export const SITE_URL = ((import.meta.env.VITE_SITE_URL ?? '').trim() || DEFAULT_SITE_URL).replace(/\/+$/, '');
export const SITE_NAME = 'VectorForge';

interface SeoOptions {
  /** Page title. The site name is appended automatically unless `rawTitle` is true. */
  title: string;
  description: string;
  /** Path beginning with "/" used for the canonical URL. Defaults to the current path. */
  path?: string;
  /** Use the title exactly as provided (for the home page and 404). */
  rawTitle?: boolean;
  noindex?: boolean;
}

function upsertMeta(selector: string, create: () => HTMLMetaElement, attr: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = create();
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, extra?: Record<string, string>) {
  let element = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.rel = rel;
    document.head.appendChild(element);
  }
  element.href = href;
  if (extra) {
    for (const [key, value] of Object.entries(extra)) element.setAttribute(key, value);
  }
}

/**
 * Update document title, description, canonical URL, Open Graph, and Twitter
 * tags for the active page. Keeps metadata in sync during client-side routing.
 */
export function useSeo({ title, description, path, rawTitle = false, noindex = false }: SeoOptions) {
  useEffect(() => {
    const fullTitle = rawTitle || title.includes(SITE_NAME) ? title : `${title} — ${SITE_NAME}`;
    const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
    const rawPath = path ?? window.location.pathname;
    const relativePath = base && rawPath.startsWith(base) ? rawPath.slice(base.length) : rawPath;
    const cleanPath = relativePath.replace(/^\/+|\/+$/g, '');
    // Public pages are pre-rendered as `<route>/index.html` by scripts/postbuild.mjs,
    // so GitHub Pages serves them at the trailing-slash URL with HTTP 200.
    const canonical = cleanPath ? `${SITE_URL}/${cleanPath}/` : `${SITE_URL}/`;

    document.title = fullTitle;
    upsertMeta(
      'meta[name="description"]',
      () => {
        const meta = document.createElement('meta');
        meta.name = 'description';
        return meta;
      },
      'name',
      'description',
      description,
    );
    upsertMeta(
      'meta[name="robots"]',
      () => {
        const meta = document.createElement('meta');
        meta.name = 'robots';
        return meta;
      },
      'name',
      'robots',
      noindex ? 'noindex, nofollow' : 'index, follow',
    );
    upsertMeta(
      'meta[property="og:title"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:title');
        return meta;
      },
      'property',
      'og:title',
      fullTitle,
    );
    upsertMeta(
      'meta[property="og:description"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:description');
        return meta;
      },
      'property',
      'og:description',
      description,
    );
    upsertMeta(
      'meta[property="og:url"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:url');
        return meta;
      },
      'property',
      'og:url',
      canonical,
    );
    upsertMeta(
      'meta[property="og:type"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:type');
        return meta;
      },
      'property',
      'og:type',
      'website',
    );
    upsertMeta(
      'meta[property="og:image"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:image');
        return meta;
      },
      'property',
      'og:image',
      `${SITE_URL}/og-image.png`,
    );
    upsertMeta(
      'meta[name="twitter:title"]',
      () => {
        const meta = document.createElement('meta');
        meta.name = 'twitter:title';
        return meta;
      },
      'name',
      'twitter:title',
      fullTitle,
    );
    upsertMeta(
      'meta[name="twitter:description"]',
      () => {
        const meta = document.createElement('meta');
        meta.name = 'twitter:description';
        return meta;
      },
      'name',
      'twitter:description',
      description,
    );
    upsertMeta(
      'meta[name="twitter:image"]',
      () => {
        const meta = document.createElement('meta');
        meta.name = 'twitter:image';
        return meta;
      },
      'name',
      'twitter:image',
      `${SITE_URL}/og-image.png`,
    );
    upsertLink('canonical', canonical);
  }, [title, description, path, rawTitle, noindex]);
}
