import { promises as fs } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const SIZES = [
  ['small phone', 320, 640],
  ['compact phone', 360, 740],
  ['phone', 390, 844],
  ['landscape phone', 844, 390],
  ['tablet', 820, 1180],
  ['laptop', 1024, 768],
  ['desktop', 1440, 900],
] as const;

const ready = async (page: Page) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
};
const noOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const inside = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  const size = page.viewportSize()!;
  expect(box, selector).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(-0.5);
  expect(box!.y).toBeGreaterThanOrEqual(-0.5);
  expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 0.5);
  expect(box!.y + box!.height).toBeLessThanOrEqual(size.height + 0.5);
};

for (const [name, width, height] of SIZES) {
  test.describe(`${name} ${width}px`, () => {
    test.use({ viewport: { width, height } });

    test('page, toolbar and stage cards fit without horizontal scroll', async ({ page }) => {
      await ready(page);
      // The footer logos load lazily and once widened the whole page; check after scrolling there.
      await page.locator('.site-footer').scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          page
            .locator('.site-footer img')
            .evaluateAll((imgs) => imgs.every((img) => (img as HTMLImageElement).complete)),
        )
        .toBe(true);
      expect(await noOverflow(page)).toBe(true);
      await page.evaluate(() => window.scrollTo(0, 0));
      expect(await noOverflow(page)).toBe(true);
      const bar = page.getByRole('toolbar', { name: 'Escenarios e informe' });
      await expect(bar).toBeVisible();
      for (const label of [
        'Guardar localmente',
        'Exportar JSON',
        'Importar JSON',
        'Abrir biblioteca',
        'Datos del informe',
        'Generar informe PDF',
        'Borrar datos',
        'Cargar ejemplo',
      ]) {
        const box = await bar.getByRole('button', { name: label }).boundingBox();
        expect(box, label).not.toBeNull();
        expect(box!.x + box!.width, label).toBeLessThanOrEqual(width + 0.5);
        expect(box!.width, label).toBeGreaterThanOrEqual(40);
      }
      const cards = page.locator('ul[aria-label="Etapas de la red"] button');
      await expect(cards).toHaveCount(7);
      for (let i = 0; i < 7; i += 1) {
        const box = await cards.nth(i).boundingBox();
        expect(box!.x + box!.width).toBeLessThanOrEqual(width + 0.5);
        expect(box!.width).toBeGreaterThan(90);
      }
      await fs.mkdir('docs/screenshots', { recursive: true });
      await page.screenshot({
        path: `docs/screenshots/${name}.png`,
        fullPage: true,
        animations: 'disabled',
      });
    });

    for (const button of ['Manual', 'Ayuda', 'Acerca de']) {
      test(`${button} dialog fits the viewport and scrolls its content`, async ({ page }) => {
        await ready(page);
        if (width <= 900) await page.getByRole('button', { name: 'Menú' }).click();
        await page
          .getByRole('button', { name: new RegExp(`^${button}$|\\s${button}$`) })
          .first()
          .click();
        await expect(page.locator('dialog[open]')).toBeVisible();
        await inside(page, 'dialog[open] .modal-panel');
        expect(await noOverflow(page)).toBe(true);
        const body = page.locator('dialog[open] .modal-body');
        const [scrollHeight, clientHeight] = await body.evaluate((el) => [
          el.scrollHeight,
          el.clientHeight,
        ]);
        expect(clientHeight).toBeGreaterThan(120);
        expect(scrollHeight).toBeGreaterThanOrEqual(clientHeight);
      });
    }

    test('report data and preview dialogs fit; the sheet scrolls inside the dialog', async ({
      page,
    }) => {
      await ready(page);
      await page.getByRole('button', { name: 'Datos del informe' }).click();
      await inside(page, 'dialog[open] .modal-panel');
      await page.getByRole('button', { name: 'Cancelar' }).first().click();
      await page.getByRole('button', { name: 'Generar informe PDF' }).click();
      await inside(page, 'dialog[open] .modal-panel');
      expect(await noOverflow(page)).toBe(true);
      const viewport = page.locator('dialog[open] .report-viewport');
      const [scrollWidth, clientWidth] = await viewport.evaluate((el) => [
        el.scrollWidth,
        el.clientWidth,
      ]);
      expect(scrollWidth).toBeGreaterThanOrEqual(clientWidth);
      await expect(page.getByRole('button', { name: 'Descargar PDF' })).toBeVisible();
    });
  });
}

