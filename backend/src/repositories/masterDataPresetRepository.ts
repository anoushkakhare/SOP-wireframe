import masterDataPresetsData from '../data/masterDataPresets.json';
import { MasterDataPreset } from '../types';

export class MasterDataPresetRepository {
  private presets: MasterDataPreset[] = (masterDataPresetsData as MasterDataPreset[]).map((p) => ({
    ...p,
    categories: [...p.categories],
    brands: [...p.brands],
  }));

  async listByUser(userId: string): Promise<MasterDataPreset[]> {
    return this.presets.filter((p) => p.userId === userId);
  }

  async findById(id: string, userId: string): Promise<MasterDataPreset | undefined> {
    return this.presets.find((p) => p.id === id && p.userId === userId);
  }

  async findByNameForUser(
    name: string,
    userId: string,
    excludeId?: string
  ): Promise<MasterDataPreset | undefined> {
    const target = name.trim().toLowerCase();
    return this.presets.find(
      (p) =>
        p.userId === userId &&
        p.id !== excludeId &&
        p.name.trim().toLowerCase() === target
    );
  }

  async clearDefaultForUser(userId: string, excludeId?: string): Promise<void> {
    for (const p of this.presets) {
      if (p.userId === userId && p.id !== excludeId && p.isDefault) {
        p.isDefault = false;
      }
    }
  }

  async create(preset: MasterDataPreset): Promise<MasterDataPreset> {
    if (preset.isDefault && preset.userId) {
      await this.clearDefaultForUser(preset.userId, preset.id);
    }
    this.presets.unshift(preset);
    return preset;
  }

  async update(
    id: string,
    userId: string,
    updates: Partial<MasterDataPreset>
  ): Promise<MasterDataPreset | undefined> {
    const index = this.presets.findIndex((p) => p.id === id && p.userId === userId);
    if (index === -1) return undefined;
    if (updates.isDefault) {
      await this.clearDefaultForUser(userId, id);
    }
    this.presets[index] = {
      ...this.presets[index],
      ...updates,
      id,
      userId,
    };
    return this.presets[index];
  }

  async delete(id: string, userId: string): Promise<boolean> {
    const index = this.presets.findIndex((p) => p.id === id && p.userId === userId);
    if (index === -1) return false;
    this.presets.splice(index, 1);
    return true;
  }
}

export const masterDataPresetRepository = new MasterDataPresetRepository();
