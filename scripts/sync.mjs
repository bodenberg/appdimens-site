// Takes the facts shown on the site from the AppDimens repositories: the guides, the conformance cases, the skills,
// how each library writes a size, and real answers of the MCP server.   npm run sync
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import GithubSlugger from 'github-slugger';
import { factor, tokenName } from '../src/lib/engine.ts';
import { pinsFile, root, run, source } from './sources.mjs';

const data = join(root, 'src/data');
const save = (name, value) => writeFileSync(join(data, name), `${JSON.stringify(value, null, 1)}\n`);
const hub = source('appdimens');
const skills = source('appdimens-skills');
const mcp = source('appdimens-mcp');
const plugin = source('appdimens-plugin');
const php = source('appdimens-php');
writeFileSync(pinsFile, `${JSON.stringify({ appdimens: hub.sha, 'appdimens-skills': skills.sha, 'appdimens-mcp': mcp.sha, 'appdimens-plugin': plugin.sha, 'appdimens-php': php.sha }, null, 2)}\n`);

// ── Guides ───────────────────────────────────────────────────────────────────────────────────────
const DOCS = [
  ['guide', 'DOCS/GUIDE.md'], ['examples', 'DOCS/EXAMPLES.md'], ['platforms', 'DOCS/PLATFORMS.md'], ['orientation', 'DOCS/ORIENTATION.md'],
  ['custom', 'DOCS/CUSTOM.md'], ['migration', 'DOCS/MIGRATION.md'], ['theory', 'DOCS/THEORY.md'], ['specification', 'conformance/SPEC.md'],
];
const slugOf = new Map(DOCS.map(([slug, path]) => [path, slug]));
const docs = join(root, 'src/content/docs');
/** A heading as the page shows it: a plain hyphen (GitHub names it so), and no formula, whose text would come out three times. */
const plain = (heading) => heading.replaceAll('\u2011', '-').replace(/\$([^$]+)\$/g, (_, math) => math.replace(/\^\{(\w+)\}/g, '<sup>$1</sup>'));
const withoutCode = (text) => text.replace(/^[ \t]*(```+|~~~+)[\s\S]*?^[ \t]*\1[ \t]*$/gm, '');
/** The headings of each guide: their ids without repeated hyphens → their ids. Some links of the guides differ there. */
const loose = (id) => id.replace(/-+/g, '-');
const anchors = new Map(DOCS.map(([slug, path]) => {
  const slugger = new GithubSlugger();
  const lines = withoutCode(readFileSync(join(hub.dir, path), 'utf8')).match(/^#{1,6} .+$/gm);
  return [slug, new Map(lines.map((line) => [line, plain(line.replace(/^#+ /, '')).replace(/<[^>]+>|[`*]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')])
    .map(([line, words]) => [loose(new GithubSlugger().slug(words)), line.startsWith('# ') ? 'main' : slugger.slug(words)]))];
}));
const anchor = (slug, hash) => (hash ? `#${anchors.get(slug).get(loose(decodeURIComponent(hash.slice(1)))) ?? hash.slice(1)}` : '');
rmSync(docs, { recursive: true, force: true });
mkdirSync(docs, { recursive: true });
for (const [slug, path] of DOCS) {
  const folder = path.slice(0, path.lastIndexOf('/') + 1);
  const target = (href) => {
    if (href.startsWith('#')) return anchor(slug, href);
    if (/^(https?:|mailto:)/.test(href)) return href;
    const url = new URL(href, `https://x/${folder}`);
    const file = decodeURIComponent(url.pathname.slice(1));
    if (slugOf.has(file)) return `../${slugOf.get(file)}/${anchor(slugOf.get(file), url.hash)}`;
    return /\.(png|jpe?g|svg|webp|gif)$/i.test(file)
      ? `https://raw.githubusercontent.com/bodenberg/appdimens/${hub.sha}/${file}`
      : `https://github.com/bodenberg/appdimens/blob/main/${file}${url.hash}`;
  };
  const text = readFileSync(join(hub.dir, path), 'utf8');
  const title = /^#\s+(.+)$/m.exec(text)[1].replace(/[*`]/g, '').trim();
  const body = text
    .replace(/^#\s+.+\n/m, '')
    .replace(/(\]\()([^)\s]+)(\))/g, (_, a, href, b) => a + target(href) + b)
    .replace(/((?:src|href)=")([^"]+)(")/g, (_, a, href, b) => a + target(href) + b)
    // A formula of its own needs its $$ on lines of their own: otherwise the parser takes the rest of the page as math
    .replace(/^([ \t]*)\$\$([\s\S]+?)\$\$[ \t]*$/gm, (_, indent, math) => `${indent}$$\n${indent}${math.trim().replaceAll('↔', '}\\leftrightarrow\\text{')}\n${indent}$$`)
    .replace(/^#{2,6} .+$/gm, plain)
    // GitHub's boxes, as quotes with a name
    .replace(/^> \[!(\w+)\]\s*$/gm, (_, kind) => `> **${kind[0]}${kind.slice(1).toLowerCase()}**\n>`);
  writeFileSync(join(docs, `${slug}.md`), `---\ntitle: ${JSON.stringify(title)}\nsource: ${JSON.stringify(path)}\n---\n${body}`);
}

// ── Conformance cases, in the order the page draws them ─────────────────────────────────────────────────
const vectors = join(hub.dir, 'conformance/vectors');
const read = (file) => JSON.parse(readFileSync(join(vectors, file), 'utf8'));
const factors = read('factors.json');
const suites = [
  // 12 strategies × 11 axes × 4 flags × 20 screens, plus one custom sensitivity for each of the 20 screens and 2 strategies
  ...readdirSync(vectors).filter((f) => f !== 'factors.json').map((f) => [f === 'custom-strategies.json' ? 'custom' : f.replace('.json', ''), read(f).cases.length]),
];
const readme = readFileSync(join(hub.dir, 'conformance/README.md'), 'utf8');
const listed = Object.fromEntries([...readme.matchAll(/^\| `([\w-]+)` \| ([\d ]+) \|/gm)].map((m) => [m[1], Number(m[2].replace(/ /g, ''))]));
const total = Number(/\*\*Total\*\* \| \*\*([\d ]+)\*\*/.exec(readme)[1].replace(/ /g, ''));
for (const [name, count] of suites) if (listed[name] !== count) throw new Error(`The hub says ${listed[name]} cases for ${name}, its file has ${count}`);
if (Object.values(listed).reduce((a, b) => a + b, 0) !== total) throw new Error('The suites do not add up to the total of the hub');
save('conformance.json', { total, suites: Object.entries(listed).map(([name, count]) => ({ name, count })) });
// The cases the site's own calculator is tested with
writeFileSync(join(root, 'tests/unit/factors.json'), JSON.stringify(factors));

// ── Skills ──────────────────────────────────────────────────────────────────────────────────────────────
save('skills.json', readdirSync(join(skills.dir, 'skills')).filter((d) => d.startsWith('appdimens-')).sort());

// ── How each library writes a size ──────────────────────────────────────────────────────────────────────
run('npm', ['ci', '--silent', '--ignore-scripts', '--no-audit', '--no-fund'], mcp.dir);
run('npm', ['run', 'build', '--silent'], mcp.dir);
const bundled = join(root, 'node_modules/.cache/site-platforms.mjs');
await build({ entryPoints: [join(mcp.dir, 'src/platforms.ts')], bundle: true, format: 'esm', platform: 'node', outfile: bundled, logLevel: 'error' });
const { convert, PLATFORMS } = await import(`${pathToFileURL(bundled)}?${Date.now()}`);
const screen = { name: 'x', width: 300, height: 533, density: 1, fontScale: 1, smallestWidth: 300, landscape: false, multiWindow: false, device: 'phone' };
const none = new Map();
// These five measure the whole window, so an axis would change nothing
const WHOLE = new Set(['diagonal', 'perimeter', 'fit', 'fill', 'density']);
const calls = {};
for (const { id } of PLATFORMS) {
  if (id === 'games') continue; // sizes there are pixels of a reference resolution
  calls[id] = {};
  for (const strategy of factors.strategies) for (const kind of ['layout', 'text']) for (const axis of ['s', 'w', 'h']) for (const aspect of [false, true]) {
    if (axis !== 's' && WHOLE.has(strategy)) continue;
    let made = null;
    try { made = convert(37 * factor(strategy, { w: 300, h: 533, density: 1 }, axis, aspect), { strategy, axis, aspect, kind, platform: id }, screen, none); } catch { /* this library has no such name */ }
    const name = tokenName(strategy, axis, kind === 'text', aspect);
    if (!made?.code) { calls[id][name] = null; continue; }
    if (made.base !== 37) throw new Error(`${id} ${name}: ${made.base} instead of 37`);
    // The second number of lv_ad_dimen is what it gives when the text is wrong
    calls[id][name] = made.code.replace('37', '{n}').replace(/(lv_ad_dimen\(.+, )\d+\)$/, '$1{n})');
    if (!calls[id][name].includes('{n}')) throw new Error(`${id} ${name}: no number in ${made.code}`);
  }
}
// Go is not in the MCP server yet. Its method is the name with a capital; names ending in a are tokens.
if (!calls.go) calls.go = Object.fromEntries(Object.keys(calls.apple).map((n) => [n, n.endsWith('a') ? `d.Resolve({n}, appdimens.MustToken("${n}"))` : `d.${n[0].toUpperCase()}${n.slice(1)}({n})`]));
// Most libraries write every name the same way: keep the pattern, and only the exceptions one by one.
save('calls.json', Object.fromEntries(Object.entries(calls).map(([id, names]) => {
  const all = Object.entries(names);
  const patterns = [...new Set(all.filter(([, c]) => c).map(([n, c]) => c.replaceAll(n, '{u}')))];
  const most = patterns.map((p) => [p, all.filter(([n, c]) => c === p.replaceAll('{u}', n)).length]).sort((a, b) => b[1] - a[1])[0][0];
  const other = all.filter(([n, c]) => c !== most.replaceAll('{u}', n));
  return [id, { pattern: most, except: Object.fromEntries(other.filter(([, c]) => c)), missing: other.filter(([, c]) => !c).map(([n]) => n).join(' ') }];
})));

// ── Real answers of the MCP server ──────────────────────────────────────────────────────────────────────
const { Client } = await import(pathToFileURL(join(mcp.dir, 'node_modules/@modelcontextprotocol/client/dist/index.mjs')));
const { StdioClientTransport } = await import(pathToFileURL(join(mcp.dir, 'node_modules/@modelcontextprotocol/client/dist/stdio.mjs')));
const client = new Client({ name: 'appdimens-site', version: '1.0.0' });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(mcp.dir, 'dist/main.mjs'), '--no-files'] }));
const { tools } = await client.listTools();
const DEMOS = [
  ['design', 'convert_design_sizes', { values: [8, 16, 24, 56], base_screen: { width: 412, height: 917 }, platform: 'flutter', check_on: [{ id: 'ipad-pro-11' }] }],
  ['sizes', 'calculate_sizes', { sizes: ['16asdp', '16sdp', '18assp'], screens: [{ id: 'medium-phone' }, { id: 'ipad-pro-11' }, { width: 1920, height: 1080 }] }],
  ['rule', 'check_custom_strategies', { formula: 'base * min(sw / 360, 1.4)', screens: [{ width: 360, height: 800 }, { width: 600, height: 960 }, { width: 1280, height: 800 }] }],
  ['code', 'check_code', { code: 'Card(Modifier.padding(16.dp)) {\n  Text("Total", fontSize = 18.ssp)\n}', file_name: 'Total.kt' }],
];
const demos = [];
for (const [id, tool, input] of DEMOS) {
  const known = tools.find((t) => t.name === tool);
  if (!known) throw new Error(`The MCP server has no tool ${tool}`);
  const answer = await client.callTool({ name: tool, arguments: input });
  if (answer.isError) throw new Error(`${tool}: ${answer.content[0].text}\n${JSON.stringify(known.inputSchema.properties, null, 1)}`);
  demos.push({ id, tool, input, answer: answer.content[0].text });
}
await client.close();
// check_project_files and inspect_project only exist when a folder is allowed
save('mcp.json', { tools: [...tools.map((t) => t.name), 'check_project_files', 'inspect_project'].filter((t, i, all) => all.indexOf(t) === i), demos });
console.log(`${DOCS.length} guides, ${total} cases, ${Object.keys(calls).length} platforms, ${demos.length} answers of the MCP server`);
