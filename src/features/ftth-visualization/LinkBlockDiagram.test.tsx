// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO, type Scenario } from '@/domain/optical-budget';
import LinkBlockDiagram from './LinkBlockDiagram';

afterEach(cleanup);

const twoSplitters: Scenario = {
  ...DEFAULT_SCENARIO,
  splitters: [
    { ...DEFAULT_SCENARIO.splitters[0]!, ratio: 8, lossDb: 10.5 },
    { id: 'nap-splitter', location: 'nap', ratio: 4, lossDb: 7.3, source: 'Supuesto' },
  ],
};
const failing: Scenario = {
  ...DEFAULT_SCENARIO,
  splitters: [{ ...DEFAULT_SCENARIO.splitters[0]!, lossDb: 40 }],
};

describe('LinkBlockDiagram', () => {
  it('renders every node of the chain for the default scenario', () => {
    render(<LinkBlockDiagram scenario={DEFAULT_SCENARIO} />);
    const figure = screen.getByTestId('link-diagram');
    expect(figure.tagName).toBe('FIGURE');
    const svg = figure.querySelector('svg')!;
    const text = svg.textContent ?? '';
    for (const label of [
      'OLT · SFP',
      'clase B+',
      'Rx 1310 ráfaga',
      'ODF',
      'Cable',
      'alimentador',
      'Cierre',
      'divisor 1:32',
      'Distribución',
      'NAP',
      'Acometida',
      'ONU/ONT',
      'Tx 1310 ráfaga',
      'S/R-CG',
      'R/S-CG',
      'Descendente 1490 nm',
      'Ascendente 1310 nm',
    ])
      expect(text).toContain(label);
    expect(text).not.toContain('Extensor');
    expect(figure.textContent).toContain('fijan Tx, sensibilidad y sobrecarga');
    expect(screen.getByText('Diagrama de bloques del enlace')).toBeDefined();
  });

  it('shows the received power of both directions from the domain calculation', () => {
    render(<LinkBlockDiagram scenario={DEFAULT_SCENARIO} />);
    const svg = screen.getByTestId('link-diagram').querySelector('svg')!;
    expect(svg.textContent).toContain('−20,60 dBm');
    expect(svg.textContent).toContain('−22,10 dBm');
    expect(within(svg as unknown as HTMLElement).getAllByText(/Cumple/)).toHaveLength(2);
    const table = screen.getByRole('table');
    expect(table.textContent).toContain('−20,60');
    expect(table.textContent).toContain('−22,10');
  });

  it('shows the second splitter only with two splitters', () => {
    const { rerender } = render(<LinkBlockDiagram scenario={DEFAULT_SCENARIO} />);
    expect(screen.queryByText(/divisor 1:4/)).toBeNull();
    rerender(<LinkBlockDiagram scenario={twoSplitters} />);
    expect(screen.getByText('divisor 1:8')).toBeDefined();
    expect(screen.getByText('divisor 1:4')).toBeDefined();
    const route = screen.getByRole('list', { name: 'Ruta de la OLT a la ONT' });
    expect(within(route).getByText('Cierre divisor 1:8')).toBeDefined();
    expect(within(route).getByText('NAP divisor 1:4')).toBeDefined();
  });

  it('toggles the extender box and its footnote', () => {
    const { rerender } = render(<LinkBlockDiagram scenario={DEFAULT_SCENARIO} />);
    expect(screen.queryByText(/no amplifica 1490 ni 1310 nm/)).toBeNull();
    expect(document.querySelector('[data-node="extender"]')).toBeNull();
    expect(screen.getByText(/Cada par acoplado/)).toBeDefined();
    rerender(<LinkBlockDiagram scenario={DEFAULT_SCENARIO} showExtender />);
    expect(document.querySelector('[data-node="extender"]')?.textContent).toContain('Extensor');
    expect(screen.getByText(/Nivel = potencia tras cada tramo/)).toBeDefined();
    expect(screen.getByText(/no amplifica 1490 ni 1310 nm/)).toBeDefined();
  });

  it('returns nothing for an invalid scenario', () => {
    const { container } = render(
      <LinkBlockDiagram scenario={{ ...DEFAULT_SCENARIO, fibres: 'x' } as unknown as Scenario} />,
    );
    expect(container.innerHTML).toBe('');
  });

  it('flags a failing link with text badges in both directions', () => {
    render(<LinkBlockDiagram scenario={failing} />);
    expect(screen.getAllByText(/Bajo sensibilidad/).length).toBeGreaterThanOrEqual(2);
  });

  it('explains missing transceiver powers and keeps the losses', () => {
    const custom: Scenario = { ...DEFAULT_SCENARIO, opticalClass: 'custom', power: undefined };
    render(<LinkBlockDiagram scenario={custom} />);
    expect(
      screen.getByText('Introduce las potencias de los transceptores para ver los niveles en dBm'),
    ).toBeDefined();
    expect(screen.getByTestId('link-diagram').textContent).toContain('17,60');
  });

  it('draws the report variant with inline SVG attributes, no scroll container and a page-wide SVG', () => {
    render(<LinkBlockDiagram scenario={DEFAULT_SCENARIO} variant="report" />);
    const figure = screen.getByTestId('link-diagram');
    // html-to-image drops CSS-module classes and scroll containers, so none may be needed.
    expect(figure.querySelector('[class]')).toBeNull();
    expect(figure.querySelector('[tabindex]')).toBeNull();
    expect(figure.querySelector('[role="group"]')).toBeNull();
    const boxes = figure.querySelectorAll('rect[fill][stroke]');
    expect(boxes.length).toBeGreaterThanOrEqual(8);
    const svg = figure.querySelector('svg')!;
    expect(svg.getAttribute('style')).toContain('width: 100%');
    expect(figure.querySelector('text[font-size]')).not.toBeNull();
  });
});
