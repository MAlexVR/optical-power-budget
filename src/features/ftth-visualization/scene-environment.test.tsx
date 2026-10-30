// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  captionBoxes,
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
    expect(container.querySelectorAll('*').length).toBeLessThanOrEqual(400);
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
});