test.describe('network scene on a touch phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('fits the phone, scrolls the page under a finger and zooms with a pinch', async ({
    page,
    context,
  }) => {
    await ready(page);
    const svg = page.locator('figure[data-playback-state] svg').first();
    await svg.scrollIntoViewIfNeeded();
    const viewport = svg.locator('xpath=..');
    const clientWidth = await viewport.evaluate((el) => el.clientWidth);
    const before = (await svg.boundingBox())!;
    expect(before.width).toBeLessThanOrEqual(clientWidth + 1);

    const cdp = await context.newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: [number, number][]) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(([x, y], id) => ({ x, y, id })),
      });
    const cx = before.x + before.width / 2;
    const cy = before.y + before.height / 2;

    // One finger on the scene must scroll the page, not get trapped.
    const startY = await page.evaluate(() => window.scrollY);
    await touch('touchStart', [[cx, cy]]);
    for (let i = 1; i <= 10; i += 1) await touch('touchMove', [[cx, cy - i * 12]]);
    await touch('touchEnd', []);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(startY + 40);

    // A two-finger pinch enlarges the scene without widening the page.
    const box = (await svg.boundingBox())!;
    const mx = box.x + box.width / 2;
    const my = box.y + box.height / 2;
    await touch('touchStart', [
      [mx - 30, my],
      [mx + 30, my],
    ]);
    for (let i = 1; i <= 10; i += 1)
      await touch('touchMove', [
        [mx - 30 - i * 8, my],
        [mx + 30 + i * 8, my],
      ]);
    await touch('touchEnd', []);
    await expect
      .poll(async () => (await svg.boundingBox())!.width)
      .toBeGreaterThan(before.width * 1.5);
    expect(await noOverflow(page)).toBe(true);
  });

  test('keeps the pinched point in place and stops at the zoom limit', async ({
    page,
    context,
  }) => {
    await ready(page);
    const svg = page.locator('figure[data-playback-state] svg').first();
    await svg.scrollIntoViewIfNeeded();
    const viewport = svg.locator('xpath=..');
    const before = (await svg.boundingBox())!;
    const cdp = await context.newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: [number, number][]) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(([x, y], id) => ({ x, y, id })),
      });
    // Pinch around the point at 75% of the scene width.
    const mx = before.x + before.width * 0.75;
    const my = before.y + before.height / 2;
    const fraction = 0.75;
    await touch('touchStart', [
      [mx - 20, my],
      [mx + 20, my],
    ]);
    // Spread far enough to hit the 3x limit; the extra moves must be ignored without side effects.
    for (let i = 1; i <= 40; i += 1)
      await touch('touchMove', [
        [mx - 20 - i * 3, my],
        [mx + 20 + i * 3, my],
      ]);
    await touch('touchEnd', []);
    const clientWidth = await viewport.evaluate((el) => el.clientWidth);
    await expect
      .poll(async () => (await svg.boundingBox())!.width, { timeout: 5000 })
      .toBeGreaterThan(clientWidth * 2.9);
    const after = (await svg.boundingBox())!;
    expect(after.width).toBeLessThanOrEqual(clientWidth * 3 + 1);
    // The content under the fingers' midpoint stays under the fingers (within 4% of the scene).
    const kept = await viewport.evaluate(
      (el, offset) => (el.scrollLeft + offset) / el.scrollWidth,
      mx - (await viewport.boundingBox())!.x,
    );
    expect(Math.abs(kept - fraction)).toBeLessThan(0.04);
    // The zoom-in button is disabled at the limit.
    await expect(page.getByRole('button', { name: /^(Zoom in|Acercar)$/ })).toBeDisabled();
  });
});

for (const width of [320, 390, 820]) {
  test(`block diagram fits and shows the complete route at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await ready(page);
    const diagram = page.getByTestId('link-diagram').first();
    const route = diagram.getByRole('list', { name: 'Ruta de la OLT a la ONT' });
    await expect(route).toBeVisible();
    await expect(route.getByRole('listitem')).toHaveCount(8);
    await expect(route.getByRole('listitem').first()).toContainText('OLT');
    await expect(route.getByRole('listitem').last()).toContainText('ONU/ONT');
    const endpoints = diagram.getByLabel('Potencia en los extremos');
    await expect(endpoints.getByText('Rx −20,60 dBm', { exact: true })).toBeVisible();
    await expect(endpoints.getByText('Rx −22,10 dBm', { exact: true })).toBeVisible();
    await page.getByRole('checkbox', { name: 'Mostrar extensor de alcance (informativo)' }).check();
    await expect(route.getByRole('listitem')).toHaveCount(9);
    await expect(route.getByRole('listitem').nth(1)).toContainText('Extensor');
    expect(await route.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await noOverflow(page)).toBe(true);
  });
}
