import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO, type Scenario } from '@/domain/optical-budget';
import { sanitizeLinkInputs, withLinkDefaults } from './link-inputs';

const base = (): Scenario => structuredClone(DEFAULT_SCENARIO);

describe('sanitizeLinkInputs', () => {
  it('drops nominal unless both values are finite', () => {
    expect(
      sanitizeLinkInputs({ ...base(), nominal: { oltTx: 3, onuTx: Number.NaN } }).nominal,
    ).toBe(undefined);
    expect(sanitizeLinkInputs({ ...base(), nominal: { oltTx: 3, onuTx: 2 } }).nominal).toEqual({
      oltTx: 3,
      onuTx: 2,
    });
  });

  it('drops NaN readings and the whole measured block when no reading is set', () => {
    const empty = {
      ...base(),
      measured: {
        olt: { tx: Number.NaN, rx: Number.NaN },
        onu: { tx: Number.NaN },
        uncertainty: Number.NaN,
      },
    };
    const clean = sanitizeLinkInputs(empty);
    expect('measured' in clean).toBe(false);
    expect('nominal' in clean).toBe(false);
  });

  it('keeps finite readings and defaults a missing accuracy to 3 dB', () => {
    const clean = sanitizeLinkInputs({
      ...base(),
      measured: { olt: { tx: 3, rx: Number.NaN }, onu: { rx: -20.5 }, uncertainty: Number.NaN },
    });
    expect(clean.measured).toEqual({ olt: { tx: 3 }, onu: { rx: -20.5 }, uncertainty: 3 });
    expect(JSON.stringify(clean)).not.toContain('null');
  });

  it('does not mutate its input', () => {
    const input = { ...base(), nominal: { oltTx: Number.NaN, onuTx: 1 } };
    sanitizeLinkInputs(input);
    expect(Number.isNaN(input.nominal.oltTx)).toBe(true);
  });
});

describe('withLinkDefaults', () => {
  it('adds the conservative mode and the 3 dB accuracy, keeping existing values', () => {
    const filled = withLinkDefaults(base());
    expect(filled.linkMode).toBe('conservative');
    expect(filled.measured?.uncertainty).toBe(3);
    expect(withLinkDefaults({ ...base(), linkMode: 'nominal' }).linkMode).toBe('nominal');
  });
});
