import { create } from 'zustand';
import { Scenario } from '../types';

interface ScenarioState {
  activeScenario: Scenario | null;
  isBaselineOnly: boolean;
  scenarios: Scenario[];
  setActiveScenario: (scenario: Scenario | null) => void;
  setBaselineOnly: () => void;
  setScenarios: (scenarios: Scenario[]) => void;
  addScenario: (scenario: Scenario) => void;
  updateScenarioInList: (scenario: Scenario) => void;
  removeScenarioFromList: (id: string) => void;
}

function dedupeScenarios(scenarios: Scenario[]): Scenario[] {
  const seen = new Set<string>();
  return scenarios.filter((s) => {
    if (seen.has(s.id)) return false;
    seen.add(s.id);
    return true;
  });
}

export const useScenarioStore = create<ScenarioState>((set) => ({
  activeScenario: null,
  isBaselineOnly: false,
  scenarios: [],

  setActiveScenario: (scenario) => set({ activeScenario: scenario, isBaselineOnly: false }),
  setBaselineOnly: () => set({ activeScenario: null, isBaselineOnly: true }),
  setScenarios: (scenarios) => set({ scenarios: dedupeScenarios(scenarios) }),
  addScenario: (scenario) =>
    set((s) => ({ scenarios: dedupeScenarios([scenario, ...s.scenarios]) })),
  updateScenarioInList: (updated) =>
    set((s) => ({
      scenarios: s.scenarios.map((item) => (item.id === updated.id ? updated : item)),
      activeScenario: s.activeScenario?.id === updated.id ? updated : s.activeScenario,
    })),
  removeScenarioFromList: (id) =>
    set((s) => ({
      scenarios: s.scenarios.filter((item) => item.id !== id),
      activeScenario: s.activeScenario?.id === id ? null : s.activeScenario,
    })),
}));

