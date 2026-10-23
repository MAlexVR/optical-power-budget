import { z } from 'zod';

export const LOCATIONS = [
  'central',
  'feeder',
  'closure',
  'distribution',
  'nap',
  'drop',
  'home',
] as const;

export type Location = (typeof LOCATIONS)[number];

const nonnegative = (maximum: number) => z.number().finite().min(0).max(maximum);
const recordBase = {
  id: z.string().trim().min(1).max(80),
  location: z.enum(LOCATIONS),
  source: z.string().trim().min(1).max(500),
};

const fibreSchema = z.strictObject({
  ...recordBase,
  lengthKm: nonnegative(1_000),
  attenuation: z.strictObject({
    '1310': nonnegative(20),
    '1490': nonnegative(20),
    '1550': nonnegative(20),
  }),
});

const connectionSchema = z.strictObject({
  ...recordBase,
  kind: z.enum(['connector', 'splice']),
  count: nonnegative(100_000).int(),
  lossDb: nonnegative(100),
});

const splitterSchema = z.strictObject({
  ...recordBase,
  ratio: z.union([
    z.literal(2),
    z.literal(4),
    z.literal(8),
    z.literal(16),
    z.literal(32),
    z.literal(64),
  ]),
  lossDb: nonnegative(100),
});

/** Loss intervals are ODN limits, not a substitute for transceiver qualification. */
export const OPTICAL_CLASSES = {
  'B+': {
    min: 13,
    max: 28,
    source: 'ITU-T G.984.2 (08/2019), Anexo A, Tabla A.2, p. 27',
  },
  'C+': {
    min: 17,
    max: 32,
    source: 'ITU-T G.984.2 (08/2019), Apéndice V, Tabla V.3, p. 39 (informativo)',
  },
} as const;

export const scenarioSchema = z
  .strictObject({
    version: z.literal(1),
    name: z.string().trim().min(1).max(120),
    direction: z.enum(['downstream', 'upstream']),
    wavelength: z.union([z.literal(1310), z.literal(1490), z.literal(1550)]),
    opticalClass: z.enum(['B+', 'C+', 'custom']),
    minBudget: nonnegative(100),
    maxBudget: nonnegative(100),
    reserve: nonnegative(100),
    fibres: z.array(fibreSchema).min(1).max(100),
    connections: z.array(connectionSchema).max(200),
    splitters: z.array(splitterSchema).min(1).max(2),
  })
  .superRefine((scenario, context) => {
    scenario.splitters.forEach((splitter, index) => {
      const expected = index === 0 ? 'closure' : 'nap';
      if (splitter.location !== expected) {
        context.addIssue({
          code: 'custom',
          path: ['splitters', index, 'location'],
          message: `Esta escena requiere la etapa de splitter ${index + 1} en ${expected}.`,
        });
      }
    });
    if (scenario.minBudget > scenario.maxBudget) {
      context.addIssue({
        code: 'custom',
        path: ['minBudget'],
        message: 'La pérdida mínima no debe superar la máxima.',
      });
    }

    const expectedWavelength = scenario.direction === 'downstream' ? 1490 : 1310;
    if (scenario.wavelength !== expectedWavelength) {
      context.addIssue({
        code: 'custom',
        path: ['wavelength'],
        message: `Este modelo GPON requiere ${expectedWavelength} nm para el sentido ${scenario.direction}; la superposición de 1550 nm no se evalúa.`,
      });
    }

    if (scenario.opticalClass !== 'custom') {
      const limits = OPTICAL_CLASSES[scenario.opticalClass];
      if (scenario.minBudget !== limits.min || scenario.maxBudget !== limits.max) {
        context.addIssue({
          code: 'custom',
          path: ['opticalClass'],
          message: `${scenario.opticalClass} requiere ${limits.min}–${limits.max} dB. Usa «personalizado» para otros límites de planificación del equipo.`,
        });
      }
    }

    const identifiers = new Set<string>();
    for (const category of ['fibres', 'connections', 'splitters'] as const) {
      scenario[category].forEach((record, index) => {
        if (identifiers.has(record.id)) {
          context.addIssue({
            code: 'custom',
            path: [category, index, 'id'],
            message: 'Cada registro físico debe tener un identificador único.',
          });
        }
        identifiers.add(record.id);
      });
    }
  });

export type Scenario = z.infer<typeof scenarioSchema>;
export type Mechanism = 'fibre' | 'connector' | 'splice' | 'splitter';
export type PlanningStatus = 'sufficient' | 'reserve-low' | 'too-high' | 'too-low';

export type InvalidCalculation = { valid: false; errors: string[] };
export type ValidCalculation = {
  valid: true;
  total: number;
  margin: number;
  status: PlanningStatus;
  byMechanism: Record<Mechanism, number>;
  byLocation: Record<Location, number>;
  distanceKm: number;
};
export type Calculation = InvalidCalculation | ValidCalculation;

const classroomSource = 'Supuesto ilustrativo de aula';
const classroomAttenuation = () => ({ '1310': 0.4, '1490': 0.35, '1550': 0.25 });

