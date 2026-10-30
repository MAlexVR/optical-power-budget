import type { MeasuredReadings, Scenario } from '@/domain/optical-budget';

/** Default reading accuracy (dB): about 3 dB when reading the equipment (DDM/OMCI). */
export const DEFAULT_UNCERTAINTY_DB = 3;

type Reading = MeasuredReadings['olt'];

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

function cleanReading(reading: Partial<Reading> | undefined): Reading {
  const clean: Reading = {};
  if (finite(reading?.tx)) clean.tx = reading.tx;
  if (finite(reading?.rx)) clean.rx = reading.rx;
  return clean;
}

const hasReading = (reading: Reading) => reading.tx !== undefined || reading.rx !== undefined;

/**
 * Form inputs for the nominal and measured modes are optional numbers; an empty field becomes
 * NaN in the form state. This drops them so only finite values reach the domain, the storage and
 * the JSON export. `nominal` survives only when both values are finite; `measured` only when at
 * least one reading is set.
 */
export function sanitizeLinkInputs(scenario: Scenario): Scenario {
  const { nominal, measured, ...rest } = scenario;
  const result: Scenario = { ...rest };
  if (nominal && finite(nominal.oltTx) && finite(nominal.onuTx)) {
    result.nominal = { oltTx: nominal.oltTx, onuTx: nominal.onuTx };
  }
  if (measured) {
    const olt = cleanReading(measured.olt);
    const onu = cleanReading(measured.onu);
    if (hasReading(olt) || hasReading(onu)) {
      result.measured = {
        olt,
        onu,
        uncertainty: finite(measured.uncertainty) ? measured.uncertainty : DEFAULT_UNCERTAINTY_DB,
      };
    }
  }
  return result;
}

/** Editor-only defaults so the controlled inputs always have a mode and an accuracy. */
export function withLinkDefaults(scenario: Scenario): Scenario {
  return {
    ...scenario,
    linkMode: scenario.linkMode ?? 'conservative',
    measured: scenario.measured ?? { olt: {}, onu: {}, uncertainty: DEFAULT_UNCERTAINTY_DB },
  };
}
