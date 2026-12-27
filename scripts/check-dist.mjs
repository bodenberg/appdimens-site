// Every address inside the built site must exist, with its #part. With --external, asks the outside addresses too.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './sources.mjs';

const dist = join(root, 'dist');
const base = (process.env.SITE_BASE ?? '/appdimens-site').replace(/\/$/, '');
const pages = readdirSync(dist, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
const html = new Map(pages.map((p) => [p, readFileSync(join(dist, p), 'utf8')]));
const ids = new Map([...html].map(([p, h]) => [p, new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
const text = (s) => s.replaceAll('&amp;', '&').replaceAll('&#38;', '&');
const problems = [];
const outside = new Map();
let inside = 0;
for (const [page, h] of html) {
  const here = `http://x${base}/${page.replace(/index\.html$/, '')}`;
  for (const [, raw] of h.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const url = new URL(text(raw), here);
    if (url.host !== 'x') { if (url.protocol === 'https:') outside.set(url.href, page); else if (url.protocol === 'http:') problems.push(`${page}: not https: ${raw}`); continue; }
    inside++;
    if (!url.pathname.startsWith(`${base}/`) && url.pathname !== base) { problems.push(`${page}: outside the base: ${raw}`); continue; }
    let file = decodeURIComponent(url.pathname.slice(base.length + 1));
    if (file === '' || file.endsWith('/')) file += 'index.html';
    if (!existsSync(join(dist, file)) || statSync(join(dist, file)).isDirectory()) { problems.push(`${page}: ${raw} does not exist`); continue; }
    if (url.hash.length > 1 && ids.has(file) && !ids.get(file).has(decodeURIComponent(url.hash.slice(1)))) problems.push(`${page}: no ${url.hash} in ${file}`);
  }
}
for (const [page, h] of html) {
  const seen = new Set();
  for (const [, id] of h.matchAll(/\sid="([^"]+)"/g)) { if (seen.has(id)) problems.push(`${page}: id "${id}" twice`); seen.add(id); }
  if ((h.match(/<h1[\s>]/g) ?? []).length !== 1) problems.push(`${page}: needs one h1`);
}
// A formula or a code block left open can swallow the rest of a guide
const guides = join(root, 'src/content/docs');
for (const file of readdirSync(guides)) {
  const page = `docs/${file.replace('.md', '')}/index.html`;
  const wanted = (readFileSync(join(guides, file), 'utf8').replace(/^\s*(```+|~~~+)[\s\S]*?^\s*\1\s*$/gm, '').match(/^#{2,6} /gm) ?? []).length;
  const main = /<main[\s\S]*<\/main>/.exec(html.get(page))[0];
  const shown = (main.match(/<h[2-6][\s>]/g) ?? []).length;
  if (shown !== wanted) problems.push(`${page}: ${shown} headings, the guide has ${wanted}`);
  if (main.includes('katex-error')) problems.push(`${page}: a formula does not render`);
}
console.log(`${pages.length} pages, ${inside} inside links, ${outside.size} outside links`);
if (process.argv.includes('--external')) {
  const list = [...outside].filter(([u]) => !u.startsWith('https://bodenberg.github.io')); // this site itself
  let unknown = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let next; (next = list.pop());) {
      const [url, page] = next;
      let status = 0;
      for (let i = 0; i < 3; i++) {
        try { status = (await fetch(url.split('#')[0], { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0 (appdimens-site link check)' } })).status; } catch { status = 0; }
        if (status === 200 || status === 404 || status === 410) break;
        await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
      }
      if (status === 404 || status === 410) problems.push(`${page}: ${url} answers ${status}`);
      else if (status !== 200) { unknown++; console.log(`? ${url}: ${status || 'no answer'}`); }
    }
  }));
  if (unknown) console.log(`${unknown} outside links gave no clear answer`);
}
for (const p of problems) console.log(`✗ ${p}`);
process.exit(problems.length ? 1 : 0);
