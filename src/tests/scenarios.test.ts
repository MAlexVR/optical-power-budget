// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO } from '../domain/optical-budget';
import { readScenarios, saveScenario } from '../features/scenarios/storage';
beforeEach(() => localStorage.clear());
describe('device-only scenario library', () => {
  it('starts empty and saves a validated independent snapshot', () => {
    expect(readScenarios()).toEqual([]);
    const a = structuredClone(DEFAULT_SCENARIO);
    saveScenario(a);
    a.reserve = 99;
    expect(readScenarios()[0].reserve).toBe(3);
  });
  it('replaces a named scenario instead of duplicating it', () => {
    saveScenario(DEFAULT_SCENARIO);
    saveScenario({ ...DEFAULT_SCENARIO, reserve: 4 });
    expect(readScenarios()).toHaveLength(1);
    expect(readScenarios()[0].reserve).toBe(4);
  });
  it('rejects an invalid save without changing existing stored bytes', () => {
    saveScenario(DEFAULT_SCENARIO);
    const before = localStorage.getItem('optical-budget.scenarios.v1');
    expect(() => saveScenario({ ...DEFAULT_SCENARIO, reserve: -1 })).toThrow();
    expect(localStorage.getItem('optical-budget.scenarios.v1')).toBe(before);
  });
  it('ignores corrupt persisted input instead of throwing', () => {
    localStorage.setItem('optical-budget.scenarios.v1', '{"polluted":true}');
    expect(readScenarios()).toEqual([]);
    localStorage.setItem('optical-budget.scenarios.v1', '{not json');
    expect(readScenarios()).toEqual([]);
    localStorage.setItem('optical-budget.scenarios.v1', 'x'.repeat(1_400_000));
    expect(readScenarios()).toEqual([]);
  });
  it('keeps the valid entries and self-heals when one stored entry is corrupt', () => {
    const good = { ...DEFAULT_SCENARIO, name: 'Bueno' };
    localStorage.setItem(
      'optical-budget.scenarios.v1',
      JSON.stringify([{ evil: true, __proto__: { x: 1 } }, good, { ...good, reserve: -5 }]),
    );
    expect(readScenarios().map((s) => s.name)).toEqual(['Bueno']);
    // A corrupt library never blocks saving: the next save rewrites a clean list.
    const saved = saveScenario({ ...DEFAULT_SCENARIO, name: 'Nuevo' });
    expect(saved.map((s) => s.name)).toEqual(['Nuevo', 'Bueno']);
    expect(JSON.parse(localStorage.getItem('optical-budget.scenarios.v1')!)).toHaveLength(2);
  });
  it('treats names that differ only by spaces or case as the same design', () => {
    saveScenario({ ...DEFAULT_SCENARIO, name: 'Red Norte' });
    saveScenario({ ...DEFAULT_SCENARIO, name: '  red norte ', reserve: 5 });
    const list = readScenarios();
    expect(list).toHaveLength(1);
    expect(list[0].reserve).toBe(5);
  });
  it('keeps at most ten designs', () => {
    for (let i = 0; i < 12; i++) saveScenario({ ...DEFAULT_SCENARIO, name: `Link ${i}` });
    expect(readScenarios()).toHaveLength(10);
  });
});
