// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import FtthScene from './FtthScene';
import { NETWORK_STAGE_PALETTE } from '@/lib/network-stages';
import { ports, project } from './geometry';

afterEach(cleanup);
const props = {
  selected: 'closure',
  onSelect: vi.fn(),
  splitRatio: 8,
  secondSplitRatio: 4,
  losses: { closure: 10.5 },
};

describe('scene playback and stage navigation', () => {
  it('stops and resets without changing selection; pause preserves the pulse and restart replaces it', () => {
    const onSelect = vi.fn();
    const { container } = render(<FtthScene {...props} onSelect={onSelect} />);
    const figure = container.querySelector('figure')!;
    const pulse = () => container.querySelector('[data-signal-pulse]');
    expect(figure.getAttribute('data-playback-state')).toBe('stopped');
    expect(pulse()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir ruta' }));
    expect(figure.getAttribute('data-playback-state')).toBe('playing');
    const runningPulse = pulse();
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(figure.getAttribute('data-playback-state')).toBe('paused');
    expect(pulse()).toBe(runningPulse);
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir ruta' }));
    expect(pulse()).toBe(runningPulse);
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar' }));
    expect(pulse()).not.toBe(runningPulse);
    expect(figure.getAttribute('data-playback-state')).toBe('playing');
    fireEvent.click(screen.getByRole('button', { name: 'Detener' }));
    expect(pulse()).toBeNull();
    expect(figure.getAttribute('data-playback-state')).toBe('stopped');
    expect(onSelect).not.toHaveBeenCalled();
    expect(
      within(screen.getByRole('list', { name: 'Etapas de la red' }))
        .getByRole('button', { name: /Cierre de empalme/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir ruta' }));
    expect(pulse()).not.toBe(runningPulse);
  });

  it('animates the upstream pulse (1310 nm) alongside the downstream one and lets the direction be chosen', () => {
    const { container } = render(<FtthScene {...props} />);
    const down = () => container.querySelector('[data-signal-pulse]');
    const up = () => container.querySelector('[data-signal-upstream]');
    expect(up()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir ruta' }));
    expect(down()).not.toBeNull();
    expect(up()).not.toBeNull();
    expect(up()!.getAttribute('d')).toBe(down()!.getAttribute('d'));
    expect(down()!.hasAttribute('data-signal-upstream')).toBe(false);
    const [d0, u0] = [down(), up()];
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(down()).toBe(d0);
    expect(up()).toBe(u0);
    expect(up()!.getAttribute('data-playing')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar' }));
    expect(down()).not.toBe(d0);
    expect(up()).not.toBe(u0);
    const mode = screen.getByRole('button', { name: /Sentido: ambos/ });
    fireEvent.click(mode);
    expect(down()).not.toBeNull();
    expect(up()).toBeNull();
    expect(screen.getByRole('button', { name: /Sentido: descendente/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Sentido: descendente/ }));
    expect(down()).toBeNull();
    expect(up()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Sentido: ascendente/ }));
    expect(down()).not.toBeNull();
    expect(up()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Detener' }));
    expect(down()).toBeNull();
    expect(up()).toBeNull();
  });

  it('explains both wavelengths in text, playing or not', () => {
    render(<FtthScene {...props} />);
    const legend = /↓ 1490 nm descendente \(OLT → ONU\) · ↑ 1310 nm ascendente \(ONU → OLT\)/;
    expect(screen.getAllByText(legend).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir ruta' }));
    expect(screen.getAllByText(legend).length).toBeGreaterThan(0);
  });

  it('localizes Stop and gives numbered stage cards and SVG matching accents and keyboard selection', () => {
    const onSelect = vi.fn();
    const { container } = render(<FtthScene {...props} onSelect={onSelect} />);
    expect(screen.getByRole('button', { name: 'Detener' })).toBeDefined();
    const cards = within(screen.getByRole('list', { name: 'Etapas de la red' })).getAllByRole(
      'button',
    );
    expect(cards).toHaveLength(7);
    expect(cards[2]!.style.getPropertyValue('--stage-accent')).toBe(
      NETWORK_STAGE_PALETTE.closure.accent,
    );
    expect(cards[2]!.textContent).toContain('3');
    const closure = container.querySelector('g[data-stage="closure"]')!;
    expect(closure.getAttribute('style')).toContain(NETWORK_STAGE_PALETTE.closure.accent);
    fireEvent.keyDown(closure, { key: 'Enter' });
    fireEvent.keyDown(closure, { key: ' ' });
    expect(onSelect.mock.calls).toEqual([['closure'], ['closure']]);
    const css = readFileSync('src/features/ftth-visualization/FtthScene.module.css', 'utf8');
    // Seven equal cards in a grid; each card stacks number + loss, name and descriptor.
    expect(css).toMatch(/\.stages\s*\{[^}]*grid-template-columns:\s*repeat\(7/s);
    expect(css).toMatch(/\.stageButton\s*\{[^}]*flex-direction:\s*column/s);
    expect(cards[2]!.textContent).toContain('Cierre de empalme');
    expect(cards[2]!.textContent).toContain('PLC 1:8');
    expect(cards[2]!.textContent).toContain('310,50 dB');
  });

  it.each([2, 8, 64])(
    'renders exactly %i closure outputs and physically terminating muted routes',
    (ratio) => {
      const { container } = render(<FtthScene {...props} splitRatio={ratio} />);
      expect(container.querySelectorAll('[data-splitter-output="other"]')).toHaveLength(ratio - 1);
      expect(container.querySelectorAll('[data-closure-output-port]')).toHaveLength(ratio);
      for (const port of container.querySelectorAll('[data-closure-output-port="other"]')) {
        const terminal = port.querySelector('circle')!;
        const tail = port.parentElement!.querySelector('path')!;
        const endpoint = tail.getAttribute('d')!.match(/([-\d.]+) ([-\d.]+)$/)!;
        expect([Number(endpoint[1]), Number(endpoint[2])]).toEqual([
          Number(terminal.getAttribute('cx')),
          Number(terminal.getAttribute('cy')),
        ]);
      }
      expect(container.querySelectorAll('[data-nap-output="other"]')).toHaveLength(3);
      expect(container.querySelector('[data-closure-part="lifted-curved-shell"]')).not.toBeNull();
      expect(container.querySelector('[data-closure-part="splice-tray"]')).not.toBeNull();
    },
  );
});

it('separates adjacent drop and home annotations into distinct rows', () => {
  const { container } = render(<FtthScene {...props} />);
  const y = (stage: string) =>
    Number(container.querySelector(`g[data-stage="${stage}"] > text`)!.getAttribute('y'));
  expect(y('home') - y('drop')).toBeGreaterThanOrEqual(40);
});

describe('aerial supports and subscriber installation', () => {
  it('mounts tapered poles with bands, braces and cable clamps', () => {
    const { container } = render(<FtthScene {...props} />);
    const poles = container.querySelectorAll('[data-equipment="pole"]');
    expect(poles).toHaveLength(4);
    for (const pole of poles) {
      expect(pole.querySelector('[data-pole-part="tapered-shaft"]')).not.toBeNull();
      expect(pole.querySelectorAll('[data-pole-part="mounting-band"]')).toHaveLength(2);
      expect(pole.querySelector('[data-pole-part="crossarm-brace"]')).not.toBeNull();
      expect(pole.querySelector('[data-pole-part="cable-clamp"]')).not.toBeNull();
    }
  });

  it('exposes the NAP adapter bank and the original optical input/output terminals', () => {
    const { container } = render(<FtthScene {...props} selected="nap" />);
    expect(
      container.querySelector('[data-equipment="nap"] [data-nap-part="open-door"]'),
    ).not.toBeNull();
    expect(container.querySelectorAll('[data-nap-adapter]')).toHaveLength(8);
    expect(container.querySelector('[data-nap-terminal="input"]')).not.toBeNull();
    expect(container.querySelector('[data-nap-terminal="output"]')).not.toBeNull();
    for (const [terminal, point] of [
      ['input', ports.napIn],
      ['output', ports.napOut],
    ] as const) {
      const dot = container.querySelector(`[data-nap-terminal="${terminal}"] circle`)!;
      expect([Number(dot.getAttribute('cx')), Number(dot.getAttribute('cy'))]).toEqual(
        project(point),
      );
    }
    expect(screen.getByText('Terminal de acceso en poste')).toBeTruthy();
  });

  it('shows a wall rosette, an ONU/ONT and an identifiable laptop linked by Ethernet', () => {
    const { container } = render(<FtthScene {...props} selected="home" />);
    for (const part of ['service-wall', 'rosette', 'ont', 'laptop'])
      expect(container.querySelector(`[data-home-part="${part}"]`)).not.toBeNull();
    const ethernet = container.querySelector('path[data-service="ethernet"]')!;
    expect(ethernet).not.toBeNull();
    const start = ethernet.getAttribute('d')!.match(/^M([-\d.]+) ([-\d.]+)/)!;
    const ontPort = container.querySelector('[data-home-port="ont-ethernet"]')!;
    expect([Number(start[1]), Number(start[2])]).toEqual([
      Number(ontPort.getAttribute('cx')),
      Number(ontPort.getAttribute('cy')),
    ]);
    const endpoint = ethernet.getAttribute('d')!.match(/([-\d.]+) ([-\d.]+)$/)!;
    const laptopPort = container.querySelector('[data-home-port="laptop-ethernet"]')!;
    expect([Number(endpoint[1]), Number(endpoint[2])]).toEqual([
      Number(laptopPort.getAttribute('cx')),
      Number(laptopPort.getAttribute('cy')),
    ]);
    expect(screen.getByText('Instalación en la vivienda')).toBeTruthy();
    expect(screen.getByText(/Ethernet conecta la ONU\/ONT al portátil/)).toBeTruthy();
  });

  it('localizes the equipment placement explanation', () => {
    render(<FtthScene {...props} selected="home" />);
    expect(screen.getByText('Instalación en la vivienda')).toBeTruthy();
    expect(screen.getByText(/La roseta está fijada a la pared/)).toBeTruthy();
  });
});

describe('coherent solids and equipment-focused interaction', () => {
  it('uses exactly two roof quads sharing the same ridge without a native scene tooltip', () => {
    const { container } = render(<FtthScene {...props} />);
    const slopes = [...container.querySelectorAll('[data-roof-slope]')];
    expect(slopes).toHaveLength(2);
    const vertices = slopes.map((slope) => slope.getAttribute('points')!.split(' '));
    expect(vertices.map((v) => v.length)).toEqual([4, 4]);
    expect(vertices[0]!.filter((v) => vertices[1]!.includes(v))).toHaveLength(2);
    const svg = container.querySelector('svg')!;
    expect(svg.querySelector(':scope > title')).toBeNull();
    expect(svg.getAttribute('aria-label')).toBe('Escena de red FTTH');
    expect(svg.getAttribute('role')).not.toBe('img');
  });
  it('renders sampled circular sections for shafts and closure instead of square prisms', () => {
    const { container } = render(<FtthScene {...props} />);
    const sections = container.querySelectorAll('[data-circular-section]');
    expect(sections.length).toBeGreaterThan(10);
    for (const section of sections) {
      expect(section.tagName.toLowerCase()).toBe('polygon');
      expect(section.getAttribute('points')!.split(' ').length).toBeGreaterThanOrEqual(16);
    }
    expect(container.querySelector('[data-closure-part="longitudinal-cutaway"]')).not.toBeNull();
  });
  it('measures equipment-only groups and makes decorative backgrounds non-interactive', () => {
    const getBBox = vi.fn(() => ({ x: 200, y: 100, width: 80, height: 40 }));
    Object.defineProperty(SVGElement.prototype, 'getBBox', { configurable: true, value: getBBox });
    try {
      const onPreview = vi.fn();
      const { container } = render(<FtthScene {...props} onPreview={onPreview} />);
      const closure = container.querySelector('[data-stage="closure"]')!;
      const bounds = closure.querySelector('[data-equipment-outline]')!;
      expect([
        bounds.getAttribute('x'),
        bounds.getAttribute('y'),
        bounds.getAttribute('width'),
        bounds.getAttribute('height'),
      ]).toEqual(['190', '90', '100', '60']);
      expect(bounds.getAttribute('pointer-events')).toBe('none');
      expect(closure.querySelector('[data-measured-equipment] [data-equipment="pole"]')).toBeNull();
      fireEvent.pointerEnter(closure, { pointerType: 'mouse' });
      expect(onPreview).toHaveBeenCalledWith('closure');
    } finally {
      Reflect.deleteProperty(SVGElement.prototype, 'getBBox');
    }
  });

  it('draws the street scenery behind the equipment without adding anything focusable or announced', () => {
    const { container } = render(<FtthScene {...props} />);
    const svg = container.querySelector('svg[aria-label]')!;
    const environment = svg.querySelectorAll('[data-scene-environment]');
    expect(environment.length).toBe(2);
    for (const group of environment) {
      expect(group.getAttribute('aria-hidden')).toBe('true');
      expect(group.getAttribute('pointer-events')).toBe('none');
      expect(group.querySelector('[tabindex], text, a, button')).toBeNull();
    }
    const children = [...svg.children];
    const firstStage = children.findIndex((child) => child.hasAttribute('data-stage'));
    expect(children.indexOf(environment[0]!)).toBeLessThan(firstStage);
    expect(svg.querySelectorAll('[data-stage]').length).toBe(7);
    const again = render(<FtthScene {...props} />).container.querySelector('svg[aria-label]')!;
    expect(again.querySelector('[data-scene-environment="ground"]')!.outerHTML).toBe(
      environment[0]!.outerHTML,
    );
  });
});