/** Classroom worked example (22.10 dB, 2.90 dB margin): not a field measurement or component guarantee. */
export const DEFAULT_SCENARIO: Scenario = {
  version: 1,
  name: 'Ejercicio de ejemplo',
  direction: 'downstream',
  wavelength: 1490,
  opticalClass: 'B+',
  minBudget: 13,
  maxBudget: 28,
  reserve: 3,
  fibres: [
    {
      id: 'feeder-fibre',
      location: 'feeder',
      lengthKm: 8,
      attenuation: classroomAttenuation(),
      source: classroomSource,
    },
    {
      id: 'distribution-fibre',
      location: 'distribution',
      lengthKm: 1.8,
      attenuation: classroomAttenuation(),
      source: classroomSource,
    },
    {
      id: 'drop-fibre',
      location: 'drop',
      lengthKm: 0.15,
      attenuation: classroomAttenuation(),
      source: classroomSource,
    },
    {
      id: 'indoor-fibre',
      location: 'home',
      lengthKm: 0.05,
      attenuation: classroomAttenuation(),
      source: classroomSource,
    },
  ],
  connections: [
    {
      id: 'odf-connector-pair',
      location: 'central',
      kind: 'connector',
      count: 1,
      lossDb: 0.5,
      source: classroomSource,
    },
    {
      id: 'home-connector-pair',
      location: 'home',
      kind: 'connector',
      count: 1,
      lossDb: 0.5,
      source: classroomSource,
    },
    {
      id: 'closure-splices',
      location: 'closure',
      kind: 'splice',
      count: 6,
      lossDb: 0.1,
      source: classroomSource,
    },
  ],
  splitters: [
    { id: 'closure-splitter', location: 'closure', ratio: 32, lossDb: 17, source: classroomSource },
  ],
};

const COMPARISON_EPSILON = 1e-9;
const normalizeZero = (value: number) => (Math.abs(value) < COMPARISON_EPSILON ? 0 : value);

/** A ledger entry is accumulated once into two views; enclosures add no penalty. */
export function calculate(input: unknown): Calculation {
  const parsed = scenarioSchema.safeParse(input);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map(
        (issue) => `${issue.path.join('.') || 'scenario'}: ${issue.message}`,
      ),
    };
  }

  const scenario = parsed.data;
  const byMechanism: Record<Mechanism, number> = { fibre: 0, connector: 0, splice: 0, splitter: 0 };
  const byLocation: Record<Location, number> = {
    central: 0,
    feeder: 0,
    closure: 0,
    distribution: 0,
    nap: 0,
    drop: 0,
    home: 0,
  };
  const add = (mechanism: Mechanism, location: Location, loss: number) => {
    byMechanism[mechanism] += loss;
    byLocation[location] += loss;
  };

  let distanceKm = 0;
  for (const fibre of scenario.fibres) {
    distanceKm += fibre.lengthKm;
    add(
      'fibre',
      fibre.location,
      fibre.lengthKm *
        fibre.attenuation[String(scenario.wavelength) as keyof typeof fibre.attenuation],
    );
  }
  for (const connection of scenario.connections) {
    add(connection.kind, connection.location, connection.count * connection.lossDb);
  }
  for (const splitter of scenario.splitters) {
    add('splitter', splitter.location, splitter.lossDb);
  }

  const total = Object.values(byMechanism).reduce((sum, loss) => sum + loss, 0);
  const margin = normalizeZero(scenario.maxBudget - total - scenario.reserve);
  let status: PlanningStatus = 'sufficient';
  if (total < scenario.minBudget - COMPARISON_EPSILON) status = 'too-low';
  else if (total > scenario.maxBudget + COMPARISON_EPSILON) status = 'too-high';
  else if (margin < 0) status = 'reserve-low';

  return { valid: true, total, margin, status, byMechanism, byLocation, distanceKm };
}

export type ScenarioComparison =
  | InvalidCalculation
  | {
      valid: true;
      a: ValidCalculation;
      b: ValidCalculation;
      lossDelta: number;
      marginDelta: number;
    };

/** Deltas are scenario B minus scenario A; invalid scenarios never become zero. */
export function compareScenarios(a: unknown, b: unknown): ScenarioComparison {
  const first = calculate(a);
  const second = calculate(b);
  if (!first.valid || !second.valid) {
    return {
      valid: false,
      errors: [
        ...(!first.valid ? first.errors.map((error) => `A: ${error}`) : []),
        ...(!second.valid ? second.errors.map((error) => `B: ${error}`) : []),
      ],
    };
  }
  return {
    valid: true,
    a: first,
    b: second,
    lossDelta: normalizeZero(second.total - first.total),
    marginDelta: normalizeZero(second.margin - first.margin),
  };
}

export const MAX_SCENARIO_JSON_BYTES = 128 * 1024;
const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

/** Imported data is parsed as data only, bounded, and validated before storage. */
export function parseScenarioJson(text: string): Scenario {
  if (new TextEncoder().encode(text).byteLength > MAX_SCENARIO_JSON_BYTES) {
    throw new Error('Scenario JSON exceeds the 128 KiB limit.');
  }
  let value: unknown;
  try {
    value = JSON.parse(text, (key: string, item: unknown) => {
      if (FORBIDDEN_KEYS.has(key)) throw new Error('Unsafe property name.');
      return item;
    });
  } catch {
    throw new Error('Scenario JSON is malformed or contains unsafe property names.');
  }
  const parsed = scenarioSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(
      `Invalid scenario: ${parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`,
    );
  }
  return parsed.data;
}
