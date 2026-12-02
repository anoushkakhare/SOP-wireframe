import { presetRepository, PresetRepository } from '../repositories/presetRepository';
import { Preset, CreatePresetDto, UpdatePresetDto } from '../types';

const MAX_PRESETS_PER_USER = 20;
const MAX_NAME_LENGTH = 40;

function makeError(message: string, statusCode: number): Error {
  const err: any = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export class PresetService {
  constructor(private repo: PresetRepository = presetRepository) {}

  async listPresets(userId: string): Promise<Preset[]> {
    return this.repo.listByUser(userId);
  }

  async createPreset(userId: string, dto: CreatePresetDto): Promise<Preset> {
    const trimmedName = (dto.name || '').trim();
    if (!trimmedName) {
      throw makeError('Preset name is required', 400);
    }
    if (trimmedName.length > MAX_NAME_LENGTH) {
      throw makeError(`Preset name must be ${MAX_NAME_LENGTH} characters or less`, 400);
    }

    const existingList = await this.repo.listByUser(userId);
    if (existingList.length >= MAX_PRESETS_PER_USER) {
      throw makeError(`Maximum of ${MAX_PRESETS_PER_USER} presets reached`, 400);
    }

    const duplicate = await this.repo.findByNameForUser(trimmedName, userId);
    if (duplicate) {
      throw makeError(`A preset named "${trimmedName}" already exists`, 409);
    }

    const now = new Date().toISOString();
    const newPreset: Preset = {
      id: `preset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      name: trimmedName,
      isDefault: Boolean(dto.isDefault),
      createdAt: now,
      updatedAt: now,
      filters: dto.filters,
      view: dto.view ?? null,
    };

    return this.repo.create(newPreset);
  }

  async updatePreset(id: string, userId: string, dto: UpdatePresetDto): Promise<Preset> {
    const existing = await this.repo.findById(id, userId);
    if (!existing) {
      throw makeError('Preset not found', 404);
    }

    const updates: Partial<Preset> = {
      updatedAt: new Date().toISOString(),
    };

    if (dto.name !== undefined) {
      const trimmedName = dto.name.trim();
      if (!trimmedName) {
        throw makeError('Preset name is required', 400);
      }
      if (trimmedName.length > MAX_NAME_LENGTH) {
        throw makeError(`Preset name must be ${MAX_NAME_LENGTH} characters or less`, 400);
      }
      const duplicate = await this.repo.findByNameForUser(trimmedName, userId, id);
      if (duplicate) {
        throw makeError(`A preset named "${trimmedName}" already exists`, 409);
      }
      updates.name = trimmedName;
    }

    if (dto.isDefault !== undefined) {
      updates.isDefault = Boolean(dto.isDefault);
    }
    if (dto.filters !== undefined) {
      updates.filters = dto.filters;
    }
    if (dto.view !== undefined) {
      updates.view = dto.view;
    }

    const updated = await this.repo.update(id, userId, updates);
    if (!updated) {
      throw makeError('Preset not found', 404);
    }
    return updated;
  }

  async deletePreset(id: string, userId: string): Promise<boolean> {
    const deleted = await this.repo.delete(id, userId);
    if (!deleted) {
      throw makeError('Preset not found', 404);
    }
    return true;
  }
}

export const presetService = new PresetService();

