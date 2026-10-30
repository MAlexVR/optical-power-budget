import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SCENARIO,
  calculate,
  compareScenarios,
  parseScenarioJson,
  presetPower,
  scenarioSchema,
  type Scenario,
} from '../domain/optical-budget';

const fixture = (): Scenario => structuredClone(DEFAULT_SCENARIO);
const evaluated = (scenario: unknown) => {
  const result = calculate(scenario);
  if (!result.valid) throw new Error(result.errors.join('; '));
  return result;
};

// Classroom worked example: 3.50 + 1.00 + 0.60 + 17.00 = 22.10;
// margin = 28.00 - 22.10 - 3.00 = 2.90. All inputs are illustrative.
describe('documented classroom example', () => {
  it('reproduces the independently calculated total and margin', () => {
    const result = evaluated(fixture());
    expect(result.byMechanism.fibre).toBeCloseTo(3.5, 12);
    expect(result.byMechanism.connector).toBeCloseTo(1, 12);
    expect(result.byMechanism.splice).toBeCloseTo(0.6, 12);
    expect(result.byMechanism.splitter).toBeCloseTo(17, 12);
    expect(result.total).toBeCloseTo(22.1, 12);
    expect(result.margin).toBeCloseTo(2.9, 12);
    expect(result.distanceKm).toBeCloseTo(10, 12);
    expect(result.status).toBe('sufficient');
  });

  it('does not mutate scenario records during calculation', () => {
    const scenario = fixture();
    const before = JSON.stringify(scenario);
    calculate(scenario);
    expect(JSON.stringify(scenario)).toBe(before);
  });

  it('uses one loss ledger for mechanism and location views', () => {
    const result = evaluated(fixture());
    expect(Object.values(result.byMechanism).reduce((a, b) => a + b, 0)).toBeCloseTo(
      result.total,
      12,
    );
    expect(Object.values(result.byLocation).reduce((a, b) => a + b, 0)).toBeCloseTo(
      result.total,
      12,
    );
    expect(result.byLocation.nap).toBe(0);
    expect(result.byLocation.closure).toBeCloseTo(17.6, 12);
  });
});

describe('physical loss mechanisms', () => {
  it('sums heterogeneous fibre segments including drop and indoor fibre', () => {
    const scenario = fixture();
    scenario.fibres[0].attenuation['1490'] = 0.2;
    expect(evaluated(scenario).byMechanism.fibre).toBeCloseTo(8 * 0.2 + 2 * 0.35, 12);
  });

  it('sums individual and grouped mated connector pairs exactly once', () => {
    const scenario = fixture();
    scenario.connections.push({
      id: 'nap-pairs',
      kind: 'connector',
      location: 'nap',
      count: 3,
      lossDb: 0.2,
      source: 'Editable classroom assumption',
    });
    const result = evaluated(scenario);
    expect(result.byMechanism.connector).toBeCloseTo(1.6, 12);
    expect(result.byLocation.nap).toBeCloseTo(0.6, 12);
    expect(result.total).toBeCloseTo(22.7, 12);
  });

  it('sums grouped fusion splice losses', () => {
    const scenario = fixture();
    scenario.connections.push({
      id: 'drop-splice',
      kind: 'splice',
      location: 'drop',
      count: 2,
      lossDb: 0.05,
      source: 'Editable classroom assumption',
    });
    expect(evaluated(scenario).byMechanism.splice).toBeCloseTo(0.7, 12);
  });

  it('adds one traversed loss per cascaded splitter rather than multiplying branches', () => {
    const scenario = fixture();
    scenario.splitters[0].ratio = 4;
    scenario.splitters[0].lossDb = 7.2;
    scenario.splitters.push({
      id: 'nap-splitter',
      location: 'nap',
      ratio: 8,
      lossDb: 10.5,
      source: 'Editable classroom assumption',
    });
    const result = evaluated(scenario);
    expect(result.byMechanism.splitter).toBeCloseTo(17.7, 12);
    expect(result.total).toBeCloseTo(22.8, 12);
  });

  it('does not add enclosure, NAP, rosette or ONT existence penalties', () => {
    const scenario = fixture();
    const before = evaluated(scenario).total;
    scenario.connections[0].location = 'nap';
    scenario.connections[1].location = 'home';
    expect(evaluated(scenario).total).toBe(before);
    expect(calculate({ ...scenario, ontLossDb: 0.5 }).valid).toBe(false);
  });

  it('rejects reused physical record identifiers across mechanisms', () => {
    const scenario = fixture();
    scenario.splitters[0].id = scenario.connections[0].id;
    expect(calculate(scenario).valid).toBe(false);
  });
});

