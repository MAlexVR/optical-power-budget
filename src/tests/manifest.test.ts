import { describe, expect, it } from 'vitest';
import * as manifestRoute from '../app/manifest';

describe('static-export PWA manifest', () => {
  it('explicitly opts the generated metadata route into static rendering', () => {
    expect(manifestRoute).toHaveProperty('dynamic', 'force-static');
  });

  it('preserves the install metadata and supported icons', () => {
    const manifest = manifestRoute.default();
    expect(manifest.name).toBe('Optical Power Budget');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons?.map((icon) => icon.src)).toEqual([
      '/icon.svg',
      '/icon-192.png',
      '/icon-512.png',
    ]);
  });
});
