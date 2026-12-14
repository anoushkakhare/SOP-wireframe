import { create } from 'zustand';

const ACTIVE_MD_PRESET_KEY = 'sop_md_active_preset_id';
export const DEFAULT_MD_APPLIED_SESSION_KEY = 'sop_md_default_preset_applied';

function loadSessionActivePresetId(): string | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(ACTIVE_MD_PRESET_KEY);
    }
  } catch {}
  return null;
}

interface MasterDataPresetStoreState {
  activePresetId: string | null;
  isSaveModalOpen: boolean;
  setActivePresetId: (id: string | null) => void;
  openSaveModal: () => void;
  closeSaveModal: () => void;
}

export const useMasterDataPresetStore = create<MasterDataPresetStoreState>((set) => ({
  activePresetId: loadSessionActivePresetId(),
  isSaveModalOpen: false,

  setActivePresetId: (id) => {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        if (id) {
          window.sessionStorage.setItem(ACTIVE_MD_PRESET_KEY, id);
        } else {
          window.sessionStorage.removeItem(ACTIVE_MD_PRESET_KEY);
        }
      }
    } catch {}
    set({ activePresetId: id });
  },

  openSaveModal: () => set({ isSaveModalOpen: true }),
  closeSaveModal: () => set({ isSaveModalOpen: false }),
}));