describe('GPON interval and reserve checks', () => {
  const lossOnly = (lossDb: number, reserve = 0): Scenario => {
    const scenario = fixture();
    scenario.fibres.forEach((fibre) => {
      fibre.lengthKm = 0;
    });
    scenario.connections = [];
    scenario.splitters[0].lossDb = lossDb;
    scenario.reserve = reserve;
    return scenario;
  };

  it('accepts the exact minimum without confusing reserve with physical loss', () => {
    expect(evaluated(lossOnly(13, 3)).status).toBe('sufficient');
    expect(evaluated(lossOnly(12, 3)).status).toBe('too-low');
  });

  it('accepts the exact maximum with zero reserve', () => {
    expect(evaluated(lossOnly(28)).status).toBe('sufficient');
    expect(evaluated(lossOnly(28)).margin).toBe(0);
  });

  it('distinguishes reserve shortfall from excessive physical loss', () => {
    expect(evaluated(lossOnly(26, 3)).status).toBe('reserve-low');
    expect(evaluated(lossOnly(29, 3)).status).toBe('too-high');
  });

  it('validates C+ against its separate 17–32 dB interval', () => {
    const scenario = lossOnly(16);
    Object.assign(scenario, {
      opticalClass: 'C+',
      minBudget: 17,
      maxBudget: 32,
      power: presetPower('C+'),
    });
    expect(evaluated(scenario).status).toBe('too-low');
    scenario.splitters[0].lossDb = 32;
    expect(evaluated(scenario).status).toBe('sufficient');
  });

  it('rejects class labels with silently altered normative limits', () => {
    expect(calculate({ ...fixture(), maxBudget: 30 }).valid).toBe(false);
    expect(calculate({ ...fixture(), minBudget: 0 }).valid).toBe(false);
  });

  it('accepts explicit custom planning limits but rejects inverted bounds', () => {
    const scenario = { ...fixture(), opticalClass: 'custom' as const, minBudget: 0, maxBudget: 24 };
    expect(evaluated(scenario).status).toBe('reserve-low');
    expect(calculate({ ...scenario, minBudget: 25 }).valid).toBe(false);
  });

  it('selects different attenuation at upstream 1310 nm', () => {
    const scenario = fixture();
    scenario.direction = 'upstream';
    scenario.wavelength = 1310;
    expect(evaluated(scenario).byMechanism.fibre).toBeCloseTo(4, 12);
    expect(evaluated(scenario).total).toBeCloseTo(22.6, 12);
  });

  it('rejects direction/wavelength mismatches and 1550 nm GPON certification', () => {
    expect(calculate({ ...fixture(), wavelength: 1310 }).valid).toBe(false);
    expect(calculate({ ...fixture(), wavelength: 1550 }).valid).toBe(false);
    expect(calculate({ ...fixture(), direction: 'upstream', wavelength: 1490 }).valid).toBe(false);
  });
});

describe('input boundaries and JSON import', () => {
  it.each([null, undefined, {}, [], '22', Number.NaN])('rejects insufficient input %s', (value) => {
    expect(calculate(value).valid).toBe(false);
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY, null, '8'])(
    'rejects invalid fibre lengths %s',
    (value) => {
      const scenario = fixture();
      Object.assign(scenario.fibres[0], { lengthKm: value });
      expect(calculate(scenario).valid).toBe(false);
    },
  );

  it('rejects fractional counts, negative losses, excessive arrays and unsupported ratios', () => {
    const scenario = fixture();
    scenario.connections[0].count = 1.5;
    expect(calculate(scenario).valid).toBe(false);
    scenario.connections[0].count = 1;
    scenario.connections[0].lossDb = -0.1;
    expect(calculate(scenario).valid).toBe(false);
    expect(calculate({ ...fixture(), splitters: [] }).valid).toBe(false);
    expect(
      calculate({
        ...fixture(),
        splitters: Array.from({ length: 3 }, (_, index) => ({
          ...fixture().splitters[0],
          id: `s-${index}`,
        })),
      }).valid,
    ).toBe(false);
    expect(
      calculate({ ...fixture(), splitters: [{ ...fixture().splitters[0], ratio: 3 }] }).valid,
    ).toBe(false);
  });

  it('accepts zero counts, zero lengths and zero reserve without coercion', () => {
    const scenario = fixture();
    scenario.fibres[0].lengthKm = 0;
    scenario.connections[0].count = 0;
    scenario.reserve = 0;
    expect(scenarioSchema.safeParse(scenario).success).toBe(true);
  });

  it('validates roundtrip JSON and rejects malformed/versioned/unknown payloads', () => {
    expect(parseScenarioJson(JSON.stringify(fixture()))).toEqual(fixture());
    expect(() => parseScenarioJson('{')).toThrow();
    expect(() => parseScenarioJson(JSON.stringify({ ...fixture(), version: 2 }))).toThrow();
    expect(() => parseScenarioJson(JSON.stringify({ ...fixture(), extra: true }))).toThrow();
  });

  it('rejects prototype pollution keys and oversized JSON before import', () => {
    const json = JSON.stringify(fixture()).replace(
      '"version":1',
      '"__proto__":{"polluted":true},"version":1',
    );
    expect(() => parseScenarioJson(json)).toThrow();
    expect(() => parseScenarioJson(' '.repeat(128 * 1024 + 1))).toThrow();
    expect(Object.prototype).not.toHaveProperty('polluted');
  });
});

describe('scenario comparisons', () => {
  it('returns loss and margin deltas from independent calculations', () => {
    const before = fixture();
    const after = fixture();
    after.fibres[0].lengthKm += 2;
    const comparison = compareScenarios(before, after);
    expect(comparison.valid).toBe(true);
    if (comparison.valid) {
      expect(comparison.lossDelta).toBeCloseTo(0.7, 12);
      expect(comparison.marginDelta).toBeCloseTo(-0.7, 12);
    }
    expect(before.fibres[0].lengthKm).toBe(8);
  });

  it('does not compare invalid scenarios as if they had zero loss', () => {
    expect(compareScenarios(fixture(), null).valid).toBe(false);
  });
});

describe('visual topology import contract', () => {
  it('rejects a splitter at a location the fixed scene cannot represent', () => {
    const scenario = structuredClone(DEFAULT_SCENARIO);
    scenario.splitters[0]!.location = 'home';
    expect(calculate(scenario).valid).toBe(false);
  });
});
