// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Calculator from '@/features/optical-budget/Calculator';
import { REPORT_INFO_KEY } from '@/features/report/report-info';
import { installDialogPolyfill } from './dialog-polyfill';

const exportReportPdf = vi.fn(async () => undefined);
vi.mock('@/features/ftth-visualization/FtthScene', () => ({
  default: () => <div>Network scene</div>,
}));
vi.mock('@/features/report/pdf', () => ({
  exportReportPdf: (...args: unknown[]) => exportReportPdf(...(args as [])),
}));

beforeEach(() => {
  localStorage.clear();
  exportReportPdf.mockClear();
  installDialogPolyfill();
});
afterEach(cleanup);

const toolbar = () => screen.getByRole('toolbar', { name: 'Escenarios e informe' });
const openDialog = () => document.querySelector('dialog[open]') as HTMLElement;

it('makes the project name field explicit with a visible label and placeholder', () => {
  render(<Calculator />);
  const field = within(toolbar()).getByRole('textbox', { name: 'Nombre del proyecto' });
  expect((field as HTMLInputElement).value).toBe('Ejercicio de ejemplo');
  expect(within(toolbar()).getByText('Nombre del proyecto')).toBeTruthy();
  expect(field.getAttribute('placeholder')).toContain('nombre de tu proyecto');
  fireEvent.change(field, { target: { value: 'Red barrio El Prado' } });
  fireEvent.click(within(toolbar()).getByRole('button', { name: 'Guardar localmente' }));
  expect(localStorage.getItem('optical-budget.scenarios.v1')).toContain('Red barrio El Prado');
});

it('describes every icon-only action on hover and keeps accessible names', () => {
  render(<Calculator />);
  const expected: Record<string, RegExp> = {
    'Guardar localmente': /proyecto en este navegador/,
    'Exportar JSON': /archivo JSON portátil/,
    'Importar JSON': /archivo JSON validado/,
    'Abrir biblioteca': /guardados/,
    'Datos del informe': /instructor, programa, ficha y aprendices/i,
    'Generar informe PDF': /Vista previa y descarga/,
  };
  for (const [name, tip] of Object.entries(expected)) {
    const button = within(toolbar()).getByRole('button', { name });
    expect(button.getAttribute('data-tip')).toMatch(tip);
    expect(button.textContent).toBe('');
  }
});

it('keeps the labelled clear / load-example buttons in the toolbar, with visible text', () => {
  const { container } = render(<Calculator />);
  const clear = within(toolbar()).getByRole('button', { name: 'Borrar datos' });
  const example = within(toolbar()).getByRole('button', { name: 'Cargar ejemplo' });
  expect(clear.textContent).toBe('Borrar datos');
  expect(example.textContent).toBe('Cargar ejemplo');
  expect(clear.className).toContain('button-danger');
  expect(example.className).toContain('button-success');
  expect(container.querySelector('.parameters')!.textContent).not.toContain('Borrar datos');
  expect(container.querySelector('#input-actions')!.contains(clear)).toBe(true);
  fireEvent.click(clear);
  expect(screen.queryByTestId('total-loss')).toBeNull();
  fireEvent.click(example);
  expect(screen.getByTestId('total-loss').textContent).toContain('22,10');
});

