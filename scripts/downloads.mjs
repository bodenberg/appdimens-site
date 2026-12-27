// Builds the files the site offers that no store or registry has yet, from the commits in src/data/pins.json:
// the design plugins, the MCP server for desktop apps and the WordPress plugin.   npm run downloads
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, run, source } from './sources.mjs';

const out = join(root, 'public/downloads');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const npm = (dir, ...args) => run('npm', args, dir);
const files = [];
const take = (kind, dir, pattern) => {
  const names = readdirSync(dir).filter((f) => pattern.test(f)).sort();
  if (!names.length) throw new Error(`Nothing was built in ${dir}`);
  for (const name of names) {
    copyFileSync(join(dir, name), join(out, name));
    const bytes = readFileSync(join(dir, name));
    files.push({ kind, name, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
};

const plugin = source('appdimens-plugin', { pinned: true }).dir;
npm(plugin, 'ci', '--silent', '--ignore-scripts', '--no-audit', '--no-fund');
npm(plugin, 'run', 'package', '--silent');
take('design', join(plugin, 'release'), /\.zip$/);

const mcp = source('appdimens-mcp', { pinned: true }).dir;
npm(mcp, 'ci', '--silent', '--ignore-scripts', '--no-audit', '--no-fund');
rmSync(join(mcp, 'build'), { recursive: true, force: true });
npm(mcp, 'run', 'bundle', '--silent');
take('mcp', join(mcp, 'build'), /\.mcpb$/);

const php = source('appdimens-php', { pinned: true }).dir;
run('php', ['tools/build-wordpress.php'], php);
take('wordpress', join(php, 'dist'), /^appdimens-wordpress\.zip$/);

writeFileSync(join(out, 'SHA256SUMS'), files.map((f) => `${f.sha256}  ${f.name}\n`).join(''));
writeFileSync(join(root, 'src/data/downloads.json'), `${JSON.stringify(files.map(({ sha256, ...f }) => f), null, 1)}\n`);
for (const f of files) console.log(`${f.name} ${Math.ceil(f.bytes / 1024)} KB`);
