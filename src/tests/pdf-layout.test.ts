// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { buildPdfBlocks, CONTENT_H, INSTITUTION, SEDE } from '@/features/report/pdf';

/** jsdom has no layout: give each element a fixed vertical band. */
function box(tag: string, top: number, height: number, children: HTMLElement[] = []) {
  const element = document.createElement(tag);
  Object.defineProperty(element, 'getBoundingClientRect', {
    value: () => ({ top, bottom: top + height, height, left: 0, right: 0, width: 100 }),
  });
  children.forEach((child) => element.appendChild(child));
  return element;
}

it('uses the institutional header and footer text of the Vester template', () => {
  expect(INSTITUTION).toBe(
    'SENA - Centro de Electricidad, Electrónica y Telecomunicaciones (CEET)',
  );
  expect(SEDE).toBe('Bogotá D.C.');
  expect(CONTENT_H).toBeCloseTo(279.4 - 22 - 38, 5);
});

it('keeps a heading together with the table that follows it', () => {
  const rows = [box('tr', 140, 20), box('tr', 160, 20)];
  const section = box('div', 0, 400, [
    box('h2', 100, 30),
    box('table', 130, 60, rows),
    box('p', 200, 20),
  ]);
  const blocks = buildPdfBlocks(section, 1000);
  expect(blocks[0]).toMatchObject({ top: 100, bottom: 190 });
  expect(blocks[0]!.cutPoints).toEqual([160, 180]);
  expect(blocks[1]).toMatchObject({ top: 200, bottom: 220 });
});

it('merges blocks that share a vertical band so a row is never captured twice', () => {
  const section = box('div', 0, 200, [box('p', 10, 50), box('p', 30, 50)]);
  const blocks = buildPdfBlocks(section, 1000);
  expect(blocks).toHaveLength(1);
  expect(blocks[0]).toMatchObject({ top: 10, bottom: 80 });
});

it('descends into oversized cards but never splits tables or flagged blocks', () => {
  const card = box('div', 0, 600, [box('p', 0, 200), box('p', 220, 200)]);
  const kept = box('div', 700, 600, [box('p', 700, 300)]);
  kept.setAttribute('data-pdf-keep', 'true');
  const section = box('div', 0, 1400, [card, kept]);
  const blocks = buildPdfBlocks(section, 300);
  expect(blocks.map((block) => [block.top, block.bottom])).toEqual([
    [0, 200],
    [220, 420],
    [700, 1300],
  ]);
});
