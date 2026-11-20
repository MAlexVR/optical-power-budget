// @vitest-environment jsdom
import { createRef } from 'react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { calculate, DEFAULT_SCENARIO, presetPower, type Scenario } from '@/domain/optical-budget';
import { apaSources, sources } from '@/features/references/sources';
import Report from '@/features/report/Report';
import {
  ReportInfoError,
  validateReportInfo,
  emptyReportInfo,
  readReportInfo,
  REPORT_INFO_KEY,
  saveReportInfo,
  type ReportInfo,
} from '@/features/report/report-info';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const team = (overrides: Partial<ReportInfo> = {}): ReportInfo => ({
  ...emptyReportInfo(),
  instructor: 'Instructor de prueba',
  program: 'Programa de prueba',
  ficha: '123456',
  members: [
    { id: 'a', name: 'Aprendiz Uno', program: 'Programa A', ficha: '111' },
    { id: 'b', name: 'Aprendiz Dos', program: 'Programa B', ficha: '222' },
  ],
  ...overrides,
});

const renderReport = (info: ReportInfo, scenario = DEFAULT_SCENARIO) =>
  render(
    <Report
      scenario={scenario}
      result={calculate(scenario)}
      info={info}
      generatedAt={new Date('2026-10-23T12:00:00')}
      firstRef={createRef()}
      secondRef={createRef()}
      thirdRef={createRef()}
      fourthRef={createRef()}
    />,
  );

it('persists the team locally, dropping blank learners', () => {
  saveReportInfo({
    ...team(),
    members: [...team().members, { id: 'c', name: '   ', program: '', ficha: '' }],
  });
  const stored = readReportInfo();
  expect(stored.instructor).toBe('Instructor de prueba');
  expect(stored.members.map((member) => member.name)).toEqual(['Aprendiz Uno', 'Aprendiz Dos']);
  localStorage.setItem(REPORT_INFO_KEY, '{"version":2,"instructor":5}');
  expect(readReportInfo()).toEqual(emptyReportInfo());
  localStorage.setItem(REPORT_INFO_KEY, '{not json');
  expect(readReportInfo()).toEqual(emptyReportInfo());
});

it('prints the shared programme and ficha once, with one learner column', () => {
  renderReport(team({ sharedProgram: true }));
  const card = screen.getByText('Equipo de trabajo').parentElement!;
  expect(within(card).getByText('Instructor de prueba')).toBeTruthy();
  expect(within(card).getByText('Programa de prueba')).toBeTruthy();
  expect(within(card).getByText('123456')).toBeTruthy();
  expect(within(card).getAllByRole('columnheader')).toHaveLength(1);
  expect(within(card).getByText('Aprendiz Dos')).toBeTruthy();
});

it('prints programme and ficha per learner when they are not shared', () => {
  renderReport(team({ sharedProgram: false }));
  const card = screen.getByText('Equipo de trabajo').parentElement!;
  expect(within(card).getAllByRole('columnheader')).toHaveLength(3);
  expect(within(card).getByText('Programa B')).toBeTruthy();
  expect(within(card).getByText('222')).toBeTruthy();
  expect(within(card).queryByText('Programa de prueba')).toBeNull();
});

it('omits the team card when nothing was entered and reports the classroom budget', () => {
  renderReport(emptyReportInfo());
  expect(screen.queryByText('Equipo de trabajo')).toBeNull();
  const sheet = screen.getByTestId('report-sheet');
  expect(sheet.textContent).toContain('22,10 dB');
  expect(sheet.textContent).toContain('2,90 dB');
  expect(sheet.textContent).toContain('13,00–28,00 dB');
  expect(sheet.textContent).toContain('3,50 + 1,00 + 0,60 + 17,00');
});

it('warns instead of inventing numbers for an invalid draft', () => {
  const invalid = structuredClone(DEFAULT_SCENARIO);
  invalid.fibres[0]!.lengthKm = Number.NaN;
  renderReport(emptyReportInfo(), invalid);
  const sheet = screen.getByTestId('report-sheet');
  expect(sheet.textContent).toContain(
    'Corrija los datos de la ruta y vuelva a generar el informe.',
  );
  expect(sheet.textContent).not.toMatch(/NaN|Infinity/);
});

