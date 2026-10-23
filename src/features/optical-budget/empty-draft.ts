import { DEFAULT_SCENARIO, type Scenario } from '@/domain/optical-budget';

/** Invalid editor-only draft. Never save or export before domain validation succeeds. */
export function createEmptyDraft(current: Scenario): Scenario {
  const firstSplitter = current.splitters[0] ?? DEFAULT_SCENARIO.splitters[0];
  return {
    ...current,
    name: '',
    reserve: Number.NaN,
    fibres: current.fibres.map((fibre) => ({
      ...fibre,
      lengthKm: Number.NaN,
      attenuation: { 1310: Number.NaN, 1490: Number.NaN, 1550: Number.NaN },
      source: '',
    })),
    connections: [],
    splitters: [{ ...firstSplitter, location: 'closure', lossDb: Number.NaN, source: '' }],
  };
}
