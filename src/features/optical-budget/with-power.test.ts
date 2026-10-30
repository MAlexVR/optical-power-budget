import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO, presetPower, type Scenario } from '@/domain/optical-budget';
import { withPower } from './with-power';

const legacy = (opticalClass: Scenario['opticalClass']): Scenario => {
  const { power: _power, ...rest } = structuredClone(DEFAULT_SCENARIO);
  void _power;
  return { ...rest, opticalClass };
};

describe('withPower', () => {
  it('fills the class preset when power is missing', () => {
    expect(withPower(legacy('B+')).power).toEqual(presetPower('B+'));
    expect(withPower(legacy('C+')).power).toEqual(presetPower('C+'));
    expect(withPower(legacy('D')).power).toEqual(presetPower('D'));
  });

  it('falls back to the B+ values for a custom class without power', () => {
    expect(withPower(legacy('custom')).power).toEqual(presetPower('B+'));
  });

  it('keeps existing power untouched', () => {
    const scenario = { ...legacy('custom'), power: presetPower('C+') };
    expect(withPower(scenario)).toBe(scenario);
  });
});
