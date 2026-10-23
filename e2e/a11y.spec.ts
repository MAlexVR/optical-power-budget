import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Institutional header and footer keep the SENA brand colours (#39a900 on white text), which is an
 * accepted, documented contrast exception (docs/accessibility.md). Everything else must pass WCAG 2.2 AA.
 */
const scan = async (page: Page, include?: string) => {
  const builder = new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .exclude('.site-header')
    .exclude('.site-footer')
    .exclude('nextjs-portal');
  if (include) builder.include(include);
  const { violations } = await builder.analyze();
  return violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
  }));
};

const ready = async (page: Page) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 });
  await page.waitForLoadState('networkidle');
};

test('design workspace has no AA violations', async ({ page }) => {
  await ready(page);
  expect(await scan(page)).toEqual([]);
});

test('learning and sources tabs have no AA violations', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: 'Notas de aprendizaje' }).click();
  expect(await scan(page)).toEqual([]);
  await page.getByRole('button', { name: 'Fuentes y metodología' }).click();
  expect(await scan(page)).toEqual([]);
});

for (const [button, selector] of [
  ['Manual', 'dialog[open]'],
  ['Ayuda', 'dialog[open]'],
  ['Acerca de', 'dialog[open]'],
] as const) {
  test(`${button} dialog has no AA violations`, async ({ page }) => {
    await ready(page);
    await page.getByRole('button', { name: button, exact: true }).click();
    await expect(page.locator(selector)).toBeVisible();
    expect(await scan(page, selector)).toEqual([]);
  });
}

test('report data and preview dialogs have no AA violations', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: 'Datos del informe' }).click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  expect(await scan(page, 'dialog[open]')).toEqual([]);
  await page.getByRole('button', { name: 'Cancelar' }).first().click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Generar informe PDF' }).click();
  await expect(page.locator('dialog[open] .report-viewport')).toBeVisible();
  expect(await scan(page, 'dialog[open]')).toEqual([]);
});

test('dialogs close with Escape and return focus to the trigger', async ({ page }) => {
  await ready(page);
  const trigger = page.getByRole('button', { name: 'Ayuda', exact: true });
  await trigger.click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
