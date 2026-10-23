// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Calculator from '@/features/optical-budget/Calculator';
import { LOCATIONS } from '@/domain/optical-budget';

afterEach(cleanup);
const card = () => screen.getByRole('region', { name: 'Ilustración de la sección' });
const stageNode = (container: HTMLElement, stage: string) =>
  container.querySelector(`svg g[data-stage="${stage}"]`)!;

it('previews on hover/focus without replacing the pinned section, then pins on click', () => {
  const { container } = render(<Calculator />);
  expect(card().getAttribute('data-stage')).toBe('closure');
  const feeder = stageNode(container, 'feeder');
  fireEvent.pointerEnter(feeder, { pointerType: 'mouse' });
  expect(card().getAttribute('data-stage')).toBe('feeder');
  expect(stageNode(container, 'closure').getAttribute('aria-pressed')).toBe('true');
  fireEvent.pointerLeave(feeder);
  expect(card().getAttribute('data-stage')).toBe('closure');
  fireEvent.focus(feeder);
  expect(card().getAttribute('data-stage')).toBe('feeder');
  fireEvent.blur(feeder);
  expect(card().getAttribute('data-stage')).toBe('closure');
  fireEvent.click(feeder);
  fireEvent.pointerEnter(stageNode(container, 'home'), { pointerType: 'mouse' });
  fireEvent.pointerLeave(stageNode(container, 'home'));
  expect(card().getAttribute('data-stage')).toBe('feeder');
  expect(stageNode(container, 'feeder').getAttribute('aria-pressed')).toBe('true');
  const buttons = within(screen.getByRole('list', { name: 'Etapas de la red' })).getAllByRole(
    'button',
  );
  fireEvent.focus(buttons[4]);
  expect(card().getAttribute('data-stage')).toBe('nap');
  fireEvent.blur(buttons[4]);
  expect(card().getAttribute('data-stage')).toBe('feeder');
  const touch = new Event('pointerover', { bubbles: true });
  Object.defineProperty(touch, 'pointerType', { value: 'touch' });
  fireEvent(stageNode(container, 'home'), touch);
  expect(card().getAttribute('data-stage')).toBe('feeder');
  fireEvent.click(stageNode(container, 'home'));
  expect(card().getAttribute('data-stage')).toBe('home');
});

it('provides seven distinct component illustrations and zero invented NAP enclosure loss', () => {
  const { container } = render(<Calculator />);
  const buttons = within(screen.getByRole('list', { name: 'Etapas de la red' })).getAllByRole(
    'button',
  );
  expect(buttons).toHaveLength(7);
  LOCATIONS.forEach((stage, index) => {
    fireEvent.click(buttons[index]);
    expect(card().getAttribute('data-stage')).toBe(stage);
    expect(card().querySelector(`svg[data-illustration="${stage}"]`)).not.toBeNull();
  });
  expect(card().textContent).toContain('Roseta en pared');
  fireEvent.click(buttons[4]);
  expect(within(card()).getByTestId('section-loss').textContent).toContain('0,00 dB');
  expect(card().textContent).toContain('La caja no tiene una pérdida fija');
  expect(screen.queryByText('Terminal de acceso en poste')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Añadir splitter NAP opcional' }));
  expect(within(card()).getByTestId('section-loss').textContent).toContain('3,80 dB');
  expect(container.querySelectorAll('.component-details')).toHaveLength(1);
});

it('shows one live four-mechanism formula block below the network rather than duplicated sidebar formulas', () => {
  const { container } = render(<Calculator />);
  const formulas = screen.getByRole('region', { name: 'Cómo se calcula este presupuesto' });
  expect(container.querySelector('.scene-card')!.contains(formulas)).toBe(true);
  expect(card().compareDocumentPosition(formulas) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(formulas.textContent).toContain('7 secciones de red · 4 mecanismos de pérdida');
  expect(formulas.textContent).toContain('3,50 + 1,00 + 0,60 + 17,00 = 22,10 dB');
  expect(formulas.textContent).toContain('28,00 − 22,10 − 3,00 = 2,90 dB');
  expect(formulas.textContent).toContain('mínima');
  expect(container.querySelector('.results-card .formula')).toBeNull();
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Cable feeder · longitud' }), {
    target: { value: '13' },
  });
  expect(formulas.textContent).toContain('5,25 + 1,00 + 0,60 + 17,00 = 23,85 dB');
});

it('keeps symbolic teaching available for an empty draft and localizes the contextual material', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Borrar datos' }));
  const formulas = screen.getByRole('region', { name: 'Cómo se calcula este presupuesto' });
  expect(formulas.textContent).not.toMatch(/NaN|Infinity/);
  expect(formulas.textContent).toContain('Completa los datos');
  expect(screen.getByRole('region', { name: 'Ilustración de la sección' })).toBeTruthy();
  expect(screen.getByRole('region', { name: 'Cómo se calcula este presupuesto' })).toBeTruthy();
});