it('adds the methodology and the references in APA style, not as a table', () => {
  renderReport(emptyReportInfo());
  const block = screen.getByTestId('report-sources');
  expect(within(block).getByRole('heading', { name: '9. Metodología' })).toBeTruthy();
  expect(within(block).getByRole('heading', { name: '10. Fuentes y referencias' })).toBeTruthy();
  expect(block.textContent).toContain('B+ de 13 a 28 dB');
  expect(block.textContent).toContain('potencia de lanzamiento del SFP del OLT');
  expect(within(block).queryByRole('table')).toBeNull();
  const items = within(
    within(block).getByRole('list', { name: 'Referencias en estilo APA' }),
  ).getAllByRole('listitem');
  expect(items).toHaveLength(sources.length);
  expect(items.map((item) => item.textContent)).toEqual(
    apaSources.map((source) => expect.stringContaining(source.title)),
  );
  const text = items.map((item) => item.textContent!);
  expect(text[0]).toMatch(/^Cisco\. \(2005, April 20\)\. Introduction to optical fibers/);
  expect(text).toContain(
    'International Telecommunication Union. (2019). Gigabit-capable passive optical networks (GPON): Physical media dependent (PMD) layer specification (ITU-T Recommendation G.984.2). https://www.itu.int/rec/T-REC-G.984.2-201908-I/en',
  );
  expect(text.join(' ')).toContain('(2024a)');
  expect(text.join(' ')).toContain('(2024b)');
  expect(block.textContent).not.toContain('Project_Task');
});

it('adds the bidirectional power section after the summary with both directions and the pair note', () => {
  renderReport(emptyReportInfo());
  const sheet = screen.getByTestId('report-sheet');
  const heading = within(sheet).getByRole('heading', {
    name: '2. Enlace bidireccional (potencias)',
  });
  const section = heading.parentElement!;
  const text = section.textContent!;
  expect(text).toContain('↓ 1490 nm OLT → ONU');
  expect(text).toContain('↑ 1310 nm ONU → OLT');
  expect(text).toContain('ITU-T G.984.2 (08/2019), Anexo A, Tabla A.1, p. 27');
  expect(text).toContain('Los pares acoplados de la ruta se cuentan una sola vez.');
  expect(text).toContain('UIT-T G.984.1 y G.983.1');
  expect(
    within(section)
      .getAllByRole('columnheader')
      .map((h) => h.textContent),
  ).toContain('Margen tras reserva (dB)');
  expect(within(sheet).getByRole('heading', { name: '3. Pérdidas por mecanismo' })).toBeTruthy();
  expect(within(sheet).getByRole('heading', { name: '8. Alcance y limitaciones' })).toBeTruthy();
  expect(screen.getByTestId('report-sources').textContent).toContain('Prx = Ptx − L');
});

it('no longer lists the course task among the references', () => {
  expect(sources.map((source) => source.id)).not.toContain('task');
  expect(JSON.stringify(sources)).not.toMatch(/Project_Task|Autor del proyecto/);
});

it('renumbers the closing sections for an invalid draft', () => {
  const invalid = structuredClone(DEFAULT_SCENARIO);
  invalid.fibres[0]!.lengthKm = Number.NaN;
  renderReport(emptyReportInfo(), invalid);
  const block = screen.getByTestId('report-sources');
  expect(within(block).getByRole('heading', { name: '3. Metodología' })).toBeTruthy();
  expect(within(block).getByRole('heading', { name: '4. Fuentes y referencias' })).toBeTruthy();
});

