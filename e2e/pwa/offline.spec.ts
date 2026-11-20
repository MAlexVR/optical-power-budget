import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const ready = async (page: Page) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
};

test('production shell controls the page and recalculates after an offline reload', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('total-loss')).toContainText('22,10');
  await ready(page);
  const manifest = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifest).toBeTruthy();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('total-loss')).toContainText('22,10');
  await page.getByRole('spinbutton', { name: 'Cable feeder · longitud', exact: true }).fill('13');
  await expect(page.getByTestId('total-loss')).toContainText('23,85');
  await context.setOffline(false);
});

test('manifest satisfies the installability criteria reported by Chromium', async ({
  page,
  context,
}) => {
  await ready(page);
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await page.request.get(href!)).json();
  expect(manifest).toMatchObject({
    name: 'Optical Power Budget',
    display: 'standalone',
    start_url: '/',
  });
  expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  );
  const client = await context.newCDPSession(page);
  const { installabilityErrors } = (await client.send('Page.getInstallabilityErrors')) as {
    installabilityErrors: Array<{ errorId: string }>;
  };
  expect(installabilityErrors.map((error) => error.errorId)).toEqual([]);
});

test('manual screenshots, the user manual PDF and the generated report work offline', async ({
  page,
  context,
}) => {
  await ready(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  await page.getByRole('button', { name: 'Manual', exact: true }).click();
  const images = page.locator('dialog[open] .manual-step img');
  const count = await images.count();
  expect(count).toBeGreaterThanOrEqual(13);
  for (let i = 0; i < count; i += 1) {
    await images.nth(i).scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        images.nth(i).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
      )
      .toBe(true);
  }
  const [manualDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Descargar manual en PDF' }).click(),
  ]);
  expect(manualDownload.suggestedFilename()).toBe('manual-optical-power-budget-usuario.pdf');
  const downloadedManual = await readFile(await manualDownload.path());
  const bundledManual = await readFile('public/manual/manual-optical-power-budget-usuario.pdf');
  expect(downloadedManual.equals(bundledManual)).toBe(true);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Generar informe PDF' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Descargar PDF' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^Informe_Presupuesto_Optico_.*\.pdf$/);
  await context.setOffline(false);
});
