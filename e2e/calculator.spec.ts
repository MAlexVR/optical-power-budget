import { expect, test } from '@playwright/test';
import fs from 'node:fs/promises';

test('manifest endpoint is available with static export enabled', async ({ request }) => {
  const response = await request.get('/manifest.webmanifest');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/manifest+json');
  const manifest = await response.json();
  expect(manifest.name).toBe('Optical Power Budget');
  expect(manifest.start_url).toBe('/');
});

test('browser metadata advertises a working favicon', async ({ page, request }) => {
  await page.goto('/');
  const ico = page.locator('head link[rel="icon"][type="image/x-icon"]');
  await expect(ico).toHaveAttribute('href', /^\/favicon\.ico\?[^&]+$/);
  const png = page.locator('head link[rel="icon"][type="image/png"]');
  await expect(png).toHaveAttribute('href', /^\/icon\.png\?[^&]+$/);
  await expect(png).toHaveAttribute('sizes', '32x32');
  const preferredIcon = await request.get((await png.getAttribute('href'))!);
  expect(preferredIcon.status()).toBe(200);
  expect(preferredIcon.headers()['content-type']).toContain('image/png');
  expect((await preferredIcon.body()).subarray(0, 8)).toEqual(
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  );
  const icon = await request.get((await ico.getAttribute('href'))!);
  expect(icon.status()).toBe(200);
  expect(icon.headers()['content-type']).toMatch(/^image\/(?:x-icon|vnd\.microsoft\.icon)/);
  const bytes = await icon.body();
  expect(bytes.subarray(0, 4)).toEqual(Buffer.from([0, 0, 1, 0]));
});

