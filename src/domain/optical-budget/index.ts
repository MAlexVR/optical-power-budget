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
  D: {
    min: 20,
    max: 35,
    source: 'ITU-T G.984.2 (08/2019), Apéndice V, Tabla V.4, p. 40 (informativo)',
  },
} as const;

const dbm = z.number().finite().min(-60).max(30);
const penalty = z.number().finite().min(0).max(10);

/** Transceiver power parameters in dBm (absolute power); losses and penalties stay in dB. */
const powerSchema = z.strictObject({
  olt: z.strictObject({
    txMin: dbm,
    txMax: dbm,
    rxSensitivity: dbm,
    rxOverload: dbm,
  }),
  onu: z.strictObject({
    txMin: dbm,
    txMax: dbm,
    rxSensitivity: dbm,
    rxOverload: dbm,
  }),
  pathPenalty: z.strictObject({ downstream: penalty, upstream: penalty }),
});
export type PowerParameters = z.infer<typeof powerSchema>;

const reading = z.strictObject({ tx: dbm.optional(), rx: dbm.optional() });
const measuredSchema = z.strictObject({
  olt: reading,
  onu: reading,
  /** Combined reading accuracy in dB (about 3 dB for DDM/OMCI, about 0.5 dB for a power meter). */
  uncertainty: z.number().finite().min(0).max(10),
});
export type MeasuredReadings = z.infer<typeof measuredSchema>;

/**
 * Mean launched power, receiver sensitivity/overload and optical path penalty at 2.488 Gbit/s
 * downstream (1490 nm, OLT to ONU) and 1.244 Gbit/s upstream (1310 nm, ONU to OLT). Sensitivity is
 * specified at the receiver reference point and the path penalty is allocated separately.
 */
export const POWER_PRESETS: Record<'B+' | 'C+' | 'D', PowerParameters & { source: string }> = {
  'B+': {
    olt: { txMin: 1.5, txMax: 5, rxSensitivity: -28, rxOverload: -8 },
    onu: { txMin: 0.5, txMax: 5, rxSensitivity: -27, rxOverload: -8 },
    pathPenalty: { downstream: 0.5, upstream: 0.5 },
    source: 'ITU-T G.984.2 (08/2019), Anexo A, Tabla A.1, p. 27',
  },
  'C+': {
    olt: { txMin: 3, txMax: 7, rxSensitivity: -32, rxOverload: -12 },
    onu: { txMin: 0.5, txMax: 5, rxSensitivity: -30, rxOverload: -8 },
    pathPenalty: { downstream: 1, upstream: 0.5 },
    source: 'ITU-T G.984.2 (08/2019), Apéndice V, Tabla V.1, p. 38 (informativo)',
  },
  D: {
    olt: { txMin: 6, txMax: 10, rxSensitivity: -35, rxOverload: -15 },
    onu: { txMin: 0.5, txMax: 5, rxSensitivity: -30, rxOverload: -8 },
    pathPenalty: { downstream: 1, upstream: 0.5 },
    source: 'ITU-T G.984.2 (08/2019), Apéndice V, Tabla V.2, p. 39 (informativo)',
  },
};

/** A fresh editable copy of the preset values (without the source note). */
export function presetPower(opticalClass: 'B+' | 'C+' | 'D'): PowerParameters {
  const { source: _source, ...values } = POWER_PRESETS[opticalClass];
  void _source;
  return structuredClone(values);
}

const samePower = (a: PowerParameters, b: PowerParameters) =>
  (['olt', 'onu'] as const).every((side) =>
    (['txMin', 'txMax', 'rxSensitivity', 'rxOverload'] as const).every(
      (key) => a[side][key] === b[side][key],
    ),
  ) &&
  a.pathPenalty.downstream === b.pathPenalty.downstream &&
  a.pathPenalty.upstream === b.pathPenalty.upstream;

