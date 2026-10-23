import { parseScenarioJson, type Scenario } from '@/domain/optical-budget';
const KEY = 'optical-budget.scenarios.v1';
export function readScenarios(): Scenario[] {
  const raw = localStorage.getItem(KEY);
  if (!raw) return [];
  if (raw.length > 1_310_720) throw new Error('Stored library exceeds the size limit.');
  const list: unknown = JSON.parse(raw);
  if (!Array.isArray(list) || list.length > 10) throw new Error('Invalid scenario library.');
  return list.map((item) => parseScenarioJson(JSON.stringify(item)));
}
export function saveScenario(scenario: Scenario): Scenario[] {
  const safe = parseScenarioJson(JSON.stringify(scenario));
  const existing = readScenarios();
  const list = [safe, ...existing.filter((s) => s.name !== safe.name)].slice(0, 10);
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
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
