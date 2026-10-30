// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Calculator from '@/features/optical-budget/Calculator';

vi.mock('@/features/ftth-visualization/FtthScene', () => ({
  default: () => <div>Network scene</div>,
}));
beforeEach(() => localStorage.clear());
afterEach(cleanup);

it('clears only the current draft, preserving the saved library and optical profile', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Guardar localmente' }));
  const saved = localStorage.getItem('optical-budget.scenarios.v1');
  fireEvent.click(screen.getByRole('button', { name: 'Comparar' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Perfil óptico' }), {
    target: { value: 'custom' },
  });
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Pérdida mínima' }), {
    target: { value: '15' },
  });
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Pérdida máxima' }), {
    target: { value: '31' },
  });
  fireEvent.change(screen.getByRole('combobox', { name: 'Dirección / longitud de onda' }), {
    target: { value: 'upstream' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Añadir splitter NAP opcional' }));
  fireEvent.click(screen.getByRole('button', { name: 'Borrar datos' }));
  expect(localStorage.getItem('optical-budget.scenarios.v1')).toBe(saved);
  expect((screen.getByRole('combobox', { name: 'Perfil óptico' }) as HTMLSelectElement).value).toBe(
    'custom',
  );
  expect(
    (screen.getByRole('combobox', { name: 'Dirección / longitud de onda' }) as HTMLSelectElement)
      .value,
  ).toBe('upstream');
  expect(
    (screen.getByRole('spinbutton', { name: 'Pérdida mínima' }) as HTMLInputElement).value,
  ).toBe('15');
  expect(
    (screen.getByRole('spinbutton', { name: 'Pérdida máxima' }) as HTMLInputElement).value,
  ).toBe('31');
  for (const input of screen.getAllByRole('spinbutton')) {
    const name = input.getAttribute('name') ?? '';
    if (name === 'minBudget' || name === 'maxBudget' || name.startsWith('power.')) continue;
    expect((input as HTMLInputElement).value).toBe('');
  }
  expect(screen.queryByTestId('total-loss')).toBeNull();
  expect(screen.getByRole('alert').textContent).toContain('Faltan datos para calcular');
  expect(
    (screen.getByRole('button', { name: 'Guardar localmente' }) as HTMLButtonElement).disabled,
  ).toBe(true);
  expect(screen.queryByRole('button', { name: 'Cerrar comparación' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Eliminar segundo splitter' })).toBeNull();
  expect(screen.queryByRole('spinbutton', { name: 'Cantidad 1' })).toBeNull();
  expect(screen.getAllByRole('spinbutton', { name: / · longitud$/ })).toHaveLength(4);
  expect(screen.getByRole('status').textContent).toContain('perfil');
  expect(screen.getByRole('button', { name: 'Cargar' })).toBeTruthy();
  for (const input of screen.getAllByRole('textbox'))
    expect((input as HTMLInputElement).value).not.toContain('Project_Task');
});

it('loads the exact example after clearing and still recalculates edits', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Borrar datos' }));
  fireEvent.click(screen.getByRole('button', { name: 'Cargar ejemplo' }));
  expect(screen.getByTestId('total-loss').textContent).toContain('22,10');
  expect(screen.getAllByText('2,90').length).toBeGreaterThan(0);
  const feeder = screen.getByRole('spinbutton', { name: 'Cable feeder · longitud' });
  fireEvent.change(feeder, { target: { value: '11' } });
  expect(screen.getByTestId('total-loss').textContent).not.toContain('22,10');
});

it('is Spanish-only: no language selector and Spanish actions', () => {
  render(<Calculator />);
  expect(screen.queryByRole('combobox', { name: /idioma|language/i })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Borrar datos' }));
  expect(screen.getByRole('alert').textContent).toContain('Faltan datos para calcular');
  fireEvent.click(screen.getByRole('button', { name: 'Cargar ejemplo' }));
  expect(screen.getByTestId('total-loss').textContent).toContain('22,10');
});

it('has no separate quick-start panel: the manual is the single entry point', () => {
  const { container } = render(<Calculator />);
  expect(container.querySelector('#getting-started')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Inicio rápido' })).toBeNull();
  expect(container.querySelector('.top-nav')!.textContent).not.toContain('UNA RUTA');
  const manual = screen.getByRole('button', { name: 'Manual de uso' });
  expect(manual.className).toContain('nav-manual');
  // The help-circle icon (lucide "circle-help") replaces the old open-book icon.
  expect(manual.querySelector('svg')!.getAttribute('class')).toContain(
    'lucide-circle-question-mark',
  );
});

it('explains the four loss mechanisms and what is not added, in plain steps', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Notas de aprendizaje' }));
  const note = screen.getByTestId('mechanisms-note');
  expect(note.querySelector('h3')!.textContent).toBe(
    'La pérdida se suma solo por cuatro mecanismos',
  );
  const items = [...note.querySelectorAll('li')].map((li) => li.textContent);
  expect(items).toHaveLength(4);
  for (const [i, word] of ['Fibra', 'Conectores', 'Empalmes de fusión', 'Splitters'].entries())
    expect(items[i]).toContain(word);
  expect(note.textContent).toContain('Lo que no se suma');
  expect(note.textContent).toContain('no tienen una pérdida propia');
  expect(note.textContent).not.toContain('Sin duplicados');
});

it('shows the worked example with Spanish decimal commas in the learning notes', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Notas de aprendizaje' }));
  const article = screen.getByText('Ejemplo educativo resuelto').parentElement!;
  expect(article.textContent).toContain('10 km × 0,35 dB/km = 3,50 dB');
  expect(article.textContent).toContain('M = 28,00 − 22,10 − 3,00 = 2,90 dB');
  expect(article.textContent).not.toMatch(/\d\.\d\d dB/);
  expect(article.textContent).not.toContain('Project_Task');
});
