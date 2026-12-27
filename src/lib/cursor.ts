/** A cursor that measures: near something you can press, its corners jump to it and show its size.
 *  Only for a mouse, and never over text you can select or type. */
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const forced = matchMedia('(forced-colors: active)');

if (fine.matches && !calm.matches && !forced.matches) {
  const box = document.createElement('div');
  box.className = 'cursor';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<i></i><i></i><i></i><i></i><b></b><span></span>';
  document.body.append(box);
  const size = box.querySelector('span')!;
  const root = document.documentElement;
  const now = { x: 0, y: 0, w: 22, h: 22 };
  let mouse = { x: 0, y: 0 };
  let target: Element | null = null;
  let frame = 0;

  const TEXT = 'input:not([type=range]):not([type=checkbox]):not([type=radio]), textarea, select, pre, .prose';
  const PRESS = 'a, button, summary, label, [role=button], input';

  const step = () => {
    frame = 0;
    let to = { x: mouse.x - 11, y: mouse.y - 11, w: 22, h: 22 };
    if (target?.isConnected) {
      const r = target.getBoundingClientRect();
      to = { x: r.x - 5, y: r.y - 5, w: r.width + 10, h: r.height + 10 };
    }
    let far = 0;
    for (const k of ['x', 'y', 'w', 'h'] as const) {
      now[k] += (to[k] - now[k]) * (target ? 0.28 : 0.55);
      far = Math.max(far, Math.abs(to[k] - now[k]));
    }
    box.style.transform = `translate(${now.x}px, ${now.y}px)`;
    box.style.width = `${now.w}px`;
    box.style.height = `${now.h}px`;
    box.style.setProperty('--x', `${mouse.x - now.x}px`);
    box.style.setProperty('--y', `${mouse.y - now.y}px`);
    if (far > 0.2) frame = requestAnimationFrame(step);
  };
  const wake = () => { frame ||= requestAnimationFrame(step); };

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mouse = { x: e.clientX, y: e.clientY };
    const over = e.target instanceof Element ? e.target : null;
    const reading = !!over?.closest(TEXT) && !over.closest('a, button');
    root.classList.toggle('measuring', !reading);
    let next = reading ? null : over?.closest(PRESS) ?? null;
    // Something as large as a panel is not a button to frame
    if (next && next.getBoundingClientRect().height > 180) next = null;
    if (next !== target) {
      target = next;
      box.classList.toggle('on', !!target);
      if (target) {
        const r = target.getBoundingClientRect();
        size.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`;
      }
    }
    wake();
  }, { passive: true });
  addEventListener('scroll', () => { if (target) wake(); }, { passive: true });
  addEventListener('pointerdown', () => box.classList.add('down'));
  addEventListener('pointerup', () => box.classList.remove('down'));
  document.addEventListener('pointerleave', () => root.classList.remove('measuring'));
}
