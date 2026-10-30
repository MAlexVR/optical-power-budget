// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  asphaltPolygon,
  buildingFootprints,
  roadCoords,
  ROAD_CLEARANCE_UNITS,
  captionBoxes,
  crosswalkClearance,
  environmentFootprints,
  environmentBoxes,
  Foreground,
  Ground,
  Shrub,
  StreetLamp,
  Tree,
} from './scene-environment';

afterEach(cleanup);
const scene = () => (
  <svg>
    <Ground />
    <Foreground />
  </svg>
);

describe('scene environment', () => {
  it('is decorative: hidden from assistive technology, inert to the pointer and not focusable', () => {
    const { container } = render(scene());
    const groups = container.querySelectorAll('[data-scene-environment]');
    expect(groups.length).toBe(2);
    for (const group of groups) {
      expect(group.getAttribute('aria-hidden')).toBe('true');
      expect(group.getAttribute('pointer-events')).toBe('none');
    }
    expect(container.querySelectorAll('[tabindex], a, button, input, text, title').length).toBe(0);
  });

  it('renders identical markup every time, with no randomness or clock', () => {
    expect(renderToStaticMarkup(scene())).toBe(renderToStaticMarkup(scene()));
    expect(renderToStaticMarkup(<Tree t={0.3} s={-1.4} variant={2} />)).toBe(
      renderToStaticMarkup(<Tree t={0.3} s={-1.4} variant={2} />),
    );
  });

  it('stays light: no filters, masks or animation, and a bounded element count', () => {
    const { container } = render(scene());
    expect(
      container.querySelectorAll('filter, mask, animate, animateTransform, style').length,
    ).toBe(0);
    expect(container.querySelectorAll('*').length).toBeLessThanOrEqual(450);
    expect(container.innerHTML).not.toMatch(/NaN|undefined/);
  });

  it('draws trees, shrubs, a lamp, bollards and a zebra crossing', () => {
    const { container } = render(scene());
    for (const kind of ['tree', 'shrub', 'lamp', 'bollard', 'planter', 'hedge', 'crosswalk']) {
      expect(container.querySelector(`[data-env="${kind}"]`), kind).not.toBeNull();
    }
    expect(container.querySelectorAll('[data-env="tree"]').length).toBeGreaterThanOrEqual(6);
    expect(
      renderToStaticMarkup(
        <svg>
          <StreetLamp t={0.2} s={-0.1} />
          <Shrub t={0.2} s={1.6} />
        </svg>,
      ),
    ).toContain('data-env="lamp"');
  });

  it('keeps every tall element clear of the stage captions', () => {
    const hits = environmentBoxes.flatMap(({ kind, box }) =>
      captionBoxes
        .filter(
          (caption) =>
            !(
              box[2] <= caption[0] ||
              box[0] >= caption[2] ||
              box[3] <= caption[1] ||
              box[1] >= caption[3]
            ),
        )
        .map((caption) => `${kind} [${box.join(',')}] overlaps caption [${caption.join(',')}]`),
    );
    expect(hits).toEqual([]);
  });

  it('runs the road in front of both buildings, never under their footprints', () => {
    type Poly = readonly (readonly [number, number])[];
    // Separating-axis test for convex polygons.
    const overlap = (a: Poly, b: Poly) => {
      for (const poly of [a, b]) {
        for (let i = 0; i < poly.length; i++) {
          const [x1, y1] = poly[i]!;
          const [x2, y2] = poly[(i + 1) % poly.length]!;
          const axis = [y1 - y2, x2 - x1] as const;
          const range = (p: Poly) => {
            const v = p.map(([x, y]) => x * axis[0] + y * axis[1]);
            return [Math.min(...v), Math.max(...v)] as const;
          };
          const [a0, a1] = range(a);
          const [b0, b1] = range(b);
          if (a1 <= b0 || b1 <= a0) return false;
        }
      }
      return true;
    };
    for (const [name, footprint] of Object.entries(buildingFootprints)) {
      expect(overlap(footprint, asphaltPolygon), name).toBe(false);
      const sides = footprint.map(([x, y]) => roadCoords(x, y)[1]);
      const asphaltFar = Math.min(...asphaltPolygon.map(([x, y]) => roadCoords(x, y)[1]));
      expect(Math.max(...sides), name).toBeLessThan(asphaltFar);
    }
    expect(ROAD_CLEARANCE_UNITS).toBeGreaterThanOrEqual(12);
    // The road runs past both buildings along the street.
    const along = asphaltPolygon.map(([x, y]) => roadCoords(x, y)[0]);
    expect(Math.min(...along)).toBeLessThan(0);
    expect(Math.max(...along)).toBeGreaterThan(1);
  });

  it('keeps the zebra crossing corridor clear of every tree, shrub, planter, bench, lamp, bollard and flowerbed', () => {
    const [t0, t1] = crosswalkClearance.t;
    const [s0, s1] = crosswalkClearance.s;
    const inside = environmentFootprints.filter(
      (item) => item.t0 < t1 && item.t1 > t0 && item.s0 < s1 && item.s1 > s0,
    );
    expect(inside.map((item) => item.kind)).toEqual([]);
    expect(new Set(environmentFootprints.map((item) => item.kind))).toEqual(
      new Set(['tree', 'shrub', 'planter', 'bench', 'lamp', 'bollard', 'flowers']),
    );
  });

  it('draws decorative flowers: several beds of coloured blossoms inside the hidden scenery group', () => {
    const { container } = render(scene());
    const beds = container.querySelectorAll('[data-scene-environment] [data-env="flowers"]');
    expect(beds.length).toBeGreaterThanOrEqual(8);
    const colours = new Set(
      [...container.querySelectorAll('[data-env="flowers"] path[fill]:not([fill="none"])')].map(
        (c) => c.getAttribute('fill'),
      ),
    );
    expect(colours.size).toBeGreaterThanOrEqual(5);
    expect(
      container.querySelectorAll('[data-env="flowers"] [aria-label], [data-env="flowers"] title')
        .length,
    ).toBe(0);
  });
});
