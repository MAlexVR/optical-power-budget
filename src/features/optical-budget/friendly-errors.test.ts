import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO, calculate } from '@/domain/optical-budget';
import { createEmptyDraft } from './empty-draft';
import { describeIssues, type IssueGroup } from './friendly-errors';

const issuesOf = (scenario: unknown) => {
  const result = calculate(scenario);
  if (result.valid) throw new Error('expected an invalid scenario');
  return result.issues;
};
const group = (groups: IssueGroup[], section: string) => groups.find((g) => g.section === section)!;
const place = (groups: IssueGroup[], section: string, name: string) =>
  group(groups, section).entries.find((entry) => entry.place === name)!;

describe('describeIssues', () => {
  it('groups an emptied form by form section and place, with one bullet per missing value', () => {
    const draft = createEmptyDraft(DEFAULT_SCENARIO);
    const groups = describeIssues(issuesOf(draft), draft);
    expect(groups.map((g) => g.section)).toEqual(
      ['general', 'fibres', 'connections', 'splitters'].filter((s) =>
        groups.some((g) => g.section === s),
      ),
    );
    expect(group(groups, 'general').entries.map((e) => e.place)).toEqual([
      'Nombre del proyecto',
      'Reserva de ingeniería',
    ]);
    expect(place(groups, 'general', 'Nombre del proyecto').actions).toEqual([
      'Escribe el nombre del proyecto',
    ]);
    // The numbers match the numbered sections of the form so learners can find them.
    expect(group(groups, 'fibres').number).toBe(1);
    const feeder = place(groups, 'fibres', 'Cable feeder');
    expect(feeder.actions).toEqual(
      expect.arrayContaining([
        'Escribe la longitud en km',
        'Escribe la fuente o el supuesto de los valores',
        'Escribe la atenuación a 1490 nm en dB/km',
      ]),
    );
    expect(group(groups, 'splitters').number).toBe(3);
    const text = JSON.stringify(groups);
    expect(text).not.toMatch(/Too small|Invalid input|NaN|expected/);
  });

  it('names the place of each fibre, connection and splitter problem', () => {
    const scenario = structuredClone(DEFAULT_SCENARIO);
    scenario.fibres[0].lengthKm = Number.NaN;
    scenario.connections[2].count = Number.NaN;
    scenario.splitters[0].lossDb = Number.NaN;
    const groups = describeIssues(issuesOf(scenario), scenario);
    expect(place(groups, 'fibres', 'Cable feeder').actions).toEqual(['Escribe la longitud en km']);
    expect(group(groups, 'connections').number).toBe(2);
    expect(place(groups, 'connections', 'Empalme de fusión · Cierre de empalme').actions).toEqual([
      'Escribe la cantidad',
    ]);
    expect(place(groups, 'splitters', 'Splitter · etapa 1').actions).toEqual([
      'Escribe la pérdida del splitter en dB',
    ]);
  });

  it('explains power values and ranges and never repeats a bullet', () => {
    const scenario = structuredClone(DEFAULT_SCENARIO);
    scenario.opticalClass = 'custom';
    scenario.power!.olt.rxSensitivity = Number.NaN;
    scenario.reserve = -1;
    const groups = describeIssues(issuesOf(scenario), scenario);
    expect(place(groups, 'power', 'Módulo de la OLT').actions).toEqual([
      'Escribe la sensibilidad del receptor (dBm)',
    ]);
    expect(place(groups, 'general', 'Reserva de ingeniería').actions[0]).toContain('menor que 0');
    for (const g of groups)
      for (const entry of g.entries) expect(new Set(entry.actions).size).toBe(entry.actions.length);
  });
});

describe('describeIssues for a power block that contradicts the class', () => {
  it('names the whole block instead of an empty module', () => {
    const scenario = structuredClone(DEFAULT_SCENARIO);
    scenario.power!.olt.rxSensitivity = -20;
    const groups = describeIssues(issuesOf(scenario), scenario);
    const entries = groups.find((g) => g.section === 'power')!.entries;
    expect(entries.map((entry) => entry.place)).toContain('Potencias de los transceptores');
    expect(JSON.stringify(entries)).not.toContain('Módulo de la "');
  });
});
