import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { scenarioService } from '../services/scenarioService';
import { useScenarioStore } from '../store/scenarioStore';
import { CreateScenarioDto, Scenario, UpdateScenarioDto } from '../types';

const SUMMARY_KEYS = ['kpis', 'forecast-line', 'forecast-lines', 'stacked-bar', 'waterfall', 'buildup', 'treemap', 'table'];

export function useScenarios() {
  const queryClient = useQueryClient();
  const { setScenarios, setActiveScenario, activeScenario, isBaselineOnly } = useScenarioStore();

  const invalidateSummary = () => {
    for (const key of SUMMARY_KEYS) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };

  const query = useQuery({
    queryKey: ['scenarios'],
    queryFn: async () => {
      const data = await scenarioService.list();
      setScenarios(data);
      const current = useScenarioStore.getState();
      if (!current.isBaselineOnly) {
        if (current.activeScenario) {
          const refreshed = data.find((s) => s.id === current.activeScenario?.id);
          if (refreshed) setActiveScenario(refreshed);
        } else {
          const committed = data.find((s) => s.status === 'committed');
          if (committed) setActiveScenario(committed);
        }
      }
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (dto: CreateScenarioDto) => scenarioService.create(dto),
    onSuccess: (newScenario: Scenario) => {
      queryClient.invalidateQueries({ queryKey: ['scenarios'] });
      setActiveScenario(newScenario);
      invalidateSummary();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateScenarioDto }) => scenarioService.update(id, dto),
    onSuccess: (updated: Scenario) => {
      queryClient.invalidateQueries({ queryKey: ['scenarios'] });
      if (activeScenario?.id === updated.id) {
        setActiveScenario(updated);
      }
      invalidateSummary();
    },
  });

  const commitMutation = useMutation({
    mutationFn: (id: string) => scenarioService.commit(id),
    onSuccess: (committed: Scenario) => {
      queryClient.invalidateQueries({ queryKey: ['scenarios'] });
      setActiveScenario(committed);
      invalidateSummary();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => scenarioService.delete(id),
    onSuccess: (_resp, id) => {
      queryClient.invalidateQueries({ queryKey: ['scenarios'] });
      if (activeScenario?.id === id) {
        const remaining = useScenarioStore.getState().scenarios.filter((s) => s.id !== id);
        const committed = remaining.find((s) => s.status === 'committed') || null;
        setActiveScenario(committed);
      }
      invalidateSummary();
    },
  });

  return {
    scenarios: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    isBaselineOnly,
    createScenario: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    createError: createMutation.error,
    updateScenario: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    commitScenario: commitMutation.mutateAsync,
    isCommitting: commitMutation.isPending,
    deleteScenario: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}

