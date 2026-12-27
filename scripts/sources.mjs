// The repositories the site takes its facts from, checked out in .sources/.
// SITE_SOURCES=<folder> uses clones that already exist there, at whatever commit they are.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const pinsFile = join(root, 'src/data/pins.json');
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

/** Path and commit of a repository. `pinned` takes the commit in pins.json, otherwise the newest one of main. */
export function source(repo, { pinned = false } = {}) {
  const local = process.env.SITE_SOURCES && join(process.env.SITE_SOURCES, repo);
  if (local && existsSync(local)) return { dir: local, sha: git(local, 'rev-parse', 'HEAD') };
  const want = pinned ? JSON.parse(readFileSync(pinsFile, 'utf8'))[repo] : 'main';
  if (!want) throw new Error(`${repo} is not in src/data/pins.json`);
  const dir = join(root, '.sources', repo);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q');
  git(dir, 'remote', 'add', 'origin', `https://github.com/bodenberg/${repo}.git`);
  git(dir, 'fetch', '-q', '--depth', '1', 'origin', want);
  git(dir, 'checkout', '-q', 'FETCH_HEAD');
  return { dir, sha: git(dir, 'rev-parse', 'HEAD') };
}

export const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: ['ignore', 'ignore', 'inherit'] });
