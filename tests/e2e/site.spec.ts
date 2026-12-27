import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const HOMES = [['English', ''], ['Portuguese', 'pt/']] as const;

/** Fails the test on any error of the page. */
function watch(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  return errors;
}
async function walk(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 700) { await page.evaluate((to) => scrollTo({ top: to, behavior: 'instant' }), y); await page.waitForTimeout(40); }
  // Both 3D scenes run. Each starts when it comes near the screen, and a slow machine can miss that in a fast scroll
  for (const scene of ['.stage', '.ribbons']) {
    await page.locator(scene).scrollIntoViewIfNeeded();
    await expect(page.locator(`${scene}.live`)).toBeVisible({ timeout: 15_000 });
  }
}

for (const [language, path] of HOMES) {
  test(`${language}: nothing breaks and nothing overflows, from watch to TV`, async ({ page }) => {
    const errors = watch(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await walk(page);
    for (const [width, height] of [[320, 568], [390, 844], [844, 390], [720, 900], [1024, 768], [1440, 900], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height });
      const wide = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width && r.right > document.documentElement.clientWidth + 1 && !e.closest('.scroll, pre, .stage, .ribbons, .cursor, .giant, .skip, .hidden, svg');
      }).slice(0, 5).map((e) => `${e.tagName}.${e.className} ${e.textContent!.slice(0, 40)}`));
      expect(wide, `at ${width}×${height}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    }
    expect(errors).toEqual([]);
  });

  test(`${language}: accessible`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(size);
      await page.goto(path);
      await walk(page);
      await page.locator('#library-flutter summary').click();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 4).join(' | ')}`)).toEqual([]);
    }
  });
}

test('the first screen follows the ruler', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('pt/');
  const range = page.locator('#screen');
  await page.locator('[data-stop="5"]').click();
  await expect(range).toHaveAttribute('aria-valuetext', 'TV, 1920 por 1080. 16.asdp dá 32,6.');
  await page.locator('[data-mode=fixed]').click();
  await expect(range).toHaveAttribute('aria-valuetext', /continua 16/);
  await range.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('[data-stop="0"]')).toHaveAttribute('aria-current', 'true');
});

test('the tour plays, can be paused, and does not start with reduced motion', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('.stage.live')).toBeVisible({ timeout: 15_000 });
  const tour = page.locator('[data-tour]');
  await expect(tour).toHaveText('Pause', { timeout: 20_000 }); // software 3D on a CI machine is slow to begin
  await tour.click();
  const stopped = await page.locator('#screen').inputValue();
  await page.waitForTimeout(400);
  expect(await page.locator('#screen').inputValue()).toBe(stopped);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('.stage.live')).toBeVisible();
  await expect(tour).toBeHidden();
});

test('the calculator writes the code of each library', async ({ page }) => {
  await page.goto('');
  await page.locator('#calc-n').fill('24');
  await page.locator('#calc-s').selectOption('scaled');
  await page.locator('#calc-x').selectOption('w');
  await page.locator('#calc-k').selectOption('sp');
  await expect(page.locator('[data-word]')).toHaveText('24wsp');
  await expect(page.locator('[data-platform=apple]')).toHaveText('24.wsp');
  await expect(page.locator('[data-platform=android-xml]')).toHaveText('@dimen/_24wsp');
  await expect(page.locator('[data-platform=rust]')).toHaveText('d.wsp(24.0)');
  await expect(page.locator('.bars output').last()).toHaveText('153.6');
  await page.locator('#calc-s').selectOption('fit');
  await expect(page.locator('#calc-x')).toBeDisabled();
});

test('strategies, comparison and agent tabs work with the keyboard', async ({ page }) => {
  await page.goto('');
  await page.locator('[name=strategy][value=auto]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-about=percent]')).toBeVisible();
  await page.locator('#rule-auto').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.says [data-rule=scaled]')).toBeVisible();
  await page.locator('#tab-any').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#agent-claude')).toContainText('/plugin marketplace add');
  await expect(page.locator('#agent-any')).toBeHidden();
});

test('finds a library, opens it and copies its command', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('pt/');
  await page.locator('#find-library').fill('symfony');
  await expect(page.locator('.rows details:visible')).toHaveCount(1);
  await page.locator('#library-php summary').click();
  await page.locator('#library-php [data-copy]').first().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('composer');
  await page.locator('#find-library').fill('zzz');
  await expect(page.locator('.none')).toBeVisible();
  await page.locator('#find-library').fill('');
  await page.locator('[data-group=games]').click();
  expect(await page.locator('.rows details:visible').count()).toBeGreaterThan(1);
  await page.goto('pt/#library-flutter');
  await expect(page.locator('#library-flutter')).toHaveAttribute('open', '');
});

test('the cursor frames what can be pressed and leaves text alone', async ({ page }) => {
  await page.goto('');
  await page.locator('.go .button').first().hover();
  await expect(page.locator('html')).toHaveClass(/measuring/);
  await expect(page.locator('.cursor')).toHaveClass(/on/);
  await expect(page.locator('.cursor span')).toHaveText(/^\d+ × \d+$/);
  await page.locator('#find-library').hover();
  await expect(page.locator('html')).not.toHaveClass(/measuring/);
});

test('a font that does not arrive does not stop the 3D scenes', async ({ page }) => {
  await page.route('**/*.woff2', (route) => route.abort());
  await page.goto('');
  await expect(page.locator('.stage.live')).toBeVisible();
  await page.locator('.ribbons').scrollIntoViewIfNeeded();
  await expect(page.locator('.ribbons.live')).toBeVisible();
});

test('without JavaScript or WebGL the content is still there', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://localhost:4323/appdimens-site/');
  await expect(page.locator('.stage svg')).toBeVisible();
  await expect(page.locator('.ribbons svg')).toBeVisible();
  await expect(page.locator('#library-web summary')).toBeVisible();
  await context.close();
  const plain = await browser.newPage();
  const errors: string[] = [];
  plain.on('pageerror', (e) => errors.push(e.message));
  await plain.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith('webgl') ? null : (get as Function).call(this, kind, ...rest); } as typeof get; });
  await plain.goto('http://localhost:4323/appdimens-site/');
  await plain.locator('[data-stop="4"]').click();
  await expect(plain.locator('.stage svg')).toBeVisible();
  expect(errors).toEqual([]);
  await plain.close();
});

for (const id of ['guide', 'examples', 'platforms', 'orientation', 'custom', 'migration', 'theory', 'specification']) {
  test(`guide ${id}: accessible and in width`, async ({ page }) => {
    const errors = watch(page);
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(size);
      await page.goto(`docs/${id}/`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `at ${size.width}`).toBe(0);
    }
    // Formulas are left out (KaTeX writes them as MathML too), so a table header that is only a formula looks empty here
    const { violations } = await new AxeBuilder({ page }).exclude('.katex').disableRules('empty-table-header').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
    // Pictures come from GitHub, which may be out of reach where the tests run
    expect(errors.filter((e) => !e.includes('raw.githubusercontent.com') && !e.includes('ERR_'))).toEqual([]);
  });
}

test('the theory guide shows its formulas', async ({ page }) => {
  await page.goto('docs/theory/');
  expect(await page.locator('.katex-display').count()).toBeGreaterThan(15);
  await expect(page.locator('.katex-error')).toHaveCount(0);
});
