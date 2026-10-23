import type { jsPDF } from 'jspdf';
import { APP_CONFIG } from '@/lib/config';

/**
 * PDF export following the institutional report template used by the Vester analyser: Letter
 * pages, logo + date header over a blue rule, footer with institution and a green bar, and
 * sections captured as images that flow onto pages without cutting headings, tables or lists.
 */
export const INSTITUTION = APP_CONFIG.institution;
export const SEDE = APP_CONFIG.sede;

const PAGE_W = 215.9;
const PAGE_H = 279.4;
const MARGIN = 17.78;
const CONTENT_W = PAGE_W - 2 * MARGIN;
const HEADER_BOTTOM = 38;
const FOOTER_TOP = PAGE_H - 22;
export const CONTENT_H = FOOTER_TOP - HEADER_BOTTOM;
const BLOCK_GAP_MM = 4;
const MIN_SPLIT_SPACE = 0.3;
const MIN_CARRY_OVER = 0.08;
const MAX_INTRO_SHARE = 0.7;

const HEADING_TAGS = new Set(['H1', 'H2', 'H3', 'H4']);
const ATOMIC_TAGS = new Set(['TABLE', 'svg', 'OL', 'UL', 'IMG', 'P', 'H1', 'H2', 'H3', 'H4']);

interface PdfBlock {
  top: number;
  bottom: number;
  /** Safe vertical cut positions (row bottoms) for oversized blocks. */
  cutPoints: number[];
}

interface Cursor {
  pageIndex: number;
  y: number;
}

async function loadImage(url: string, maxWidth = 1200): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function drawHeader(doc: jsPDF, logo: string | null, dateText: string, font: string) {
  const top = 14;
  const height = 14;
  if (logo) doc.addImage(logo, 'PNG', MARGIN, top, CONTENT_W * 0.55, height, 'sena-logo', 'FAST');
  doc.setFontSize(8);
  doc.setFont(font, 'normal');
  doc.setTextColor(128, 128, 128);
  doc.text(`${SEDE}, ${dateText}`, PAGE_W - MARGIN, top + height, { align: 'right' });
  const lineY = top + height + 4;
  doc.setDrawColor(0, 50, 77);
  doc.setLineWidth(0.5 * 0.352778);
  doc.line(MARGIN, lineY, PAGE_W - MARGIN, lineY);
}

function drawFooter(doc: jsPDF, font: string) {
  const y = PAGE_H - 14;
  doc.setDrawColor(0, 50, 77);
  doc.setLineWidth(0.3 * 0.352778);
  doc.line(MARGIN, y - 2, PAGE_W - MARGIN, y - 2);
  doc.setFontSize(8);
  doc.setFont(font, 'normal');
  doc.setTextColor(0, 50, 77);
  doc.text(INSTITUTION, MARGIN, y + 2);
  doc.setFillColor(57, 169, 0);
  doc.rect(0, PAGE_H - 5, PAGE_W, 5, 'F');
}

/** Splits a section into the smallest visual units that still read as a whole. */
function collectBlocks(container: HTMLElement, maxAtomicPx: number): HTMLElement[] {
  const blocks: HTMLElement[] = [];
  const walk = (element: HTMLElement) => {
    Array.from(element.children).forEach((child) => {
      const node = child as HTMLElement;
      const height = node.getBoundingClientRect().height;
      if (height === 0) return;
      const descend =
        !ATOMIC_TAGS.has(node.tagName) &&
        !node.hasAttribute('data-pdf-keep') &&
        node.children.length > 0 &&
        height > maxAtomicPx;
      if (descend) walk(node);
      else blocks.push(node);
    });
  };
  walk(container);
  return blocks;
}

export function buildPdfBlocks(container: HTMLElement, maxAtomicPx: number): PdfBlock[] {
  const origin = container.getBoundingClientRect().top;
  const elements = collectBlocks(container, maxAtomicPx);
  const blocks: PdfBlock[] = [];
  // A heading stays with the paragraph that introduces it and with the table or list that follows.
  let pendingTop: number | null = null;
  let lastBottom = 0;
  elements.forEach((element) => {
    const rect = element.getBoundingClientRect();
    lastBottom = rect.bottom - origin;
    if (HEADING_TAGS.has(element.tagName)) {
      pendingTop = pendingTop ?? rect.top - origin;
      return;
    }
    if (
      pendingTop !== null &&
      element.tagName === 'P' &&
      rect.bottom - origin - pendingTop <= maxAtomicPx * MAX_INTRO_SHARE
    ) {
      return;
    }
    const top: number = pendingTop ?? rect.top - origin;
    pendingTop = null;
    const isList = element.tagName === 'UL' || element.tagName === 'OL';
    const rows = isList ? Array.from(element.children) : Array.from(element.querySelectorAll('tr'));
    const cutPoints = rows
      .map((row) => row.getBoundingClientRect().bottom - origin)
      .sort((x, y) => x - y);
    blocks.push({ top, bottom: rect.bottom - origin, cutPoints });
  });
  if (pendingTop !== null) blocks.push({ top: pendingTop, bottom: lastBottom, cutPoints: [] });
  // Blocks sharing a vertical band are one row; capturing them separately would repeat it.
  const merged: PdfBlock[] = [];
  [...blocks]
    .sort((a, b) => a.top - b.top)
    .forEach((block) => {
      const last = merged[merged.length - 1];
      if (last && block.top < last.bottom - 1) {
        last.bottom = Math.max(last.bottom, block.bottom);
        last.cutPoints = [...last.cutPoints, ...block.cutPoints].sort((x, y) => x - y);
      } else {
        merged.push({ ...block });
      }
    });
  return merged;
}

