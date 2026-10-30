import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO, calculate } from '@/domain/optical-budget';
import { createEmptyDraft } from './empty-draft';
import { describeIssues } from './friendly-errors';

const issuesOf = (scenario: unknown) => {
  const result = calculate(scenario);
  if (result.valid) throw new Error('expected an invalid scenario');
  return result.issues;
};

describe('describeIssues', () => {
  it('explains an emptied form in plain Spanish instead of raw validation text', () => {
    const draft = createEmptyDraft(DEFAULT_SCENARIO);
    const lines = describeIssues(issuesOf(draft), draft);
    expect(lines).toContain('Escribe el nombre del proyecto.');
    expect(lines).toContain('Reserva de ingeniería: escribe un valor en dB (puede ser 0).');
    const feeder = lines.find((line) => line.startsWith('Cable feeder:'))!;
    expect(feeder).toContain('escribe la longitud en km');
    expect(feeder).toContain('escribe la fuente o el supuesto de los valores');
    expect(feeder).toContain('escribe la atenuación a 1490 nm en dB/km');
    expect(lines.length).toBeLessThanOrEqual(8);
    for (const line of lines) expect(line).not.toMatch(/Too small|Invalid input|NaN|expected/);
  });

  it('names the place of each fibre, connection and splitter problem', () => {
    const scenario = structuredClone(DEFAULT_SCENARIO);
    scenario.fibres[0].lengthKm = Number.NaN;
    scenario.connections[2].count = Number.NaN;
    scenario.splitters[0].lossDb = Number.NaN;
    const lines = describeIssues(issuesOf(scenario), scenario);
    expect(lines.find((line) => line.startsWith('Cable feeder:'))).toBe(
      'Cable feeder: escribe la longitud en km.',
    );
    expect(lines).toContain('Empalme de fusión · Cierre de empalme: escribe la cantidad.');
    expect(lines).toContain('Splitter · etapa 1: escribe la pérdida del splitter en dB.');
  });

  it('explains ranges and power values and never repeats a sentence', () => {
    const scenario = structuredClone(DEFAULT_SCENARIO);
    scenario.opticalClass = 'custom';
    scenario.power!.olt.rxSensitivity = Number.NaN;
    scenario.reserve = -1;
    const lines = describeIssues(issuesOf(scenario), scenario);
    expect(lines).toContain(
      'Potencias de los transceptores (OLT): escribe sensibilidad del receptor (dBm).',
    );
    expect(
      lines.some(
        (line) => line.startsWith('Reserva de ingeniería:') && line.includes('menor que 0'),
      ),
    ).toBe(true);
    expect(new Set(lines).size).toBe(lines.length);
  });
});
