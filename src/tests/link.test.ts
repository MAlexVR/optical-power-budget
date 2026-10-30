import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SCENARIO,
  POWER_PRESETS,
  calculate,
  calculateLink,
  powerProfile,
  scenarioSchema,
  type Scenario,
} from '@/domain/optical-budget';

const clone = (scenario: Scenario = DEFAULT_SCENARIO): Scenario => structuredClone(scenario);

/** Whiteboard example: 4.3 km at 0.35 dB/km, 6 mated pairs, 4 splices, 1x8 + 1x16 (29.205 dB). */
const whiteboard = (): Scenario => {
  const scenario = clone();
  scenario.fibres = [
    {
      id: 'all-fibre',
      location: 'feeder',
      lengthKm: 4.3,
      attenuation: { '1310': 0.35, '1490': 0.35, '1550': 0.35 },
      source: 'Aula',
    },
  ];
  scenario.connections = [
    { id: 'pairs', location: 'central', kind: 'connector', count: 6, lossDb: 0.5, source: 'Aula' },
    { id: 'splices', location: 'closure', kind: 'splice', count: 4, lossDb: 0.1, source: 'Aula' },
  ];
  scenario.splitters = [
    { id: 's1', location: 'closure', ratio: 8, lossDb: 10.5, source: 'Aula' },
    { id: 's2', location: 'nap', ratio: 16, lossDb: 13.8, source: 'Aula' },
  ];
  return scenario;
};

