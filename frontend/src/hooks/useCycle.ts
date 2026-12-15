import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cycleService } from '../services/cycleService';
import { CycleActionName } from '../types';
import { getSnapshots } from '@shared/snapshots';

export const CYCLE_QUERY_KEY = ['cycle-state'] as const;
export const SNAPSHOTS_QUERY_KEY = ['cycle-snapshots'] as const;

export function useSnapshots() {
  return useQuery({
    queryKey: SNAPSHOTS_QUERY_KEY,
    queryFn: () => cycleService.getSnapshots(),
    initialData: getSnapshots,
    staleTime: 1000 * 60 * 5,
  });
}

export function useCycle() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: CYCLE_QUERY_KEY,
    queryFn: () => cycleService.getState(),
    staleTime: 1000 * 30,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: CYCLE_QUERY_KEY });
  };

  const freezeMutation = useMutation({
    mutationFn: (note?: string) => cycleService.freeze(note),
    onSuccess: (data) => {
      queryClient.setQueryData(CYCLE_QUERY_KEY, data);
    },
  });

  const unfreezeMutation = useMutation({
    mutationFn: (note?: string) => cycleService.unfreeze(note),
    onSuccess: (data) => {
      queryClient.setQueryData(CYCLE_QUERY_KEY, data);
    },
  });

  const lockMutation = useMutation({
    mutationFn: (note?: string) => cycleService.lock(note),
    onSuccess: (data) => {
      queryClient.setQueryData(CYCLE_QUERY_KEY, data);
    },
  });

  const runActionMutation = useMutation({
    mutationFn: (name: CycleActionName) => cycleService.runAction(name),
    onSuccess: (data) => {
      queryClient.setQueryData(CYCLE_QUERY_KEY, data);
    },
  });

  const demoSignoffMutation = useMutation({
    mutationFn: () => cycleService.demoCompleteSignoff(),
    onSuccess: (data) => {
      queryClient.setQueryData(['data-review-readiness'], data);
      queryClient.invalidateQueries({ queryKey: ['data-review-readiness'] });
      queryClient.invalidateQueries({ queryKey: ['data-review-pipeline'] });
      queryClient.invalidateQueries({ queryKey: ['data-review-validation'] });
      invalidate();
    },
  });

  return {
    cycle: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    freeze: freezeMutation.mutateAsync,
    isFreezing: freezeMutation.isPending,
    unfreeze: unfreezeMutation.mutateAsync,
    isUnfreezing: unfreezeMutation.isPending,
    lock: lockMutation.mutateAsync,
    isLocking: lockMutation.isPending,
    runAction: runActionMutation.mutateAsync,
    runningAction: runActionMutation.isPending ? runActionMutation.variables : null,
    demoCompleteSignoff: demoSignoffMutation.mutateAsync,
    isDemoSignoffPending: demoSignoffMutation.isPending,
  };
}

