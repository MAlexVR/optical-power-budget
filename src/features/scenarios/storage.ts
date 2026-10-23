import { parseScenarioJson, type Scenario } from '@/domain/optical-budget';
const KEY = 'optical-budget.scenarios.v1';
const MAX_BYTES = 1_310_720;
const MAX_DESIGNS = 10;

/**
 * Valid saved designs. Corrupt, oversized or hostile stored data never throws and never blocks
 * saving: invalid entries are skipped and the next save rewrites a clean library.
 */
export function readScenarios(): Scenario[] {
  const raw = localStorage.getItem(KEY);
  if (!raw || raw.length > MAX_BYTES) return [];
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  const valid: Scenario[] = [];
  for (const item of list.slice(0, MAX_DESIGNS)) {
    try {
      valid.push(parseScenarioJson(JSON.stringify(item)));
    } catch {
      /* skip the invalid entry */
    }
  }
  return valid;
}

/** Designs are identified by their trimmed, case-insensitive name; the newest replaces the oldest. */
const sameName = (a: Scenario, b: Scenario) =>
  a.name.trim().toLowerCase() === b.name.trim().toLowerCase();

export function saveScenario(scenario: Scenario): Scenario[] {
  const safe = parseScenarioJson(JSON.stringify(scenario));
  const list = [safe, ...readScenarios().filter((s) => !sameName(s, safe))].slice(0, MAX_DESIGNS);
  localStorage.setItem(KEY, JSON.stringify(list));
  return list;
}

export function downloadScenario(scenario: Scenario) {
  const safe = parseScenarioJson(JSON.stringify(scenario));
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = 'optical-budget-scenario.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
