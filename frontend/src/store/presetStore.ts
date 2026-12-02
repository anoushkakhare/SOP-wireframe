import { create } from 'zustand';
import { PresetFilters, PresetView } from '../types';

const ACTIVE_PRESET_KEY = 'sop_active_preset_id';
export const DEFAULT_APPLIED_SESSION_KEY = 'sop_default_preset_applied';

function loadSessionActivePresetId(): string | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(ACTIVE_PRESET_KEY);
    }
  } catch {}
  return null;
}

export interface SavePresetPayload {
  filters: PresetFilters;
  view: PresetView;
  fromDrawer?: boolean;
  onAfterSave?: () => void;
}

interface PresetStoreState {
  activePresetId: string | null;
  saveModalPayload: SavePresetPayload | null;
  setActivePresetId: (id: string | null) => void;
  openSavePresetModal: (payload: SavePresetPayload) => void;
  closeSavePresetModal: () => void;
}

export const usePresetStore = create<PresetStoreState>((set) => ({
  activePresetId: loadSessionActivePresetId(),
  saveModalPayload: null,

  setActivePresetId: (id) => {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        if (id) {
          window.sessionStorage.setItem(ACTIVE_PRESET_KEY, id);
        } else {
          window.sessionStorage.removeItem(ACTIVE_PRESET_KEY);
        }
      }
    } catch {}
    set({ activePresetId: id });
  },

  openSavePresetModal: (payload) => set({ saveModalPayload: payload }),
  closeSavePresetModal: () => set({ saveModalPayload: null }),
}));

