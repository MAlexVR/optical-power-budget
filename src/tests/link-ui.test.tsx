// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { DEFAULT_SCENARIO, parseScenarioJson, presetPower } from '@/domain/optical-budget';
import Calculator from '@/features/optical-budget/Calculator';

vi.mock('@/features/ftth-visualization/FtthScene', () => ({
  default: () => <div>Network scene</div>,
}));
const exported = vi.hoisted(() => ({ calls: [] as unknown[] }));
vi.mock('@/features/scenarios/storage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/scenarios/storage')>()),
  downloadScenario: (scenario: unknown) => {
    exported.calls.push(scenario);
  },
}));
beforeEach(() => {
  localStorage.clear();
  exported.calls.length = 0;
});
afterEach(cleanup);

const field = (name: string) => screen.getByRole('spinbutton', { name }) as HTMLInputElement;
const OLT_TX_MIN = 'OLT · potencia de transmisión mín. (1490 nm)';
const OLT_SENS = 'OLT · sensibilidad del receptor (1310 nm)';
const ONU_SENS = 'ONU · sensibilidad del receptor (1490 nm)';

it('shows both directions for the default scenario', () => {
  render(<Calculator />);
  const card = screen.getByTestId('bidirectional-link');
  expect(card.textContent).toContain('Enlace bidireccional');
  const down = within(screen.getByTestId('link-downstream'));
  const up = within(screen.getByTestId('link-upstream'));
  expect(down.getByText(/↓ Descendente · 1490 nm · OLT → ONU/)).toBeTruthy();
  expect(up.getByText(/↑ Ascendente · 1310 nm · ONU → OLT/)).toBeTruthy();
  expect(down.getByText(/Prx -20,60 …/).textContent).toContain('dBm');
  expect(up.getByText(/Prx -22,10 …/).textContent).toContain('dBm');
  expect(down.getByText('Cumple')).toBeTruthy();
  expect(card.textContent).toContain('El enlace funciona en ambos sentidos');
  expect(card.querySelector('a[href="#link-diagram"]')).toBeTruthy();
});

it('switching to C+ rewrites the power fields and the results', () => {
  render(<Calculator />);
  expect(field(OLT_TX_MIN).disabled).toBe(true);
  fireEvent.change(screen.getByRole('combobox', { name: 'Perfil óptico' }), {
    target: { value: 'C+' },
  });
  expect(field(OLT_TX_MIN).value).toBe('3');
  expect(field(OLT_SENS).value).toBe('-32');
  expect(field('Penalización de camino descendente (dB)').value).toBe('1');
  expect(within(screen.getByTestId('link-downstream')).getByText(/Prx -19,10 …/)).toBeTruthy();
});

it('custom class enables the fields and flags a sensitivity above the overload', () => {
  render(<Calculator />);
  fireEvent.change(screen.getByRole('combobox', { name: 'Perfil óptico' }), {
    target: { value: 'custom' },
  });
  expect(field(OLT_TX_MIN).disabled).toBe(false);
  expect(field(OLT_TX_MIN).value).toBe('1.5');
  fireEvent.change(field(ONU_SENS), { target: { value: '-5' } });
  expect(screen.getByRole('alert').textContent).toContain('sensibilidad');
  expect(screen.queryByTestId('bidirectional-link')).toBeNull();
  expect(document.body.textContent).not.toContain('NaN');
});

it('fills the preset for a saved scenario without power', () => {
  const { power: _power, ...legacy } = structuredClone(DEFAULT_SCENARIO);
  void _power;
  localStorage.setItem(
    'optical-budget.scenarios.v1',
    JSON.stringify([
      { ...legacy, name: 'Antiguo', opticalClass: 'C+', minBudget: 17, maxBudget: 32 },
    ]),
  );
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Abrir biblioteca' }));
  fireEvent.click(screen.getByRole('button', { name: 'Cargar' }));
  expect(field(OLT_SENS).value).toBe('-32');
  expect(screen.getByTestId('bidirectional-link').textContent).toContain('Cumple');
});

it('keeps the power values when the inputs are cleared', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Borrar datos' }));
  expect(field(OLT_TX_MIN).value).toBe('1.5');
  expect(field(OLT_SENS).value).toBe('-28');
});

it('explains that each coupled pair counts 0,5 dB and the SFP connector note', () => {
  render(<Calculator />);
  expect(screen.getByRole('note').textContent).toContain(
    'Cada par acoplado cuenta 0,5 dB — no cada conector.',
  );
  expect(document.body.textContent).toContain('El conector del puerto del SFP del OLT forma parte');
  expect(document.body.textContent).toContain('UIT-T G.984.1 / G.983.1');
});

it('toggles the informative range extender in the block diagram section', () => {
  const { container } = render(<Calculator />);
  const section = container.querySelector('#link-diagram')!;
  expect(section.textContent).toContain('Diagrama de bloques del enlace');
  expect(section.textContent).toContain('Un EDFA de banda C no amplifica 1490/1310 nm');
  const box = screen.getByRole('checkbox', {
    name: 'Mostrar extensor de alcance (informativo)',
  }) as HTMLInputElement;
  expect(box.checked).toBe(false);
  fireEvent.click(box);
  expect(box.checked).toBe(true);
});

