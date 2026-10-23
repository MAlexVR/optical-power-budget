import type { UseFormRegisterReturn } from 'react-hook-form';
export default function NumberField({
  label,
  unit,
  registration,
  step = '0.01',
}: {
  label: string;
  unit: string;
  registration: UseFormRegisterReturn;
  step?: string;
}) {
  return (
    <label className="number-field">
      <span>{label}</span>
      <span className="input-unit">
        <input aria-label={label} type="number" min="0" step={step} {...registration} />
        <span>{unit}</span>
      </span>
    </label>
  );
}
