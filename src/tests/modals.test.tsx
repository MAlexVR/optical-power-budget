// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Header from '@/components/organisms/Header';
import Calculator from '@/features/optical-budget/Calculator';
import { vi } from 'vitest';
import { installDialogPolyfill } from './dialog-polyfill';

beforeEach(installDialogPolyfill);
afterEach(cleanup);

const openDialog = () => document.querySelector('dialog[open]') as HTMLElement | null;

it('opens the manual with eleven illustrated steps and closes it again', async () => {
  render(<Header />);
  fireEvent.click(screen.getByRole('button', { name: 'Manual' }));
  const dialog = openDialog()!;
  expect(within(dialog).getByRole('heading', { name: 'Manual de uso' })).toBeTruthy();
  const steps = dialog.querySelectorAll('.manual-step');
  expect(steps).toHaveLength(11);
  const images = [...dialog.querySelectorAll<HTMLImageElement>('.manual-step img')];
  expect(images.length).toBeGreaterThanOrEqual(11);
  for (const image of images) {
    expect(image.getAttribute('src')).toMatch(/^\/manual\/[\w-]+\.webp$/);
    expect(image.getAttribute('alt')!.length).toBeGreaterThan(10);
  }
  expect(dialog.textContent).toContain('22,10 dB');
  expect(dialog.textContent).toContain('Nombre del proyecto');
  fireEvent.click(dialog.querySelector('.modal-close')!);
  await waitFor(() => expect(openDialog()).toBeNull());
});

it('opens help and about from the header and keeps one dialog open at a time', async () => {
  render(<Header />);
  fireEvent.click(screen.getByRole('button', { name: 'Ayuda' }));
  expect(within(openDialog()!).getByRole('heading', { name: 'Guía de referencia' })).toBeTruthy();
  fireEvent.click(openDialog()!.querySelector('.modal-close')!);
  await waitFor(() => expect(openDialog()).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Acerca de' }));
  expect(within(openDialog()!).getByText('Optical Power Budget')).toBeTruthy();
  expect(document.querySelectorAll('dialog[open]')).toHaveLength(1);
});

it('collapses the header actions into a menu on narrow screens', () => {
  render(<Header />);
  const toggle = screen.getByRole('button', { name: 'Menú' });
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  const menu = document.getElementById('site-mobile-menu')!;
  fireEvent.click(within(menu).getByRole('button', { name: /Manual/ }));
  expect(openDialog()).not.toBeNull();
  expect(document.getElementById('site-mobile-menu')).toBeNull();
});

vi.mock('@/features/ftth-visualization/FtthScene', () => ({
  default: () => <div>Network scene</div>,
}));

it('opens the manual from the tab bar and from the help dialog', async () => {
  render(
    <>
      <Header />
      <Calculator />
    </>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Manual de uso' }));
  await waitFor(() => expect(openDialog()).not.toBeNull());
  expect(within(openDialog()!).getByRole('heading', { name: 'Manual de uso' })).toBeTruthy();
  fireEvent.click(openDialog()!.querySelector('.modal-close')!);
  await waitFor(() => expect(openDialog()).toBeNull());

  fireEvent.click(screen.getByRole('button', { name: 'Ayuda' }));
  fireEvent.click(within(openDialog()!).getByRole('button', { name: 'Abrir el manual' }));
  await waitFor(() =>
    expect(within(openDialog()!).getByRole('heading', { name: 'Manual de uso' })).toBeTruthy(),
  );
});

it('documents the current toolbar, project name and report team in the manual', () => {
  render(<Header />);
  fireEvent.click(screen.getByRole('button', { name: 'Manual' }));
  const text = openDialog()!.textContent!;
  for (const phrase of [
    'Nombre del proyecto',
    'Red FTTH Barrio El Prado',
    'Borrar datos',
    'Cargar ejemplo',
    'Inicio rápido',
    'Elige por dónde empezar',
    'Construye la ruta seleccionada',
    'Comprueba y guarda una alternativa',
    'programa de formación',
    'fuentes y referencias',
  ]) {
    expect(text).toContain(phrase);
  }
  const files = [...openDialog()!.querySelectorAll('img')].map((img) =>
    img.getAttribute('src')!.replace('/manual/', ''),
  );
  expect(files).toContain('08b-datos-por-aprendiz.webp');
});

it('merges the quick start into the manual with working shortcuts', async () => {
  render(<Header />);
  fireEvent.click(screen.getByRole('button', { name: 'Manual' }));
  const dialog = openDialog()!;
  const quick = dialog.querySelector('#manual-inicio-rapido')!;
  expect(quick.querySelectorAll('.guide-steps li')).toHaveLength(3);
  expect([...quick.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
    '#input-actions',
    '#parameters',
    '#budget-results',
    '#scenario-toolbar',
  ]);
  expect(dialog.querySelectorAll('.manual-step')).toHaveLength(11);
  fireEvent.click(quick.querySelector('a')!);
  await waitFor(() => expect(openDialog()).toBeNull());
});

it('no longer repeats the numbered how-to steps inside the help dialog', () => {
  render(<Header />);
  fireEvent.click(screen.getByRole('button', { name: 'Ayuda' }));
  const text = openDialog()!.textContent!;
  expect(text).not.toContain('Construye la ruta seleccionada');
  expect(text).toContain('Abrir el manual');
  expect(text).toContain('Glosario');
});

it('covers the bidirectional link, the modes, SFP modules, EDFA and the figures in the help', () => {
  render(<Header />);
  fireEvent.click(screen.getByRole('button', { name: 'Ayuda' }));
  const text = openDialog()!.textContent!;
  for (const phrase of [
    'Enlace bidireccional',
    'Modos de cálculo',
    'Módulos SFP',
    'Pares de conectores',
    '«C++» no es una clase UIT-T',
    'EDFA y extensores de alcance',
    'FIG. 01 y FIG. 02',
    'Modo ráfaga',
    'SC/UPC y SC/APC',
  ]) {
    expect(text).toContain(phrase);
  }
});

it('shows where to edit the route and how to read both profile limits', () => {
  render(<Header />);
  fireEvent.click(screen.getByRole('button', { name: 'Manual' }));
  const dialog = openDialog()!;
  const overview = within(dialog.querySelector<HTMLElement>('#manual-vista-general')!);
  const results = dialog.querySelector('#manual-resultados')!;
  const parameters = dialog.querySelector('#manual-parametros')!;
  const mobile = dialog.querySelector('#manual-movil')!;
  expect(overview.getByRole('img', { name: /Editar parámetros y Ver resultados/ })).toBeTruthy();
  expect(results.textContent).toContain('13–28 dB');
  expect(results.textContent).toContain('La marca indica la pérdida total calculada');
  expect(parameters.textContent).toContain('Parámetros de la ruta');
  expect(mobile.textContent).toContain('«Ver resultados»');
});

it('offers the user manual PDF as a download from the manual dialog', () => {
  render(<Header />);
  fireEvent.click(screen.getByRole('button', { name: 'Manual' }));
  const link = within(openDialog()!).getByRole('link', { name: 'Descargar manual en PDF' });
  expect(link.getAttribute('href')).toBe('/manual/manual-optical-power-budget-usuario.pdf');
  expect(link.hasAttribute('download')).toBe(true);
});
