import { request, ApiError } from './apiClient';
import {
  CreateMasterDataPresetDto,
  MasterDataPreset,
  UpdateMasterDataPresetDto,
} from '../types';

const isDemoMode = (): boolean =>
  import.meta.env.VITE_DEMO_MODE !== 'false';

const MAX_PRESETS = 20;
const MAX_NAME_LENGTH = 40;

function getDemoUserId(): string {
  try {
    const raw = localStorage.getItem('sop_user');
    if (raw) {
      const user = JSON.parse(raw);
      if (user?.id) return String(user.id);
    }
  } catch {}
  return 'default';
}

function getDemoStorageKey(): string {
  return `sop_demo_md_presets_${getDemoUserId()}`;
}

function createSeededDemoPresets(userId: string): MasterDataPreset[] {
  const now = new Date().toISOString();
  return [
    {
      id: `md_preset_seed_${userId}_1`,
      userId,
      name: 'Beauty & Wellbeing',
      isDefault: false,
      createdAt: now,
      updatedAt: now,
      categories: ['Beauty & Wellbeing'],
      brands: [],
    },
    {
      id: `md_preset_seed_${userId}_2`,
      userId,
      name: 'Home & Personal Care',
      isDefault: false,
      createdAt: now,
      updatedAt: now,
      categories: ['Home Care', 'Personal Care'],
      brands: [],
    },
  ];
}

function readDemoPresets(): MasterDataPreset[] {
  const key = getDemoStorageKey();
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      const seeded = createSeededDemoPresets(getDemoUserId());
      localStorage.setItem(key, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as MasterDataPreset[];
  } catch {
    return [];
  }
}

function writeDemoPresets(presets: MasterDataPreset[]): void {
  try {
    localStorage.setItem(getDemoStorageKey(), JSON.stringify(presets));
  } catch {}
}

export const masterDataPresetService = {
  async list(): Promise<MasterDataPreset[]> {
    if (isDemoMode()) {
      return readDemoPresets();
    }
    return request<MasterDataPreset[]>('/master-data-presets');
  },

  async create(dto: CreateMasterDataPresetDto): Promise<MasterDataPreset> {
    if (isDemoMode()) {
      const list = readDemoPresets();
      const name = (dto.name || '').trim();
      if (!name) throw new ApiError('Preset name is required', 400);
      if (name.length > MAX_NAME_LENGTH) {
        throw new ApiError(`Preset name must be ${MAX_NAME_LENGTH} characters or less`, 400);
      }
      if (list.length >= MAX_PRESETS) {
        throw new ApiError(`Maximum of ${MAX_PRESETS} presets reached`, 400);
      }
      if (list.some((p) => p.name.trim().toLowerCase() === name.toLowerCase())) {
        throw new ApiError(`A preset named "${name}" already exists`, 409);
      }
      const now = new Date().toISOString();
      const created: MasterDataPreset = {
        id: `md_preset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId: getDemoUserId(),
        name,
        isDefault: Boolean(dto.isDefault),
        createdAt: now,
        updatedAt: now,
        categories: [...dto.categories],
        brands: [...dto.brands],
      };
      const next = [
        created,
        ...list.map((p) => (created.isDefault ? { ...p, isDefault: false } : p)),
      ];
      writeDemoPresets(next);
      return created;
    }

    return request<MasterDataPreset>('/master-data-presets', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },

  async update(id: string, dto: UpdateMasterDataPresetDto): Promise<MasterDataPreset> {
    if (isDemoMode()) {
      const list = readDemoPresets();
      const idx = list.findIndex((p) => p.id === id);
      if (idx === -1) throw new ApiError('Preset not found', 404);

      let nextName = list[idx].name;
      if (dto.name !== undefined) {
        const trimmed = dto.name.trim();
        if (!trimmed) throw new ApiError('Preset name is required', 400);
        if (trimmed.length > MAX_NAME_LENGTH) {
          throw new ApiError(`Preset name must be ${MAX_NAME_LENGTH} characters or less`, 400);
        }
        if (list.some((p) => p.id !== id && p.name.trim().toLowerCase() === trimmed.toLowerCase())) {
          throw new ApiError(`A preset named "${trimmed}" already exists`, 409);
        }
        nextName = trimmed;
      }

      const updated: MasterDataPreset = {
        ...list[idx],
        ...(dto.categories !== undefined ? { categories: [...dto.categories] } : {}),
        ...(dto.brands !== undefined ? { brands: [...dto.brands] } : {}),
        ...(dto.isDefault !== undefined ? { isDefault: Boolean(dto.isDefault) } : {}),
        name: nextName,
        updatedAt: new Date().toISOString(),
      };

      const next = list.map((p) => {
        if (p.id === id) return updated;
        if (updated.isDefault && p.isDefault) return { ...p, isDefault: false };
        return p;
      });
      writeDemoPresets(next);
      return updated;
    }

    return request<MasterDataPreset>(`/master-data-presets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(dto),
    });
  },

  async delete(id: string): Promise<{ success: boolean; message: string }> {
    if (isDemoMode()) {
      const list = readDemoPresets();
      const next = list.filter((p) => p.id !== id);
      writeDemoPresets(next);
      return { success: true, message: 'Preset deleted successfully' };
    }

    return request<{ success: boolean; message: string }>(`/master-data-presets/${id}`, {
      method: 'DELETE',
    });
  },
};