it('validates ficha numbers and never half-saves a learner without a name', () => {
  expect(validateReportInfo({ ...team(), ficha: '12ab' })).toEqual([
    'Ficha del grupo: la ficha debe tener entre 4 y 10 dígitos.',
  ]);
  expect(validateReportInfo({ ...team(), ficha: '' })).toEqual([]);
  const orphan = team({
    members: [{ id: 'x', name: '', program: 'Programa', ficha: '' }],
  });
  expect(validateReportInfo(orphan)).toEqual(['Aprendiz 1: escribe el nombre antes de guardar.']);
  expect(() => saveReportInfo(orphan)).toThrow(ReportInfoError);
  expect(localStorage.getItem(REPORT_INFO_KEY)).toBeNull();
  const perLearner = team({
    sharedProgram: false,
    members: [{ id: 'y', name: 'Ana', program: 'P', ficha: '12' }],
  });
  expect(validateReportInfo(perLearner)).toEqual([
    'Aprendiz 1: la ficha debe tener entre 4 y 10 dígitos.',
  ]);
  const blankRow = team({ members: [{ id: 'z', name: ' ', program: '', ficha: '' }] });
  expect(validateReportInfo(blankRow)).toEqual([]);
  expect(saveReportInfo(blankRow).members).toEqual([]);
});

it('uses a neutral source text for the default classroom values', () => {
  const sourcesInExample = [
    ...DEFAULT_SCENARIO.fibres,
    ...DEFAULT_SCENARIO.connections,
    ...DEFAULT_SCENARIO.splitters,
  ].map((record) => record.source);
  expect(new Set(sourcesInExample)).toEqual(new Set(['Supuesto ilustrativo de aula']));
  expect(JSON.stringify(DEFAULT_SCENARIO)).not.toMatch(/Project_Task|Task ?3|Tarea 3/);
});

const sectionText = (scenario: Scenario) => {
  renderReport(emptyReportInfo(), scenario);
  const heading = screen.getByRole('heading', { name: '2. Enlace bidireccional (potencias)' });
  return heading.parentElement!;
};
const nominal = { oltTx: 3, onuTx: 2 };
const measured = {
  olt: { tx: 3, rx: -20 },
  onu: { tx: 2, rx: -15 },
  uncertainty: 0.5,
};

it('prints only the conservative table when there is no nominal or measured data', () => {
  const section = sectionText(DEFAULT_SCENARIO);
  expect(within(section).queryAllByRole('heading', { level: 3 })).toHaveLength(0);
  expect(section.textContent).toContain('Modo: conservador');
  expect(section.textContent).not.toContain('Potencia típica (nominal)');
  expect(section.textContent).not.toContain('Mediciones del enlace instalado');
  expect(section.textContent).toContain('(UIT-T G.984.2, 8.2)');
  expect(section.textContent).toContain('«C++» no es una clase de la UIT-T');
  expect(section.textContent?.match(/C\+\+/g)).toHaveLength(1);
  expect(section.textContent).toContain('Módulos ópticos');
  expect(section.textContent).toContain('OLT (SFP GPON, clase B+)');
  expect(section.textContent).toContain('1310 nm en ráfaga');
  expect(section.textContent).toContain('el FTTH Handbook recomienda APC');
  expect(section.textContent).toContain('32 dB de pérdida máxima y −32 dBm de sensibilidad');
  expect(section.textContent).toContain('±2–3 dB');
  expect(section.textContent).not.toContain('BER previo');
  expect(section.textContent).not.toMatch(/NaN|undefined|Infinity/);
});

it('adds the nominal table when typical powers exist', () => {
  const section = sectionText({ ...DEFAULT_SCENARIO, nominal, linkMode: 'nominal' });
  expect(within(section).getAllByRole('heading', { level: 3 })).toHaveLength(1);
  expect(section.textContent).toContain('Modo: nominal');
  expect(section.textContent).toContain('Potencia típica (nominal)');
  expect(section.textContent).not.toContain('Mediciones del enlace instalado');
  expect(section.textContent).not.toMatch(/NaN|undefined|Infinity/);
});

it('adds the measured readings table with verdict, receiver status and uncertainty', () => {
  const section = sectionText({ ...DEFAULT_SCENARIO, measured, linkMode: 'measured' });
  expect(within(section).getAllByRole('heading', { level: 3 })).toHaveLength(1);
  expect(section.textContent).toContain('Modo: medido');
  expect(section.textContent).toContain('Mediciones del enlace instalado');
  expect(section.textContent).not.toContain('Potencia típica (nominal)');
  expect(section.textContent).toMatch(
    /Coherente con el cálculo|La pérdida real es (mayor|menor) que la calculada/,
  );
  expect(section.textContent).toMatch(/Cumple|Por debajo de la sensibilidad|Sobrecarga/);
  expect(section.textContent).toContain('±0,50');
  expect(section.textContent).not.toMatch(/NaN|undefined|Infinity/);
});

