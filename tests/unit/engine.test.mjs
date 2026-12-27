import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { factor, SCREENS, screenAt, tokenName } from '../../src/lib/engine.ts';

const vectors = JSON.parse(readFileSync(new URL('./factors.json', import.meta.url), 'utf8'));

test('the calculator gives the numbers of the AppDimens family', () => {
  let checked = 0;
  for (const c of vectors.cases) for (const strategy of vectors.strategies) vectors.variants.forEach((variant, v) => {
    if (variant.inverter !== 'DEFAULT' || c.multiWindow) return; // the page offers neither
    for (const aspect of [0, 1]) {
      const expected = c.factors[strategy][v * 4 + aspect];
      const got = factor(strategy, { w: c.w, h: c.h, density: c.density }, variant.axis, aspect === 1);
      assert.ok(Math.abs(got - expected) <= Math.max(1, Math.abs(expected)) * 2e-5, `${strategy} ${variant.axis} ${aspect} on ${c.w}×${c.h}: ${got}, expected ${expected}`);
      checked++;
    }
  });
  assert.ok(checked > 1000, `only ${checked} cases`);
});

test('names', () => {
  assert.equal(tokenName('auto', 's', false, false), 'asdp');
  assert.equal(tokenName('logarithmic', 'w', true, true), 'logwspa');
  assert.equal(tokenName('fit', 'w', false, false), 'ftsdp');
});

test('a stop of the ruler is exactly its screen', () => {
  SCREENS.forEach((s, i) => {
    const at = screenAt(i);
    assert.ok(Math.abs(at.w - s.w) < 1e-9 && Math.abs(at.h - s.h) < 1e-9);
  });
});
