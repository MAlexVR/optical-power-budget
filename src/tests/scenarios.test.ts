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
  it('rejects corrupt persisted input', () => {
    localStorage.setItem('optical-budget.scenarios.v1', '{"polluted":true}');
    expect(() => readScenarios()).toThrow();
  });
  it('keeps at most ten designs', () => {
    for (let i = 0; i < 12; i++) saveScenario({ ...DEFAULT_SCENARIO, name: `Link ${i}` });
    expect(readScenarios()).toHaveLength(10);
  });
});
