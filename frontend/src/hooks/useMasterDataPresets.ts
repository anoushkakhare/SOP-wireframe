import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { masterDataPresetService } from '../services/masterDataPresetService';
import { useMasterDataPresetStore } from '../store/masterDataPresetStore';
import { useMasterDataNavStore } from '../pages/masterData/sections';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';
import { labels } from '../constants/labels';
import {
  CreateMasterDataPresetDto,
  MasterDataPreset,
  UpdateMasterDataPresetDto,
} from '../types';

function sameStringSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

export function isMasterDataPresetModified(
  preset: MasterDataPreset | null | undefined,
  categories: string[],
  brands: string[]
): boolean {
  if (!preset) return false;
  return (
    !sameStringSet(preset.categories || [], categories) ||
    !sameStringSet(preset.brands || [], brands)
  );
}

export function suggestMasterDataPresetName(
  categories: string[],
  brands: string[]
): string {
  const parts: string[] = [];
  if (categories.length === 1) {
    parts.push(categories[0]);
  } else if (categories.length > 1) {
    parts.push(`${categories.length} categories`);
  }
  if (brands.length === 1) {
    parts.push(brands[0]);
  } else if (brands.length > 1) {
    parts.push(`${brands.length} brands`);
  }
  return parts.length > 0 ? parts.join(' · ').slice(0, 40) : 'All categories';
}

export function useMasterDataPresets() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id || 'anon');
  const { activePresetId, setActivePresetId } = useMasterDataPresetStore();

  const query = useQuery({
    queryKey: ['master-data-presets', userId],
    queryFn: () => masterDataPresetService.list(),
  });

  const createMutation = useMutation({
    mutationFn: (dto: CreateMasterDataPresetDto) => masterDataPresetService.create(dto),
    onSuccess: (created: MasterDataPreset) => {
      queryClient.invalidateQueries({ queryKey: ['master-data-presets'] });
      setActivePresetId(created.id);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateMasterDataPresetDto }) =>
      masterDataPresetService.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master-data-presets'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => masterDataPresetService.delete(id),
    onSuccess: (_resp, id) => {
      queryClient.invalidateQueries({ queryKey: ['master-data-presets'] });
      if (activePresetId === id) {
        setActivePresetId(null);
      }
    },
  });

  const presets = query.data || [];
  const activePreset = presets.find((p) => p.id === activePresetId) || null;

  return {
    presets,
    activePreset,
    activePresetId,
    isLoading: query.isLoading,
    error: query.error,
    createPreset: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updatePreset: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deletePreset: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}

export function useApplyMasterDataPreset() {
  const { setActivePresetId } = useMasterDataPresetStore();
  const applyHeaderFilters = useMasterDataNavStore((s) => s.applyHeaderFilters);
  const clearHeaderFilters = useMasterDataNavStore((s) => s.clearHeaderFilters);
  const { addToast } = useUiStore();

  const applyPreset = useCallback(
    (preset: MasterDataPreset, options?: { toastMessage?: string }) => {
      applyHeaderFilters(preset.categories || [], preset.brands || []);
      setActivePresetId(preset.id);
      addToast(
        options?.toastMessage || labels.masterData.presets.toastApplied(preset.name),
        'success'
      );
    },
    [applyHeaderFilters, setActivePresetId, addToast]
  );

  const resetToAllData = useCallback(() => {
    clearHeaderFilters();
    setActivePresetId(null);
    addToast(labels.masterData.presets.toastCleared, 'info');
  }, [clearHeaderFilters, setActivePresetId, addToast]);

  return { applyPreset, resetToAllData };
}
