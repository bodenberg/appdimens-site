// Asks each registry which version it has, and writes src/data/status.json. The site offers an install command only for
// what this file calls published. A registry that does not answer keeps the last known answer.   npm run status
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { root } from './sources.mjs';

const file = `${root}src/data/status.json`;
let before = { packages: {} };
try { before = JSON.parse(readFileSync(file, 'utf8')); } catch { /* first run */ }

const stable = (list) => list.filter((v) => /^v?\d+(\.\d+)+$/.test(v)).map((v) => v.replace(/^v/, ''))
  .sort((a, b) => { const [x, y] = [a, b].map((v) => v.split('.').map(Number)); for (let i = 0; i < 4; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0); return 0; }).at(-1) ?? null;

/** Text of an address, null when it does not exist. Throws when the registry gives no clear answer. */
async function get(url) {
  for (let wait = 2000; ; wait *= 2) {
    const r = await fetch(url, { headers: { 'user-agent': 'appdimens-site-status' }, signal: AbortSignal.timeout(20_000) });
    if (r.ok) return r.text();
    if (r.status === 404 || r.status === 410) return null;
    if (wait > 8000 || (r.status !== 429 && r.status < 500)) throw new Error(`HTTP ${r.status}`);
    await new Promise((done) => setTimeout(done, wait));
  }
}
const json = (url, pick) => async () => { const t = await get(url); return t === null ? null : pick(JSON.parse(t)); };
const maven = (a) => [a, 'Maven Central', async () => { const t = await get(`https://repo1.maven.org/maven2/io/github/bodenberg/${a}/maven-metadata.xml`); return t && stable([...t.matchAll(/<version>([^<]+)/g)].map((m) => m[1])); }];
const npm = (p) => [p, 'npm', json(`https://registry.npmjs.org/${p}`, (d) => d['dist-tags']?.latest ?? null)];

const PACKAGES = [
  maven('appdimens-dynamic'), maven('appdimens-sdps'), maven('appdimens-ssps'), maven('appdimens-kmp'), maven('appdimens-games'),
  npm('webdimens'), npm('appdimens-react-native'), npm('appdimens-skills'), npm('appdimens-mcp'),
  ['appdimens_flutter', 'pub.dev', json('https://pub.dev/api/packages/appdimens_flutter', (d) => d.latest.version)],
  ['Bodenberg.AppDimens.Maui.Sdps', 'NuGet', json('https://api.nuget.org/v3-flatcontainer/bodenberg.appdimens.maui.sdps/index.json', (d) => stable(d.versions))],
  ['pypi', 'PyPI', json('https://pypi.org/pypi/appdimens/json', (d) => d.info.version)],
  ['crates', 'crates.io', json('https://crates.io/api/v1/crates/appdimens', (d) => d.crate.max_stable_version)],
  ['packagist', 'Packagist', json('https://repo.packagist.org/p2/bodenberg/appdimens.json', (d) => stable((d.packages['bodenberg/appdimens'] ?? []).map((v) => v.version)))],
  ['go', 'Go', async () => stable(((await get('https://proxy.golang.org/github.com/bodenberg/appdimens-go/@v/list')) ?? '').split('\n'))],
  ['platformio', 'PlatformIO', json('https://api.registry.platformio.org/v3/packages/bodenberg/library/appdimens-lvgl', (d) => d.version?.name ?? null)],
  ['ohpm', 'ohpm', json('https://ohpm.openharmony.cn/ohpm/appdimens', (d) => d['dist-tags']?.latest ?? null)],
  // Swift Package Manager reads the tags of the repository
  ['appdimens-ios', 'Swift Package Manager', async () => stable(execFileSync('git', ['ls-remote', '--tags', 'https://github.com/bodenberg/appdimens-ios'], { encoding: 'utf8' }).split('\n').map((l) => l.split('refs/tags/')[1] ?? ''))],
];

const packages = {};
await Promise.all(['Maven', ''].map(async (group) => {
  // Maven Central refuses several questions at once
  const mine = PACKAGES.filter(([, where]) => where.startsWith('Maven') === (group === 'Maven'));
  const ask = async ([id, where, version]) => {
    try {
      packages[id] = { version: await version(), where };
    } catch (e) {
      packages[id] = before.packages[id] ?? { version: null, where };
      console.log(`? ${where}, ${id}: ${e.cause?.code ?? e.message}. Kept: ${packages[id].version ?? 'not published'}`);
    }
  };
  if (group) for (const p of mine) await ask(p);
  else await Promise.all(mine.map(ask));
}));
const sorted = Object.fromEntries(PACKAGES.map(([id]) => [id, packages[id]]));
writeFileSync(file, `${JSON.stringify({ packages: sorted }, null, 1)}\n`);
for (const [id, p] of Object.entries(sorted)) console.log(`${p.version ? '✓' : '–'} ${id} ${p.version ?? 'not published'} (${p.where})`);
