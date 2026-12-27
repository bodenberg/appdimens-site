/** Runs heavy drawing only while its element is on the screen and the page is in front. */
export function whileSeen(el: Element, start: () => void, stop: () => void) {
  let seen = false;
  const update = () => (seen && !document.hidden ? start() : stop());
  new IntersectionObserver(([e]) => { seen = e!.isIntersecting; update(); }, { rootMargin: '80px' }).observe(el);
  document.addEventListener('visibilitychange', update);
}
/** Calls `load` once, a little before the element appears. */
export function beforeSeen(el: Element, load: () => void) {
  const o = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { o.disconnect(); load(); } }, { rootMargin: '600px' });
  o.observe(el);
}
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Waits for the fonts a canvas draws with. One that does not arrive is replaced by the system's, not a reason to stop. */
export const fontsReady = (...fonts: string[]) => Promise.allSettled(fonts.map((font) => document.fonts.load(font, 'Aa1')));
