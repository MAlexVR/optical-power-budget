// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { DEFAULT_SCENARIO } from '@/domain/optical-budget';
import Calculator from '@/features/optical-budget/Calculator';

vi.mock('@/features/ftth-visualization/FtthScene', () => ({
  default: () => <div>Network scene</div>,
}));
beforeEach(() => localStorage.clear());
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
