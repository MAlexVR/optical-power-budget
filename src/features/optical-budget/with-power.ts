import { presetPower, type Scenario } from '@/domain/optical-budget';

/**
 * Guarantees the form always holds transceiver power that validates against the optical class:
 * v1 data and library entries saved before the power model get the class preset (B+ for a
 * custom class, which has no preset of its own). Existing power is never overwritten.
 */
export function withPower(scenario: Scenario): Scenario {
  if (scenario.power) return scenario;
  const preset = scenario.opticalClass === 'custom' ? 'B+' : scenario.opticalClass;
  return { ...scenario, power: presetPower(preset) };
}
