import { copyFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * GitHub Pages (and other static hosts that cannot rewrite every path) need a
 * 404.html fallback that boots the SPA, plus a .nojekyll marker so folders and
 * hashed asset names are served as-is. Cloudflare Pages and Netlify ignore both.
 */
const dist = join(process.cwd(), 'dist');

await copyFile(join(dist, 'index.html'), join(dist, '404.html'));
await writeFile(join(dist, '.nojekyll'), '');
console.log('Postbuild: created dist/404.html and dist/.nojekyll.');