it('disables saving and exporting while the draft is invalid', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Borrar datos' }));
  for (const name of ['Guardar localmente', 'Exportar JSON']) {
    expect((within(toolbar()).getByRole('button', { name }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  }
});

it('shows saved designs and the comparison only when there is something to show', () => {
  const { container } = render(<Calculator />);
  expect(container.querySelector('#scenario-library')).toBeNull();
  fireEvent.click(within(toolbar()).getByRole('button', { name: 'Guardar localmente' }));
  fireEvent.click(within(toolbar()).getByRole('button', { name: 'Abrir biblioteca' }));
  const library = container.querySelector('#scenario-library') as HTMLElement;
  expect(within(library).getByText('Ejercicio de ejemplo')).toBeTruthy();
  fireEvent.click(within(library).getByRole('button', { name: 'Comparar' }));
  expect(within(library).getByRole('button', { name: 'Cerrar comparación' })).toBeTruthy();
  expect(container.querySelectorAll('.scenarios h2')).toHaveLength(0);
});

it('stores the course team and prints it in the report preview', async () => {
  render(<Calculator />);
  fireEvent.click(within(toolbar()).getByRole('button', { name: 'Datos del informe' }));
  const dialog = openDialog();
  expect(within(dialog).getByRole('heading', { name: 'Datos del informe' })).toBeTruthy();
  fireEvent.change(within(dialog).getByLabelText('Instructor(a) a cargo'), {
    target: { value: 'Instructor de prueba' },
  });
  fireEvent.change(within(dialog).getAllByLabelText('Programa de formación')[0]!, {
    target: { value: 'Programa de prueba' },
  });
  fireEvent.change(within(dialog).getByLabelText('N.º de ficha'), { target: { value: '123456' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Añadir aprendiz' }));
  fireEvent.change(within(dialog).getByLabelText('Aprendiz 1', { exact: true }), {
    target: { value: 'Aprendiz Uno' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar datos' }));
  const stored = JSON.parse(localStorage.getItem(REPORT_INFO_KEY)!);
  expect(stored).toMatchObject({ instructor: 'Instructor de prueba', ficha: '123456' });
  expect(stored.members).toHaveLength(1);
  await waitFor(() => expect(openDialog()).toBeNull());

  fireEvent.click(within(toolbar()).getByRole('button', { name: 'Generar informe PDF' }));
  const sheet = within(openDialog()).getByTestId('report-sheet');
  expect(sheet.textContent).toContain('Instructor de prueba');
  expect(sheet.textContent).toContain('Aprendiz Uno');
  expect(sheet.textContent).toContain('22,10 dB');
});

it('exports the four report sections with a dated file name', async () => {
  render(<Calculator />);
  fireEvent.click(within(toolbar()).getByRole('button', { name: 'Generar informe PDF' }));
  fireEvent.click(within(openDialog()).getByRole('button', { name: 'Descargar PDF' }));
  await waitFor(() => expect(exportReportPdf).toHaveBeenCalledTimes(1));
  const [sections, options] = exportReportPdf.mock.calls[0] as unknown as [
    HTMLElement[],
    { fileName: string },
  ];
  expect(sections).toHaveLength(4);
  expect(sections.every((section) => section instanceof HTMLElement)).toBe(true);
  expect(options.fileName).toMatch(
    /^Informe_Presupuesto_Optico_ejercicio-de-ejemplo_\d{4}-\d{2}-\d{2}\.pdf$/,
  );
});

it('blocks the download for an invalid draft instead of exporting empty numbers', () => {
  render(<Calculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Borrar datos' }));
  fireEvent.click(within(toolbar()).getByRole('button', { name: 'Generar informe PDF' }));
  const dialog = openDialog();
  expect(
    (within(dialog).getByRole('button', { name: 'Descargar PDF' }) as HTMLButtonElement).disabled,
  ).toBe(true);
  expect(within(dialog).getByRole('status').textContent).toContain('Completa los datos');
  expect(exportReportPdf).not.toHaveBeenCalled();
});

it('reports a failed export without crashing', async () => {
  exportReportPdf.mockRejectedValueOnce(new Error('boom'));
  render(<Calculator />);
  fireEvent.click(within(toolbar()).getByRole('button', { name: 'Generar informe PDF' }));
  fireEvent.click(within(openDialog()).getByRole('button', { name: 'Descargar PDF' }));
  await waitFor(() =>
    expect(within(openDialog()).getByRole('alert').textContent).toContain('error al exportar'),
  );
});

it('shows validation messages in the report data dialog and keeps the dialog open', () => {
  render(<Calculator />);
  fireEvent.click(within(toolbar()).getByRole('button', { name: 'Datos del informe' }));
  const dialog = openDialog();
  fireEvent.change(within(dialog).getByLabelText('N.º de ficha'), { target: { value: 'abc' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar datos' }));
  expect(within(dialog).getByRole('alert').textContent).toContain('entre 4 y 10 dígitos');
  expect(localStorage.getItem(REPORT_INFO_KEY)).toBeNull();
  expect(openDialog()).not.toBeNull();
  fireEvent.change(within(dialog).getByLabelText('N.º de ficha'), { target: { value: '2758321' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar datos' }));
  expect(JSON.parse(localStorage.getItem(REPORT_INFO_KEY)!).ficha).toBe('2758321');
});
