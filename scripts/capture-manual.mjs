// Captures the manual screenshots (Spanish UI) and writes docs/images/*.png, public/manual/*.webp
// and docs/images/sizes.json (git-ignored: copy the sizes into the images of ManualModal.tsx). Usage:
//   CHROME=<chromium> E2E_BASE_URL=http://127.0.0.1:3101 node scripts/capture-manual.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const base = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000';
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ['--no-sandbox', '--disable-gpu'],
});
const sizes = {};

async function save(name, buffer) {
  await fs.mkdir('docs/images', { recursive: true });
  await fs.mkdir('public/manual', { recursive: true });
  const png = path.join('docs/images', `${name}.png`);
  await fs.writeFile(png, buffer);
  // PNG header: width and height are big-endian 32-bit integers at bytes 16 and 20.
  sizes[name] = { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  // Pillow converts the PNG to WebP (the project has no image library dependency).
  execFileSync('python3', [
    '-I',
    '-c',
    'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],"WEBP",quality=82)',
    png,
    path.join('public/manual', `${name}.webp`),
  ]);
}

const context = await browser.newContext({
  viewport: { width: 1100, height: 760 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();
await page.goto(base);
await page.locator('#scenario-toolbar').waitFor({ timeout: 60_000 });
await page.waitForTimeout(1500);
const shot = (name, target) => target.screenshot().then((buffer) => save(name, buffer));
const toolbar = page.locator('#scenario-toolbar');

await save('01-vista-general', await page.screenshot());
// Sticky bars would be painted over the middle of tall element screenshots.
await page.addStyleTag({ content: '.app-bars, .site-header { position: static !important; }' });
await shot('03-explorador-de-red', page.locator('.scene-card').first());
await shot('04-resultados', page.locator('#budget-results'));
await shot('04b-enlace-bidireccional', page.locator('[data-testid="bidirectional-link"]'));
await shot('04c-diagrama-de-bloques', page.locator('#link-diagram'));
await shot('05-parametros', page.locator('#parameters'));
await shot('06-barra-de-herramientas', toolbar);

await toolbar.getByRole('button', { name: 'Datos del informe' }).click();
const dialog = page.locator('dialog[open]');
await dialog.waitFor();
await page.waitForTimeout(300);
await save('08-datos-del-informe', await dialog.screenshot());
await dialog.getByLabel('Instructor(a) a cargo').fill('Ana Pérez');
await dialog.getByRole('checkbox').check();
await dialog
  .getByLabel('Programa de formación', { exact: true })
  .fill('Tecnología en gestión de redes');
await dialog.getByLabel('N.º de ficha', { exact: true }).fill('2758841');
await dialog.getByRole('button', { name: 'Añadir aprendiz' }).click();
await dialog.getByLabel('Aprendiz 1', { exact: true }).fill('Alejandro Ríos');
await save('08b-datos-por-aprendiz', await dialog.screenshot());
await dialog.getByRole('button', { name: 'Guardar datos' }).click();
await page.waitForTimeout(300);

await toolbar.getByRole('button', { name: 'Generar informe PDF' }).click();
const preview = page.locator('dialog[open]');
await preview.waitFor();
await page.waitForTimeout(800);
await save('09-vista-previa-del-informe', await preview.screenshot());
// The sheet is taller than the viewport: capture the visible top of the report viewport.
await page.setViewportSize({ width: 1100, height: 1300 });
await page.waitForTimeout(600);
await save('10-informe-pdf', await preview.locator('.report-viewport').screenshot());
await page.setViewportSize({ width: 1100, height: 760 });
await page.keyboard.press('Escape');
await page.waitForTimeout(300);

for (const [name, button] of [
  ['13-manual-en-la-app', 'Manual'],
  ['14-ayuda', 'Ayuda'],
  ['15-acerca-de', 'Acerca de'],
]) {
  await page.getByRole('button', { name: button, exact: true }).first().click();
  await page.waitForTimeout(600);
  await save(name, await page.screenshot());
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
}

await page.getByRole('button', { name: 'Notas de aprendizaje' }).first().click();
await page.waitForTimeout(500);
await save('11-notas-de-aprendizaje', await page.screenshot());
await page.getByRole('button', { name: 'Fuentes y metodología' }).first().click();
await page.waitForTimeout(500);
await save('12-fuentes-y-metodologia', await page.screenshot());

await page.getByRole('button', { name: 'Área de diseño' }).first().click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: 'Guardar localmente' }).click();
await page
  .getByRole('spinbutton', { name: /· longitud$/ })
  .first()
  .fill('18');
await page.getByRole('button', { name: 'Comparar', exact: true }).first().click();
await page.waitForTimeout(400);
await shot('07-guardar-y-comparar', page.locator('#scenario-library'));
await context.close();

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
});
const m = await mobile.newPage();
await m.goto(base);
await m.locator('#scenario-toolbar').waitFor({ timeout: 60_000 });
await m.waitForTimeout(1500);
await m.locator('figure[data-playback-state]').scrollIntoViewIfNeeded();
await m.evaluate(() => window.scrollBy(0, -90));
await m.waitForTimeout(500);
await save('16-movil', await m.screenshot());
await mobile.close();
await browser.close();
await fs.writeFile('docs/images/sizes.json', `${JSON.stringify(sizes, null, 2)}\n`);
console.log('done', Object.keys(sizes).length);