it('documents up and down links in the learning notes', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Notas de aprendizaje' }));
  expect(screen.getByTestId('updown-note').textContent).toContain('Prx(dBm) = Ptx(dBm) − L(dB)');
  expect(screen.getByText('Par acoplado')).toBeTruthy();
  expect(screen.getByText('Potencia recibida (Prx)')).toBeTruthy();
});

const MODE_NOMINAL = 'Nominal (potencia típica)';
const MODE_MEASURED = 'Medido (enlace existente)';
const OLT_TYP = 'OLT · potencia típica de transmisión (dBm)';
const ONU_TYP = 'ONU · potencia típica de transmisión (dBm)';
const pickMode = (name: string) =>
  fireEvent.click(screen.getByRole('radio', { name: new RegExp(name.replace(/[()]/g, '\\$&')) }));
const set = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });

it('offers the three calculation modes, conservative by default', () => {
  render(<Calculator />);
  const conservative = screen.getByRole('radio', { name: /Conservador \(mínimo garantizado\)/ });
  expect((conservative as HTMLInputElement).checked).toBe(true);
  expect(screen.getByRole('radio', { name: /Nominal \(potencia típica\)/ })).toBeTruthy();
  expect(screen.getByRole('radio', { name: /Medido \(enlace existente\)/ })).toBeTruthy();
  expect(screen.getByTestId('bidirectional-link').textContent).toContain('Prx -20,60 …');
});

it('nominal mode asks for the typical power and never passes NaN on', () => {
  render(<Calculator />);
  pickMode(MODE_NOMINAL);
  const card = screen.getByTestId('bidirectional-link');
  expect(card.textContent).toContain('Introduce la potencia típica del fabricante');
  expect(field(OLT_TYP).placeholder).toBe('p. ej. 3');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(document.body.textContent).not.toContain('NaN');
  set(OLT_TYP, '3');
  set(ONU_TYP, '2');
  expect(within(screen.getByTestId('link-downstream')).getByText(/Prx -19,10 dBm/)).toBeTruthy();
  expect(screen.getByTestId('link-upstream').textContent).toContain('Prx -20,60 dBm');
  expect(screen.getByTestId('link-downstream').textContent).toContain('Margen tras la reserva');
  set(OLT_TYP, '');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByTestId('bidirectional-link').textContent).toContain(
    'Introduce la potencia típica',
  );
  expect(document.body.textContent).not.toContain('NaN');
});

it('measured mode compares the measured loss with the calculated one', () => {
  render(<Calculator />);
  pickMode(MODE_MEASURED);
  expect(field('Exactitud de la lectura (dB)').value).toBe('3');
  set('Exactitud de la lectura (dB)', '0.5');
  set('OLT Tx (dBm)', '3');
  set('ONU Rx (dBm)', '-20.5');
  const down = screen.getByTestId('measured-downstream');
  expect(down.textContent).toContain('23,50 dB');
  expect(down.textContent).toContain('22,10 dB');
  expect(down.textContent).toContain('La pérdida real es mayor que la calculada');
  expect(down.textContent).toContain('FTTH Handbook, pp. 204 y 264');
  expect(document.body.textContent).not.toContain('NaN');
});

it('measured mode is consistent inside the accuracy and checks Rx alone', () => {
  render(<Calculator />);
  pickMode(MODE_MEASURED);
  set('ONU Rx (dBm)', '-40');
  const down = screen.getByTestId('measured-downstream');
  expect(down.textContent).toContain('Por debajo de la sensibilidad');
  expect(down.textContent).not.toContain('Coherente');
  set('OLT Tx (dBm)', '3');
  set('ONU Rx (dBm)', '-19.5');
  expect(screen.getByTestId('measured-downstream').textContent).toContain(
    'Coherente con el cálculo',
  );
  expect(screen.queryByTestId('measured-upstream')).toBeNull();
});

it('class D sets 20–35 dB and the D power values', () => {
  render(<Calculator />);
  const select = screen.getByRole('combobox', { name: 'Perfil óptico' });
  fireEvent.change(select, { target: { value: 'D' } });
  const d = presetPower('D');
  expect(field(OLT_TX_MIN).value).toBe(String(d.olt.txMin));
  expect(field(OLT_SENS).value).toBe(String(d.olt.rxSensitivity));
  expect(document.body.textContent).toContain('Intervalo del perfil: 20–35 dB');
  expect((select as HTMLSelectElement).selectedOptions[0].textContent).toContain(
    'D (UIT-T, informativo)',
  );
});

it('explains that C++ is not an ITU class and the FEC assumption', () => {
  render(<Calculator />);
  expect(document.body.textContent).toContain(
    '“C++” no es una clase de la UIT-T: es una etiqueta de fabricantes con rangos distintos.',
  );
  expect(document.body.textContent).toContain('UIT-T G.984.2 define B+, C+ y D');
  expect(document.body.textContent).toContain('C+ y D suponen FEC (BER previo 10⁻⁴)');
  expect(document.body.textContent).toContain('32 dB (presupuesto, pérdida) no es −32 dBm');
});