it('prints a partial reading with dashes instead of empty values', () => {
  const section = sectionText({
    ...DEFAULT_SCENARIO,
    measured: { olt: { tx: 3 }, onu: {}, uncertainty: 3 },
  });
  expect(section.textContent).toContain('—');
  expect(section.textContent).not.toMatch(/NaN|undefined|Infinity/);
});

it('prints both extra tables and supports class D with its FEC note and source', () => {
  const section = sectionText({
    ...DEFAULT_SCENARIO,
    opticalClass: 'D',
    power: presetPower('D'),
    minBudget: 20,
    maxBudget: 35,
    nominal: { oltTx: 7, onuTx: 2 },
    measured,
  });
  expect(within(section).getAllByRole('heading', { level: 3 })).toHaveLength(2);
  expect(section.textContent).toContain('Tabla V.2');
  expect(section.textContent).toContain('Sensibilidad especificada con FEC (BER previo 10⁻⁴)');
  expect(screen.getByTestId('report-sheet').textContent).toContain('Perfil D');
  expect(section.textContent).not.toMatch(/NaN|undefined|Infinity/);
});

it('lists the new bibliography entries in the report references', () => {
  renderReport(emptyReportInfo());
  const text = screen.getByTestId('report-sources').textContent!;
  for (const needle of [
    'ONU management and control interface',
    'SFF-8472',
    'Calculating fiber optic loss budgets',
    'GPON SFP data sheet',
    'GPON OLT SFP datasheet',
    'DS-PMA-C++',
  ])
    expect(text).toContain(needle);
});

it('warns instead of inventing powers for a custom class without a power block', () => {
  const scenario: Scenario = { ...structuredClone(DEFAULT_SCENARIO), opticalClass: 'custom' };
  delete scenario.power;
  const section = sectionText(scenario);
  expect(section.textContent).toContain('no se evalúa el enlace bidireccional en dBm');
  expect(section.textContent).not.toContain('Cálculo con los límites de transmisión');
  expect(within(section).queryByTestId('link-diagram')).toBeNull();
  expect(section.textContent).not.toMatch(/NaN|undefined|Infinity/);
});

it('lists the optical modules for classes D and custom without NaN', () => {
  for (const [scenario, label] of [
    [
      {
        ...DEFAULT_SCENARIO,
        opticalClass: 'D',
        power: presetPower('D'),
        minBudget: 20,
        maxBudget: 35,
      },
      'clase D',
    ],
    [{ ...DEFAULT_SCENARIO, opticalClass: 'custom' }, 'clase personalizada'],
  ] as const) {
    cleanup();
    const section = sectionText(scenario as Scenario);
    expect(section.textContent).toContain(`OLT (SFP GPON, ${label})`);
    expect(section.textContent).not.toMatch(/NaN|undefined|Infinity/);
  }
});

it('keeps report tables free of captions, which html-to-image would stretch into row drift', () => {
  const { container } = renderReport(emptyReportInfo());
  expect(container.querySelectorAll('caption')).toHaveLength(0);
});

it('never renders a table caption in any mode or class (captions break the PDF pagination)', () => {
  const variants: Scenario[] = [
    DEFAULT_SCENARIO,
    { ...DEFAULT_SCENARIO, nominal: nominal },
    { ...DEFAULT_SCENARIO, measured },
    {
      ...DEFAULT_SCENARIO,
      opticalClass: 'D',
      minBudget: 20,
      maxBudget: 35,
      power: presetPower('D'),
    },
  ];
  for (const scenario of variants) {
    const { container, unmount } = renderReport(emptyReportInfo(), scenario);
    expect(container.querySelector('caption')).toBeNull();
    unmount();
  }
});
