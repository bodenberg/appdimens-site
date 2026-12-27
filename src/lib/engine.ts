/** The 12 built-in strategies, as in the AppDimens specification. Tested with the shared cases of the family. */
export interface Screen { w: number; h: number; density?: number }
export type Axis = 's' | 'w' | 'h';

export const STRATEGIES = ['scaled', 'auto', 'percent', 'power', 'fluid', 'interpolated', 'logarithmic', 'diagonal', 'perimeter', 'fit', 'fill', 'density'] as const;
export type Strategy = (typeof STRATEGIES)[number];

export const PREFIX: Record<Strategy, string> = {
  scaled: '', auto: 'a', percent: 'p', power: 'pw', fluid: 'f', interpolated: 'i', logarithmic: 'log', diagonal: 'dg', perimeter: 'pr', fit: 'ft', fill: 'fl', density: 'd',
};
/** These measure the whole window, so choosing a side changes nothing. */
export const WHOLE = new Set<Strategy>(['diagonal', 'perimeter', 'fit', 'fill', 'density']);

const K = 0.08 / 30;

export function factor(strategy: Strategy, screen: Screen, axis: Axis = 's', aspect = false): number {
  const short = Math.min(screen.w, screen.h);
  const long = Math.max(screen.w, screen.h);
  const d = axis === 's' ? short : axis === 'w' ? screen.w : screen.h;
  const shape = Math.log(long / short / 1.78);
  const linear = d / 300;
  if (strategy === 'scaled' || strategy === 'percent') return aspect ? 1 + (d - 300) * (1 / 300 + K * shape) : linear;
  const plain = {
    auto: () => (d <= 480 ? linear : 1.6 + 0.4 * Math.log(1 + (d - 480) / 300)),
    power: () => linear ** 0.75,
    fluid: () => Math.min(1.2, Math.max(0.8, 0.8 + (0.4 * (d - 320)) / 448)),
    interpolated: () => 1 + (linear - 1) * 0.5,
    logarithmic: () => 1 + 0.4 * Math.log(linear),
    diagonal: () => Math.hypot(short, long) / 611.6305,
    perimeter: () => (short + long) / 833,
    fit: () => Math.min(short / 300, long / 533),
    fill: () => Math.max(short / 300, long / 533),
    density: () => screen.density ?? 1,
  }[strategy]();
  return aspect ? plain * (1 + K * shape) : plain;
}

export const tokenName = (strategy: Strategy, axis: Axis, text: boolean, aspect: boolean) =>
  `${PREFIX[strategy]}${WHOLE.has(strategy) ? 's' : axis}${text ? 'sp' : 'dp'}${aspect ? 'a' : ''}`;

/** The screens used across the site, in logical units. */
export const SCREENS = [
  { id: 'watch', w: 198, h: 242, density: 2 },
  { id: 'phone', w: 411, h: 914, density: 2.625 },
  { id: 'fold', w: 673, h: 841, density: 2.4 },
  { id: 'tablet', w: 834, h: 1194, density: 2 },
  { id: 'laptop', w: 1440, h: 900, density: 2 },
  { id: 'tv', w: 1920, h: 1080, density: 1 },
] as const;
export type ScreenId = (typeof SCREENS)[number]['id'];

/** A screen between two of SCREENS: t = 1.5 is halfway from the phone to the foldable. */
export function screenAt(t: number): Required<Screen> {
  const i = Math.min(SCREENS.length - 2, Math.max(0, Math.floor(t)));
  const f = Math.min(1, Math.max(0, t - i));
  const mix = (a: number, b: number) => Math.exp(Math.log(a) * (1 - f) + Math.log(b) * f);
  const [a, b] = [SCREENS[i]!, SCREENS[i + 1]!];
  return { w: mix(a.w, b.w), h: mix(a.h, b.h), density: mix(a.density, b.density) };
}

const Q = SCREENS.map((s) => [Math.log(Math.min(s.w, s.h)), Math.log(Math.max(s.w, s.h)), Math.log(s.density)] as const);
/** The same path without corners, for drawing curves. It still passes through every screen. */
export function curveAt(t: number): Required<Screen> {
  const i = Math.min(Q.length - 2, Math.max(0, Math.floor(t)));
  const f = t - i;
  const slope = (n: number, k: 0 | 1 | 2) => (Q[Math.min(Q.length - 1, n + 1)]![k] - Q[Math.max(0, n - 1)]![k]) / (n === 0 || n === Q.length - 1 ? 1 : 2);
  const at = (k: 0 | 1 | 2) => Math.exp((2 * f ** 3 - 3 * f ** 2 + 1) * Q[i]![k] + (f ** 3 - 2 * f ** 2 + f) * slope(i, k) + (3 * f ** 2 - 2 * f ** 3) * Q[i + 1]![k] + (f ** 3 - f ** 2) * slope(i + 1, k));
  return { w: at(0), h: at(1), density: at(2) };
}

export const round = (n: number, digits = 1) => String(Math.round(n * 10 ** digits) / 10 ** digits);
/** A number to read, not to paste: with the decimal mark of the language. */
export const say = (n: number, lang: string, digits = 1) => (lang.startsWith('pt') ? round(n, digits).replace('.', ',') : round(n, digits));