it('exports no NaN or empty keys while the optional modes are empty', () => {
  render(<Calculator />);
  pickMode(MODE_NOMINAL);
  set(OLT_TYP, '3');
  fireEvent.click(screen.getByRole('button', { name: 'Exportar JSON' }));
  expect(exported.calls).toHaveLength(1);
  const text = JSON.stringify(exported.calls[0]);
  expect(text).not.toContain('null');
  expect(text).not.toContain('NaN');
  expect(text).not.toContain('"nominal":');
  expect(text).not.toContain('"measured":');
  expect(parseScenarioJson(text).linkMode).toBe('nominal');
});

it('documents the three modes in the learning notes', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Notas de aprendizaje' }));
  const note = screen.getByTestId('modes-note').textContent ?? '';
  expect(note).toContain('valores garantizados de peor caso');
  expect(note).toContain('±2–3 dB');
  expect(screen.getByText('Sensibilidad vs presupuesto')).toBeTruthy();
  expect(screen.getByText('Mínimo garantizado vs típico')).toBeTruthy();
});

it('explains the EDFA and reach extenders in the learning notes and the glossary', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Notas de aprendizaje' }));
  const note = screen.getByTestId('extender-note').textContent ?? '';
  expect(note).toContain('1530–1565 nm');
  expect(note).toContain('1490 nm hacia abajo');
  expect(note).toContain('G.984.6');
  for (const term of [
    'EDFA',
    'Extensor de alcance',
    'S/R y R/S',
    'DDM / OMCI',
    'Clase del módulo (B+, C+, D, «C++»)',
  ]) {
    expect(screen.getByText(term)).toBeTruthy();
  }
  expect(screen.getByText(/«C\+\+» no es una clase de la UIT-T/, { selector: 'dd' })).toBeTruthy();
});

it('explains the SFP modules in the learning note and the glossary', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Notas de aprendizaje' }));
  const note = screen.getByTestId('sfp-note');
  expect(within(note).getByRole('heading', { name: 'Módulos SFP en GPON' })).toBeTruthy();
  const table = within(note).getByRole('table');
  for (const head of ['Módulo', 'Transmite', 'Recibe', 'Qué mirar en su hoja de datos'])
    expect(within(table).getByRole('columnheader', { name: head })).toBeTruthy();
  expect(within(table).getAllByRole('row')).toHaveLength(3);
  const text = note.textContent ?? '';
  expect(text).toContain('ráfaga');
  expect(text).toContain('“C++”');
  expect(text).toContain('tasa de extinción');
  expect(text).toContain('Misma clase');
  expect(text).toContain('Potencias de los transceptores');
  for (const term of [
    'SFP (módulo transceptor)',
    'Módulo de la OLT (SFP GPON)',
    'Módulo de la ONU / ONT (stick SFP)',
    'Modo ráfaga (burst mode)',
    'BiDi / una fibra (WDM)',
    'SC/UPC y SC/APC',
    'ONU y ONT',
    'Tasa de extinción',
  ])
    expect(screen.getByText(term)).toBeTruthy();
});

it('groups the transceiver fields by SFP module and follows the selected class', () => {
  render(<Calculator />);
  expect(
    screen.getByText('Módulo SFP de la OLT · Tx 1490 nm continuo · Rx 1310 nm en ráfaga'),
  ).toBeTruthy();
  expect(
    screen.getByText('Módulo de la ONU / ONT · Tx 1310 nm en ráfaga · Rx 1490 nm'),
  ).toBeTruthy();
  expect(screen.getByRole('group', { name: /Módulo SFP de la OLT/ })).toBeTruthy();
  expect(screen.getByText('Clase del módulo: B+ (UIT-T G.984.2)')).toBeTruthy();
  const select = screen.getByRole('combobox', { name: 'Perfil óptico' });
  fireEvent.change(select, { target: { value: 'D' } });
  expect(screen.getByText('Clase del módulo: D (UIT-T G.984.2)')).toBeTruthy();
  fireEvent.change(select, { target: { value: 'custom' } });
  expect(screen.getByText('Clase del módulo: personalizado (UIT-T G.984.2)')).toBeTruthy();
  expect(screen.getByText(/Un módulo «C\+\+» o de un fabricante concreto/)).toBeTruthy();
});

it('explains the difference between grouping the loss by mechanism and by location', () => {
  render(<Calculator />);
  const help = () => screen.getByTestId('breakdown-help').textContent ?? '';
  expect(help()).toContain('Por mecanismo: agrupa por la causa física');
  const select = screen.getByLabelText('Agrupación del desglose') as HTMLSelectElement;
  expect(select.getAttribute('aria-describedby')).toBe('breakdown-help');
  expect([...select.options].map((option) => option.textContent)).toEqual([
    'Por mecanismo (qué la causa)',
    'Por ubicación (dónde ocurre)',
  ]);
  fireEvent.change(select, { target: { value: 'location' } });
  expect(help()).toContain('Por ubicación: agrupa por el lugar de la red');
  expect(help()).toContain('la misma pérdida total');
});
