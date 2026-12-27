import calls from '../data/calls.json';

type Entry = { pattern: string; except: Record<string, string>; missing: string };
const table = calls as unknown as Record<string, Entry>;
const missing = new Map(Object.entries(table).map(([id, e]) => [id, new Set(e.missing.split(' '))]));

/** A size as a library writes it, or null when that library has no such name. */
export function call(platform: string, name: string, n: number): string | null {
  const e = table[platform];
  if (!e || missing.get(platform)!.has(name)) return null;
  const pattern = (e.except[name] ?? e.pattern).replaceAll('{u}', name);
  // Rust wants 16.0, and takes 16.5 as it is
  return (Number.isInteger(n) ? pattern : pattern.replaceAll('{n}.0', '{n}')).replaceAll('{n}', String(n));
}
