import assert from 'node:assert/strict';
import { PresetRepository } from '../repositories/presetRepository';
import { PresetService } from './presetService';

async function runTests() {
  const repo = new PresetRepository();
  const service = new PresetService(repo);
  const userId = 'usr_test_presets';

  const baseFilters = {
    scope: ['cat_bw'],
    apg: [],
    planningCycle: 'Current cycle',
    activity: 'Demand driver',
    timeRange: null,
  };

  // 1. Create first preset as default
  const p1 = await service.createPreset(userId, {
    name: 'Beauty & Wellbeing · Month',
    isDefault: true,
    filters: baseFilters,
    view: { productLevel: 3, timeGrain: 'month', measure: 'units', customerView: 'apg' },
  });
  assert.equal(p1.isDefault, true);

  // 2. Unique name rule (case-insensitive + trimmed)
  await assert.rejects(
    () =>
      service.createPreset(userId, {
        name: '  beauty & wellbeing · month ',
        isDefault: false,
        filters: baseFilters,
        view: null,
      }),
    (err: any) => err.statusCode === 409
  );

  // 3. Single-default rule: creating another default clears the previous default
  const p2 = await service.createPreset(userId, {
    name: 'Second Preset',
    isDefault: true,
    filters: baseFilters,
    view: null,
  });
  assert.equal(p2.isDefault, true);
  const listAfterP2 = await service.listPresets(userId);
  const defaultsAfterP2 = listAfterP2.filter((p) => p.isDefault);
  assert.equal(defaultsAfterP2.length, 1);
  assert.equal(defaultsAfterP2[0].id, p2.id);

  // 4. Updating p1 to default clears p2
  await service.updatePreset(p1.id, userId, { isDefault: true });
  const listAfterUpdate = await service.listPresets(userId);
  const defaultsAfterUpdate = listAfterUpdate.filter((p) => p.isDefault);
  assert.equal(defaultsAfterUpdate.length, 1);
  assert.equal(defaultsAfterUpdate[0].id, p1.id);

  // 5. Max 20 presets per user
  for (let i = 3; i <= 20; i++) {
    await service.createPreset(userId, {
      name: `Preset ${i}`,
      isDefault: false,
      filters: baseFilters,
      view: null,
    });
  }
  await assert.rejects(
    () =>
      service.createPreset(userId, {
        name: 'Preset 21',
        isDefault: false,
        filters: baseFilters,
        view: null,
      }),
    /Maximum of 20 presets/
  );

  console.log('✓ All PresetService tests passed (unique-name, single-default, max-20)!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