test('classroom fixture, live edits and invalid input in Spanish', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  await expect(page.getByTestId('total-loss')).toContainText('22,10');
  await page.getByRole('spinbutton', { name: 'Cable feeder · longitud', exact: true }).fill('13');
  await expect(page.getByTestId('total-loss')).toContainText('23,85');
  await page.getByRole('spinbutton', { name: 'Cable feeder · longitud', exact: true }).fill('-1');
  await expect(page.locator('[role="alert"].invalid')).toContainText('Faltan datos para calcular');
  await expect(page.getByTestId('total-loss')).toHaveCount(0);
  await page.getByRole('button', { name: 'Cargar ejemplo', exact: true }).first().click();
  await expect(page.getByRole('combobox', { name: 'Idioma' })).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.getByTestId('total-loss')).toContainText('22,10');
});
test('scenario save/load, comparison, safe import and two stages', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  await page.getByRole('button', { name: 'Guardar localmente' }).click();
  await page.getByRole('spinbutton', { name: 'Cable feeder · longitud', exact: true }).fill('18');
  await page.getByRole('button', { name: 'Comparar', exact: true }).click();
  await expect(page.getByText('Actual menos guardado · pérdida Δ')).toContainText('3,50');
  await page.getByRole('button', { name: 'Cargar', exact: true }).click();
  await expect(page.getByTestId('total-loss')).toContainText('22,10');
  await page.getByRole('button', { name: 'Añadir splitter NAP opcional' }).click();
  await expect(page.getByTestId('total-loss')).toContainText('25,90');
  const before = await page.getByTestId('total-loss').textContent();
  await page.getByLabel('Importar archivo de escenario', { exact: true }).setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":999}'),
  });
  await expect(page.getByRole('status')).toContainText('No se pudo completar la operación');
  expect(await page.getByTestId('total-loss').textContent()).toBe(before);
});
for (const [name, width, height] of [
  ['desktop', 1440, 1050],
  ['tablet', 820, 1180],
  ['mobile', 390, 844],
] as const) {
  test(`layout capture ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', {
      timeout: 20_000,
    });
    await expect(page.getByTestId('total-loss')).toContainText('22,10');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await fs.mkdir('docs/screenshots', { recursive: true });
    await page.screenshot({
      path: `docs/screenshots/${name}.png`,
      fullPage: true,
      animations: 'disabled',
    });
  });
}
test('network selection is keyboard reachable', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  const feeder = page.locator('svg [data-stage="feeder"]');
  await feeder.focus();
  await page.keyboard.press('Enter');
  await expect(feeder).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.component-details h3')).toHaveText('Cable feeder');
  await page.keyboard.press('Space');
  await expect(feeder).toHaveAttribute('aria-pressed', 'true');
  await expect(feeder).toBeFocused();
});

test('clear current inputs keeps saved designs and loading the example restores the budget', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  await page.getByRole('button', { name: 'Guardar localmente', exact: true }).click();
  const stored = await page.evaluate(() => localStorage.getItem('optical-budget.scenarios.v1'));
  await page.getByRole('button', { name: 'Borrar datos', exact: true }).click();
  await expect(page.getByTestId('total-loss')).toHaveCount(0);
  await expect(
    page.getByRole('spinbutton', { name: 'Cable feeder · longitud', exact: true }),
  ).toHaveValue('');
  expect(await page.evaluate(() => localStorage.getItem('optical-budget.scenarios.v1'))).toBe(
    stored,
  );
  await page.getByRole('button', { name: 'Cargar ejemplo', exact: true }).first().click();
  await expect(page.getByTestId('total-loss')).toContainText('22,10');
});

test('route stop is distinct from pause and restart', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  const scene = page.locator('figure[data-playback-state]');
  await page.getByRole('button', { name: 'Reproducir ruta', exact: true }).click();
  await expect(scene).toHaveAttribute('data-playback-state', 'playing');
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  await expect(scene).toHaveAttribute('data-playback-state', 'paused');
  await page.getByRole('button', { name: 'Detener', exact: true }).click();
  await expect(scene).toHaveAttribute('data-playback-state', 'stopped');
  await page.getByRole('button', { name: 'Reiniciar', exact: true }).click();
  await expect(scene).toHaveAttribute('data-playback-state', 'playing');
});

test('hover previews a section and clicking keeps it selected with live formulas below', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  const card = page.getByRole('region', { name: 'Ilustración de la sección' });
  const feeder = page.locator('svg g[data-stage="feeder"] [data-pole-part="tapered-shaft"]');
  await feeder.hover();
  await expect(card).toHaveAttribute('data-stage', 'feeder');
  await feeder.click();
  await page.getByRole('heading', { name: 'Presupuesto óptico GPON' }).hover();
  await expect(card).toHaveAttribute('data-stage', 'feeder');
  const formulas = page.getByRole('region', { name: 'Cómo se calcula este presupuesto' });
  await expect(formulas).toContainText('7 secciones de red · 4 mecanismos de pérdida');
  await expect(formulas).toContainText('3,50 + 1,00 + 0,60 + 17,00 = 22,10 dB');
});

test('toolbar tooltips and the PDF report download with the course team', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  await page.getByRole('button', { name: 'Generar informe PDF' }).hover();
  await expect(page.getByRole('button', { name: 'Generar informe PDF' })).toHaveAttribute(
    'data-tip',
    /Vista previa y descarga/,
  );
  await page.getByRole('button', { name: 'Datos del informe' }).click();
  await page.getByLabel('Instructor(a) a cargo').fill('Instructor de prueba');
  await page.getByLabel('Programa de formación').first().fill('Programa de prueba');
  await page.getByLabel('N.º de ficha').fill('123456');
  await page.getByRole('button', { name: 'Añadir aprendiz' }).click();
  await page.getByLabel('Aprendiz 1', { exact: true }).fill('Aprendiz Uno');
  await page.getByRole('button', { name: 'Guardar datos' }).click();
  await page.getByRole('button', { name: 'Generar informe PDF' }).click();
  await expect(page.getByTestId('report-sheet')).toContainText('Instructor de prueba');
  await expect(page.getByTestId('report-sheet')).toContainText('22,10 dB');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Descargar PDF' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^Informe_Presupuesto_Optico_.*\.pdf$/);
});

test('the manual opens from the tab bar with screenshots and the slogan is gone', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  await expect(page.locator('.top-nav')).not.toContainText('UNA RUTA');
  await page.getByRole('button', { name: 'Manual de uso' }).click();
  const manual = page.locator('dialog[open]');
  await expect(manual.getByRole('heading', { name: 'Manual de uso' })).toBeVisible();
  await manual.locator('#manual-barra-de-herramientas img').scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      manual
        .locator('#manual-barra-de-herramientas img')
        .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
    )
    .toBe(true);
  await expect(manual.locator('.manual-step')).toHaveCount(11);
  await expect(manual.locator('#manual-inicio-rapido .guide-steps li')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Inicio rápido' })).toHaveCount(0);
});

test('bidirectional link: both directions, modes, class D and the block diagram', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  const card = page.getByTestId('bidirectional-link');
  await expect(card).toContainText('1490 nm');
  await expect(card).toContainText('1310 nm');
  await expect(card).toContainText('-20,60');
  await expect(card).toContainText('-22,10');
  await expect(page.getByTestId('link-diagram').first()).toBeVisible();

  await card.getByRole('radio', { name: /Medido/ }).check();
  await expect(card.getByText('Lecturas del enlace existente (dBm)').first()).toBeVisible();
  await card.getByRole('radio', { name: /Nominal/ }).check();
  await expect(card.getByText('Potencia típica de transmisión (dBm)').first()).toBeVisible();

  await page.getByRole('combobox', { name: 'Perfil óptico' }).selectOption('D');
  await expect(page.getByTestId('total-loss')).toContainText('22,10');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('scene animation shows downstream and upstream pulses with a legend', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  await page.getByRole('button', { name: 'Reproducir ruta', exact: true }).click();
  await expect(page.locator('[data-signal-pulse]')).toHaveCount(1);
  await expect(page.locator('[data-signal-upstream]')).toHaveCount(1);
  await expect(page.locator('figure[data-playback-state]')).toContainText('1490 nm descendente');
  await expect(page.locator('figure[data-playback-state]')).toContainText('1310 nm ascendente');
});

test('workspace links expose inputs and live results on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const shortcuts = page.getByRole('navigation', { name: 'Secciones del cálculo' });
  await shortcuts.getByRole('link', { name: 'Editar parámetros' }).click();
  await expect(page.locator('#parameters')).toBeFocused();
  await page.getByRole('spinbutton', { name: 'Cable feeder · longitud', exact: true }).fill('13');
  await shortcuts.getByRole('link', { name: 'Ver resultados' }).click();
  await expect(page.locator('#budget-results')).toBeFocused();
  await expect(page.getByTestId('total-loss')).toContainText('23,85');
  await expect(page.getByText('Intervalo del perfil: 13–28 dB')).toBeVisible();
});