interface Context {
  pdf: jsPDF;
  cursor: Cursor;
  logo: string | null;
  dateText: string;
  font: string;
}

function newPage({ pdf, cursor, logo, dateText, font }: Context) {
  if (cursor.pageIndex > 0) pdf.addPage();
  cursor.pageIndex += 1;
  cursor.y = 0;
  drawHeader(pdf, logo, dateText, font);
  drawFooter(pdf, font);
}

async function addSection(context: Context, section: HTMLElement) {
  const { pdf, cursor } = context;
  const { toPng } = await import('html-to-image');
  const imageData = await toPng(section, {
    quality: 1,
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: '#ffffff',
  });
  const image = new window.Image();
  image.src = imageData;
  await new Promise<void>((resolve) => {
    image.onload = () => resolve();
  });

  const style = window.getComputedStyle(section);
  const padLeft = parseFloat(style.paddingLeft) || 0;
  const padTop = parseFloat(style.paddingTop) || 0;
  const contentWidthPx = section.clientWidth - padLeft - (parseFloat(style.paddingRight) || 0);
  const pxToMm = CONTENT_W / contentWidthPx;
  const scale = image.naturalWidth / section.offsetWidth;
  const pageHeightPx = CONTENT_H / pxToMm;
  const blocks = buildPdfBlocks(section, pageHeightPx * 0.45);

  const drawSlice = (topPx: number, bottomPx: number) => {
    const heightPx = bottomPx - topPx;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(contentWidthPx * scale);
    canvas.height = Math.max(1, Math.round(heightPx * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      image,
      Math.round(padLeft * scale),
      Math.round(topPx * scale),
      canvas.width,
      canvas.height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const heightMm = heightPx * pxToMm;
    pdf.addImage(
      canvas.toDataURL('image/jpeg', 0.92),
      'JPEG',
      MARGIN,
      HEADER_BOTTOM + cursor.y,
      CONTENT_W,
      heightMm,
      undefined,
      'FAST',
    );
    cursor.y += heightMm + BLOCK_GAP_MM;
  };

  if (cursor.pageIndex === 0) newPage(context);

  blocks.forEach((block) => {
    const top = Math.max(block.top, padTop);
    const heightMm = (block.bottom - top) * pxToMm;
    const remainingMm = CONTENT_H - cursor.y;
    if (heightMm <= remainingMm) {
      drawSlice(top, block.bottom);
      return;
    }
    const canSplit = block.cutPoints.length > 0 && remainingMm >= CONTENT_H * MIN_SPLIT_SPACE;
    if (heightMm <= CONTENT_H && !canSplit) {
      newPage(context);
      drawSlice(top, block.bottom);
      return;
    }
    let start = top;
    while (block.bottom - start > 0) {
      const room = (CONTENT_H - cursor.y) / pxToMm;
      if (block.bottom - start <= room) {
        drawSlice(start, block.bottom);
        break;
      }
      const limit = Math.min(start + room, block.bottom - pageHeightPx * MIN_CARRY_OVER);
      const cut =
        [...block.cutPoints].reverse().find((point) => point > start + 20 && point <= limit) ??
        [...block.cutPoints].reverse().find((point) => point > start + 20 && point <= start + room);
      if (cut === undefined) {
        const restFitsNewPage = (block.bottom - start) * pxToMm <= CONTENT_H;
        if (cursor.y > 0 && (restFitsNewPage || room < pageHeightPx * 0.15)) {
          newPage(context);
          continue;
        }
        drawSlice(start, start + room);
        start += room;
      } else {
        drawSlice(start, cut);
        start = cut;
      }
      newPage(context);
    }
  });
}

export async function exportReportPdf(
  sections: Array<HTMLElement | null>,
  options: { date: Date; fileName: string },
): Promise<void> {
  const { jsPDF: JsPdf } = await import('jspdf');
  const logo = await loadImage('/assets/logos/logo-sena.png');
  const dateText = options.date.toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const pdf = new JsPdf({ unit: 'mm', format: 'letter', orientation: 'portrait' });
  const context: Context = {
    pdf,
    cursor: { pageIndex: 0, y: 0 },
    logo,
    dateText,
    // Standard Helvetica covers the Latin-1 accents used in the header and footer; body text is imagery.
    font: 'helvetica',
  };
  for (const section of sections) {
    if (section) await addSection(context, section);
  }
  pdf.save(options.fileName);
}
