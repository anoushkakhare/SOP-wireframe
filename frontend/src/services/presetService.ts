import { request, ApiError } from './apiClient';
import { Preset, CreatePresetDto, UpdatePresetDto } from '../types';

const isDemoMode = (): boolean =>
  Boolean(import.meta.env.VITE_DEMO_MODE && import.meta.env.VITE_DEMO_MODE !== 'false');

const MAX_PRESETS = 20;
const MAX_NAME_LENGTH = 40;

function getDemoStorageKey(): string {
  try {
    const raw = localStorage.getItem('sop_user');
    if (raw) {
      const user = JSON.parse(raw);
      if (user?.id) return `sop_demo_presets_${user.id}`;
    }
  } catch {}
  return 'sop_demo_presets_default';
}

function readDemoPresets(): Preset[] {
  try {
    const raw = localStorage.getItem(getDemoStorageKey());
    return raw ? (JSON.parse(raw) as Preset[]) : [];
  } catch {
    return [];
  }
}

function writeDemoPresets(presets: Preset[]): void {
  try {
    localStorage.setItem(getDemoStorageKey(), JSON.stringify(presets));
  } catch {}
}

export const presetService = {
  async list(): Promise<Preset[]> {
    if (isDemoMode()) {
      return readDemoPresets();
    }
    return request<Preset[]>('/presets');
  },

  async create(dto: CreatePresetDto): Promise<Preset> {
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
      const created: Preset = {
        id: `preset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name,
        isDefault: Boolean(dto.isDefault),
        createdAt: now,
        updatedAt: now,
        filters: dto.filters,
        view: dto.view ?? null,
      };
      const next = [
        created,
        ...list.map((p) => (created.isDefault ? { ...p, isDefault: false } : p)),
      ];
      writeDemoPresets(next);
      return created;
    }

    return request<Preset>('/presets', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },

  async update(id: string, dto: UpdatePresetDto): Promise<Preset> {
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

      const updated: Preset = {
        ...list[idx],
        ...(dto.filters !== undefined ? { filters: dto.filters } : {}),
        ...(dto.view !== undefined ? { view: dto.view } : {}),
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

    return request<Preset>(`/presets/${id}`, {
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

    return request<{ success: boolean; message: string }>(`/presets/${id}`, {
      method: 'DELETE',
    });
  },
};

