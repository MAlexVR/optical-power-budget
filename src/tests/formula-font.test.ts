import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

it('ships the requested Sora variable font and its redistribution licence locally', () => {
  const bytes = readFileSync('public/fonts/sora-latin-wght-normal.woff2');
  expect(bytes.subarray(0, 4).toString()).toBe('wOF2');
  expect(bytes.length).toBeGreaterThan(10000);
  expect(readFileSync('public/fonts/OFL.txt', 'utf8')).toContain('SIL OPEN FONT LICENSE');
  expect(readFileSync('public/fonts/OFL.txt', 'utf8')).toContain('Sora Project Authors');
});
it('uses Sora for formulas without a build-time or runtime Google Fonts dependency', () => {
  const global = readFileSync('src/app/globals.css', 'utf8');
  const css = readFileSync('src/features/ftth-visualization/learning/learning.module.css', 'utf8');
  expect(global).toContain("font-family: 'Sora'");
  expect(global).toContain('/fonts/sora-latin-wght-normal.woff2');
  expect(css).toContain('var(--font-formula)');
  expect(css).not.toContain('Georgia');
});