describe('bidirectional power link', () => {
  it('evaluates both directions from the same records with wavelength-specific attenuation', () => {
    const link = calculateLink(DEFAULT_SCENARIO);
    expect(link.valid && link.available).toBe(true);
    if (!link.valid || !link.available) return;
    expect(link.downstream.wavelength).toBe(1490);
    expect(link.downstream.loss).toBeCloseTo(22.1, 9);
    expect(link.upstream.wavelength).toBe(1310);
    expect(link.upstream.loss).toBeCloseTo(22.6, 9);
    expect(link.downstream.prxMin).toBeCloseTo(-20.6, 9);
    expect(link.downstream.prxMax).toBeCloseTo(-17.1, 9);
    expect(link.upstream.prxMin).toBeCloseTo(-22.1, 9);
    expect(link.upstream.prxMax).toBeCloseTo(-17.6, 9);
    expect(link.ok).toBe(true);
  });

  it('agrees with the existing loss-window margin (Bmax - L - R) in the selected direction', () => {
    const link = calculateLink(DEFAULT_SCENARIO);
    const budget = calculate(DEFAULT_SCENARIO);
    if (!link.valid || !link.available || !budget.valid) throw new Error('expected valid');
    expect(link.downstream.margin).toBeCloseTo(budget.margin, 9); // 2.90 dB
    expect(link.downstream.margin).toBeCloseTo(2.9, 9);
    expect(link.upstream.margin).toBeCloseTo(2.4, 9);
  });

  it('fails the whiteboard example in both directions for class B+ (ONU -27 dBm, OLT -28 dBm)', () => {
    const link = calculateLink(whiteboard());
    if (!link.valid || !link.available) throw new Error('expected valid');
    expect(link.downstream.loss).toBeCloseTo(29.205, 9);
    expect(link.downstream.prxMin).toBeCloseTo(-27.705, 9);
    expect(link.downstream.status).toBe('below-sensitivity');
    expect(link.upstream.prxMin).toBeCloseTo(-28.705, 9);
    expect(link.upstream.status).toBe('below-sensitivity');
    expect(link.ok).toBe(false);
  });

  it('flags receiver overload when the best-case power exceeds the overload level', () => {
    const scenario = clone();
    scenario.fibres = scenario.fibres.map((fibre) => ({ ...fibre, lengthKm: 0 }));
    scenario.connections = [];
    scenario.splitters = [{ ...scenario.splitters[0], lossDb: 3 }];
    const link = calculateLink(scenario);
    if (!link.valid || !link.available) throw new Error('expected valid');
    expect(link.downstream.prxMax).toBeCloseTo(2, 9);
    expect(link.downstream.status).toBe('overload');
    expect(link.upstream.status).toBe('overload');
  });

  it('reports a low reserve when the receiver works but the engineering reserve is not met', () => {
    const scenario = clone();
    scenario.reserve = 6;
    const link = calculateLink(scenario);
    if (!link.valid || !link.available) throw new Error('expected valid');
    expect(link.downstream.status).toBe('reserve-low');
    expect(link.downstream.margin).toBeCloseTo(-0.1, 9);
  });

  it('uses the verified ITU-T G.984.2 values for B+ and C+', () => {
    expect(POWER_PRESETS['B+']).toMatchObject({
      olt: { txMin: 1.5, txMax: 5, rxSensitivity: -28, rxOverload: -8 },
      onu: { txMin: 0.5, txMax: 5, rxSensitivity: -27, rxOverload: -8 },
      pathPenalty: { downstream: 0.5, upstream: 0.5 },
    });
    expect(POWER_PRESETS['C+']).toMatchObject({
      olt: { txMin: 3, txMax: 7, rxSensitivity: -32, rxOverload: -12 },
      onu: { txMin: 0.5, txMax: 5, rxSensitivity: -30, rxOverload: -8 },
      pathPenalty: { downstream: 1, upstream: 0.5 },
    });
  });

  it('keeps scenarios saved before this change valid and falls back to the class preset', () => {
    const legacy = clone();
    delete legacy.power;
    expect(scenarioSchema.safeParse(legacy).success).toBe(true);
    const link = calculateLink(legacy);
    if (!link.valid || !link.available) throw new Error('expected valid');
    expect(link.source).toBe('class-preset');
    expect(link.downstream.prxMin).toBeCloseTo(-20.6, 9);
  });

  it('has no power evaluation for a custom class without power values', () => {
    const legacy = clone();
    delete legacy.power;
    legacy.opticalClass = 'custom';
    const link = calculateLink(legacy);
    expect(link).toEqual({ valid: true, available: false });
  });

  it('rejects power values that contradict the selected class or are inconsistent', () => {
    const mismatch = clone();
    mismatch.power!.onu.rxSensitivity = -28;
    expect(scenarioSchema.safeParse(mismatch).success).toBe(false);

    const custom = clone();
    custom.opticalClass = 'custom';
    custom.power!.olt.txMin = 6;
    expect(scenarioSchema.safeParse(custom).success).toBe(false);
    custom.power!.olt.txMin = 1.5;
    custom.power!.onu.rxSensitivity = -5;
    expect(scenarioSchema.safeParse(custom).success).toBe(false);
  });

  it('builds a level profile along each direction whose last level equals the received power', () => {
    const profile = powerProfile(DEFAULT_SCENARIO);
    if (!profile) throw new Error('expected profile');
    const link = calculateLink(DEFAULT_SCENARIO);
    if (!link.valid || !link.available) throw new Error('expected valid');
    expect(profile.downstream.steps.map((step) => step.location)).toEqual([
      'central',
      'feeder',
      'closure',
      'distribution',
      'nap',
      'drop',
      'home',
    ]);
    expect(profile.upstream.steps.map((step) => step.location)).toEqual([
      'home',
      'drop',
      'nap',
      'distribution',
      'closure',
      'feeder',
      'central',
    ]);
    expect(profile.downstream.steps.at(-1)!.minLevel).toBeCloseTo(link.downstream.prxMin, 9);
    expect(profile.upstream.steps.at(-1)!.maxLevel).toBeCloseTo(link.upstream.prxMax, 9);
    const levels = profile.downstream.steps.map((step) => step.minLevel);
    expect([...levels].sort((a, b) => b - a)).toEqual(levels);
  });

  it('never invents a link for an invalid scenario', () => {
    const link = calculateLink({ ...DEFAULT_SCENARIO, fibres: [] });
    expect(link.valid).toBe(false);
  });
});
