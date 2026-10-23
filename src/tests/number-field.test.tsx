// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import NumberField from '../components/molecules/NumberField';
it('labels a numeric input and exposes its unit', () => {
  render(
    <NumberField
      label="Feeder length"
      unit="km"
      registration={{
        name: 'length',
        onChange: async () => {},
        onBlur: async () => {},
        ref: () => {},
      }}
    />,
  );
  expect(screen.getByRole('spinbutton', { name: 'Feeder length' })).toBeTruthy();
  expect(screen.getByText('km')).toBeTruthy();
});