export const scenarioSchema = z
  .strictObject({
    version: z.literal(1),
    name: z.string().trim().min(1).max(120),
    direction: z.enum(['downstream', 'upstream']),
    wavelength: z.union([z.literal(1310), z.literal(1490), z.literal(1550)]),
    opticalClass: z.enum(['B+', 'C+', 'D', 'custom']),
    minBudget: nonnegative(100),
    maxBudget: nonnegative(100),
    reserve: nonnegative(100),
    fibres: z.array(fibreSchema).min(1).max(100),
    connections: z.array(connectionSchema).max(200),
    splitters: z.array(splitterSchema).min(1).max(2),
    power: powerSchema.optional(),
    /** Which result the UI foregrounds; every available mode is always computed. */
    linkMode: z.enum(['conservative', 'nominal', 'measured']).optional(),
    /** Typical (datasheet or field) transmit power; must lie inside the guaranteed range. */
    nominal: z.strictObject({ oltTx: dbm, onuTx: dbm }).optional(),
    /** Readings from a power meter, OLT/ONU diagnostics (DDM/OMCI) of an existing link. */
    measured: measuredSchema.optional(),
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

    if (scenario.power) {
      const { olt, onu } = scenario.power;
      for (const [equipment, values] of [
        ['olt', olt],
        ['onu', onu],
      ] as const) {
        if (values.txMin > values.txMax) {
          context.addIssue({
            code: 'custom',
            path: ['power', equipment, 'txMin'],
            message: 'La potencia de transmisión mínima no debe superar la máxima.',
          });
        }
        if (values.rxSensitivity >= values.rxOverload) {
          context.addIssue({
            code: 'custom',
            path: ['power', equipment, 'rxSensitivity'],
            message: 'La sensibilidad del receptor debe ser menor que su nivel de sobrecarga.',
          });
        }
      }
      if (scenario.opticalClass !== 'custom') {
        const { source: _source, ...preset } = POWER_PRESETS[scenario.opticalClass];
        void _source;
        if (!samePower(scenario.power, preset)) {
          context.addIssue({
            code: 'custom',
            path: ['power'],
            message: `${scenario.opticalClass} requiere las potencias de la Tabla de la UIT-T G.984.2. Usa «personalizado» para otros transceptores.`,
          });
        }
      }
    }

    if (scenario.nominal) {
      const resolvedRange =
        scenario.power ??
        (scenario.opticalClass === 'custom' ? null : presetPower(scenario.opticalClass));
      if (resolvedRange) {
        for (const [equipment, value, range] of [
          ['oltTx', scenario.nominal.oltTx, resolvedRange.olt],
          ['onuTx', scenario.nominal.onuTx, resolvedRange.onu],
        ] as const) {
          if (value < range.txMin || value > range.txMax) {
            context.addIssue({
              code: 'custom',
              path: ['nominal', equipment],
              message: `La potencia nominal debe estar dentro del intervalo garantizado ${range.txMin}…${range.txMax} dBm.`,
            });
          }
        }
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

/** One validation problem with its location, so the UI can explain it in plain words. */
export type ScenarioIssue = {
  path: (string | number)[];
  code: string;
  message: string;
  minimum?: number;
  maximum?: number;
  origin?: string;
};
export type InvalidCalculation = { valid: false; errors: string[]; issues: ScenarioIssue[] };

const toIssues = (error: { issues: readonly unknown[] }): ScenarioIssue[] =>
  (error.issues as Array<Record<string, unknown>>).map((issue) => ({
    path: (issue.path as (string | number)[]).map((part) =>
      typeof part === 'number' ? part : String(part),
    ),
    code: String(issue.code),
    message: String(issue.message),
    ...(typeof issue.minimum === 'number' ? { minimum: issue.minimum } : {}),
    ...(typeof issue.maximum === 'number' ? { maximum: issue.maximum } : {}),
    ...(typeof issue.origin === 'string' ? { origin: issue.origin } : {}),
  }));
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
  power: presetPower('B+'),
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
      issues: toIssues(parsed.error),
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
      issues: [...(!first.valid ? first.issues : []), ...(!second.valid ? second.issues : [])],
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

export type LinkStatus = 'ok' | 'reserve-low' | 'below-sensitivity' | 'overload';

export type LinkDirection = {
  direction: 'downstream' | 'upstream';
  wavelength: 1490 | 1310;
  /** Physical loss at this wavelength over the same records (dB). */
  loss: number;
  txMin: number;
  txMax: number;
  /** Received power with the minimum and maximum transmit power (dBm). */
  prxMin: number;
  prxMax: number;
  sensitivity: number;
  overload: number;
  penalty: number;
  /** Worst-case power above sensitivity + path penalty, minus the engineering reserve (dB). */
  margin: number;
  status: LinkStatus;
};

export type LinkCalculation =
  | InvalidCalculation
  | { valid: true; available: false }
  | {
      valid: true;
      available: true;
      source: 'scenario' | 'class-preset';
      power: PowerParameters;
      downstream: LinkDirection;
      upstream: LinkDirection;
      ok: boolean;
      /** Typical transmit power instead of the guaranteed minimum (only when provided). */
      nominal?: { downstream: LinkDirection; upstream: LinkDirection };
      /** Readings of an existing link compared with the calculated loss (only when provided). */
      measured?: {
        uncertainty: number;
        downstream?: MeasuredDirection;
        upstream?: MeasuredDirection;
      };
    };

type LinkCalculationMeasured = {
  uncertainty: number;
  downstream?: MeasuredDirection;
  upstream?: MeasuredDirection;
};

export type MeasuredVerdict = 'consistent' | 'higher' | 'lower';
export type MeasuredDirection = {
  direction: 'downstream' | 'upstream';
  tx?: number;
  rx?: number;
  /** Tx − Rx when both readings exist (dB). */
  measuredLoss?: number;
  calculatedLoss: number;
  /** measuredLoss − calculatedLoss (dB). */
  delta?: number;
  /** Outside the reading uncertainty the measured loss is higher/lower than calculated. */
  verdict?: MeasuredVerdict;
  /** The measured receive level against sensitivity (+ path penalty) and overload. */
  rxStatus?: 'ok' | 'below-sensitivity' | 'overload';
};

const WAVELENGTH = { downstream: 1490, upstream: 1310 } as const;

function lossAt(scenario: Scenario, wavelength: 1490 | 1310): number {
  const key = String(wavelength) as '1490' | '1310';
  let loss = 0;
  for (const fibre of scenario.fibres) loss += fibre.lengthKm * fibre.attenuation[key];
  for (const connection of scenario.connections) loss += connection.count * connection.lossDb;
  for (const splitter of scenario.splitters) loss += splitter.lossDb;
  return loss;
}

function resolvePower(
  scenario: Scenario,
): { power: PowerParameters; source: 'scenario' | 'class-preset' } | null {
  if (scenario.power) return { power: scenario.power, source: 'scenario' };
  if (scenario.opticalClass === 'custom') return null;
  return { power: presetPower(scenario.opticalClass), source: 'class-preset' };
}

function evaluate(
  direction: 'downstream' | 'upstream',
  loss: number,
  power: PowerParameters,
  reserve: number,
): LinkDirection {
  const tx = direction === 'downstream' ? power.olt : power.onu;
  const rx = direction === 'downstream' ? power.onu : power.olt;
  const penalty = power.pathPenalty[direction];
  const prxMin = tx.txMin - loss;
  const prxMax = tx.txMax - loss;
  const headroom = prxMin - rx.rxSensitivity - penalty;
  const margin = normalizeZero(headroom - reserve);
  let status: LinkStatus = 'ok';
  if (headroom < -COMPARISON_EPSILON) status = 'below-sensitivity';
  else if (prxMax > rx.rxOverload + COMPARISON_EPSILON) status = 'overload';
  else if (margin < 0) status = 'reserve-low';
  return {
    direction,
    wavelength: WAVELENGTH[direction],
    loss,
    txMin: tx.txMin,
    txMax: tx.txMax,
    prxMin,
    prxMax,
    sensitivity: rx.rxSensitivity,
    overload: rx.rxOverload,
    penalty,
    margin,
    status,
  };
}

/**
 * Both PON directions over the same physical records: downstream uses the 1490 nm attenuation
 * and the OLT transmitter, upstream the 1310 nm attenuation and the ONU transmitter. The result
 * is absolute received power in dBm, checked against sensitivity (plus path penalty) and overload.
 */
export function calculateLink(input: unknown): LinkCalculation {
  const parsed = scenarioSchema.safeParse(input);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map(
        (issue) => `${issue.path.join('.') || 'scenario'}: ${issue.message}`,
      ),
      issues: toIssues(parsed.error),
    };
  }
  const scenario = parsed.data;
  const resolved = resolvePower(scenario);
  if (!resolved) return { valid: true, available: false };
  const lossDown = lossAt(scenario, 1490);
  const lossUp = lossAt(scenario, 1310);
  const downstream = evaluate('downstream', lossDown, resolved.power, scenario.reserve);
  const upstream = evaluate('upstream', lossUp, resolved.power, scenario.reserve);

  let nominal: { downstream: LinkDirection; upstream: LinkDirection } | undefined;
  if (scenario.nominal) {
    const { oltTx, onuTx } = scenario.nominal;
    const typical: PowerParameters = {
      ...resolved.power,
      olt: { ...resolved.power.olt, txMin: oltTx, txMax: oltTx },
      onu: { ...resolved.power.onu, txMin: onuTx, txMax: onuTx },
    };
    nominal = {
      downstream: evaluate('downstream', lossDown, typical, scenario.reserve),
      upstream: evaluate('upstream', lossUp, typical, scenario.reserve),
    };
  }

  let measured: LinkCalculationMeasured | undefined;
  if (scenario.measured) {
    const { olt, onu, uncertainty } = scenario.measured;
    const direction = (
      name: 'downstream' | 'upstream',
      tx: number | undefined,
      rx: number | undefined,
      calculatedLoss: number,
    ): MeasuredDirection | undefined => {
      if (tx === undefined && rx === undefined) return undefined;
      const receiver = name === 'downstream' ? resolved.power.onu : resolved.power.olt;
      const result: MeasuredDirection = { direction: name, tx, rx, calculatedLoss };
      if (tx !== undefined && rx !== undefined) {
        result.measuredLoss = tx - rx;
        result.delta = normalizeZero(result.measuredLoss - calculatedLoss);
        result.verdict =
          Math.abs(result.delta) <= uncertainty + COMPARISON_EPSILON
            ? 'consistent'
            : result.delta > 0
              ? 'higher'
              : 'lower';
      }
      if (rx !== undefined) {
        const required = receiver.rxSensitivity + resolved.power.pathPenalty[name];
        if (rx < required - COMPARISON_EPSILON) result.rxStatus = 'below-sensitivity';
        else if (rx > receiver.rxOverload + COMPARISON_EPSILON) result.rxStatus = 'overload';
        else result.rxStatus = 'ok';
      }
      return result;
    };
    measured = {
      uncertainty,
      downstream: direction('downstream', olt.tx, onu.rx, lossDown),
      upstream: direction('upstream', onu.tx, olt.rx, lossUp),
    };
  }

  return {
    valid: true,
    available: true,
    source: resolved.source,
    power: resolved.power,
    downstream,
    upstream,
    ok: downstream.status === 'ok' && upstream.status === 'ok',
    ...(nominal ? { nominal } : {}),
    ...(measured ? { measured } : {}),
  };
}

export type ProfileStep = {
  location: Location;
  /** Loss accumulated in this location at the direction's wavelength (dB). */
  loss: number;
  /** Power leaving this location with the minimum and maximum transmit power (dBm). */
  minLevel: number;
  maxLevel: number;
};
export type DirectionProfile = {
  start: { min: number; max: number };
  steps: ProfileStep[];
};

/** Power level after each location, in travel order, for a power-level (waterfall) diagram. */
export function powerProfile(
  input: unknown,
): { downstream: DirectionProfile; upstream: DirectionProfile } | null {
  const parsed = scenarioSchema.safeParse(input);
  if (!parsed.success) return null;
  const scenario = parsed.data;
  const resolved = resolvePower(scenario);
  if (!resolved) return null;
  const build = (direction: 'downstream' | 'upstream'): DirectionProfile => {
    const wavelength = String(WAVELENGTH[direction]) as '1490' | '1310';
    const tx = direction === 'downstream' ? resolved.power.olt : resolved.power.onu;
    const order = direction === 'downstream' ? [...LOCATIONS] : [...LOCATIONS].reverse();
    let min = tx.txMin;
    let max = tx.txMax;
    const steps = order.map((location): ProfileStep => {
      let loss = 0;
      for (const fibre of scenario.fibres)
        if (fibre.location === location) loss += fibre.lengthKm * fibre.attenuation[wavelength];
      for (const connection of scenario.connections)
        if (connection.location === location) loss += connection.count * connection.lossDb;
      for (const splitter of scenario.splitters)
        if (splitter.location === location) loss += splitter.lossDb;
      min -= loss;
      max -= loss;
      return { location, loss, minLevel: min, maxLevel: max };
    });
    return { start: { min: tx.txMin, max: tx.txMax }, steps };
  };
  return { downstream: build('downstream'), upstream: build('upstream') };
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
