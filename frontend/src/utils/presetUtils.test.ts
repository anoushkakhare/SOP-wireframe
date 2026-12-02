import { describe, it, expect } from 'vitest';
import {
  computeTargetProductLevel,
  isPresetModified,
  resolvePresetScope,
  serializePresetData,
  suggestPresetName,
} from './presetUtils';
import { HierarchyNode, Preset } from '../types';

const NODES: HierarchyNode[] = [
  { id: 'cat_bw', name: 'Beauty & Wellbeing', level: 1, parentId: null },
  { id: 'sop_hc', name: 'Hair Care', level: 2, parentId: 'cat_bw' },
  { id: 'br_dove', name: 'Dove', level: 3, parentId: 'sop_hc' },
  { id: 'fu_dove_200', name: 'Dove Shampoo 200ml', level: 5, parentId: 'br_dove' },
];

describe('presetUtils', () => {
  it('serializes preset with optional view and timeRange', () => {
    const withViewOnly = serializePresetData({
      scope: ['cat_bw'],
      apg: ['APG-1'],
      planningCycle: 'MRF',
      activity: 'Business activity',
      timeRange: [0, 11],
      startDate: '2026-01',
      endDate: '2026-12',
      productLevel: 3,
      timeGrain: 'month',
      measure: 'cases',
      customerView: 'apg',
      includeView: true,
      includeTimeRange: false,
    });

    expect(withViewOnly.filters.timeRange).toBeNull();
    expect(withViewOnly.filters.scope).toEqual(['cat_bw']);
    expect(withViewOnly.view).toEqual({
      productLevel: 3,
      timeGrain: 'month',
      measure: 'cases',
      customerView: 'apg',
    });

    const withTimeNoView = serializePresetData({
      scope: [],
      apg: [],
      planningCycle: 'Current cycle',
      activity: 'Demand driver',
      timeRange: [2, 8],
      startDate: '2026-03',
      endDate: '2026-09',
      productLevel: 2,
      timeGrain: 'quarter',
      measure: 'units',
      customerView: 'apg',
      includeView: false,
      includeTimeRange: true,
    });

    expect(withTimeNoView.view).toBeNull();
    expect(withTimeNoView.filters.timeRange).toEqual({
      timeRange: [2, 8],
      startDate: '2026-03',
      endDate: '2026-09',
    });
  });

  it('suggests concise name from scope and grain within 40 chars', () => {
    const name = suggestPresetName({
      scope: ['cat_bw'],
      apg: [],
      timeGrain: 'month',
      hierarchyNodes: NODES,
    });
    expect(name).toBe('Beauty & Wellbeing · Month');
    expect(name.length).toBeLessThanOrEqual(40);
  });

  it('resolves missing hierarchy items and auto-corrects productLevel via allowedLevels', () => {
    const { validScope, missingCount } = resolvePresetScope(['br_dove', 'deleted_id'], NODES);
    expect(validScope).toEqual(['br_dove']);
    expect(missingCount).toBe(1);

    // br_dove is level 3 -> level 1 is disallowed, snaps to 3
    expect(computeTargetProductLevel(1, validScope, NODES)).toBe(3);
    expect(computeTargetProductLevel(4, validScope, NODES)).toBe(4);
  });

  it('detects modified state comparing only fields included in the preset', () => {
    const preset: Preset = {
      id: 'p1',
      name: 'Test',
      isDefault: false,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      filters: {
        scope: ['cat_bw', 'br_dove'],
        apg: ['APG-1'],
        planningCycle: 'Current cycle',
        activity: 'Demand driver',
        timeRange: null,
      },
      view: null,
    };

    const baseCurrent = {
      scope: ['br_dove', 'cat_bw'], // different order, same set
      apg: ['APG-1'],
      appliedFilters: {
        planningCycle: 'Current cycle',
        activity: 'Demand driver',
        timeRange: [5, 10] as [number, number],
        startDate: '2026-06',
        endDate: '2026-11',
      },
      productLevel: 5 as const,
      timeGrain: 'quarter' as const,
      measure: 'value' as const,
      customerView: 'apg' as const,
    };

    // timeRange and view are null in preset, so changing them does NOT mark modified
    expect(isPresetModified(preset, baseCurrent)).toBe(false);

    // Changing apg DOES mark modified
    expect(isPresetModified(preset, { ...baseCurrent, apg: ['APG-2'] })).toBe(true);

    // When preset includes view and timeRange, changing them marks modified
    const fullPreset: Preset = {
      ...preset,
      filters: {
        ...preset.filters,
        timeRange: { timeRange: [5, 10], startDate: '2026-06', endDate: '2026-11' },
      },
      view: { productLevel: 5, timeGrain: 'quarter', measure: 'value', customerView: 'apg' },
    };
    expect(isPresetModified(fullPreset, baseCurrent)).toBe(false);
    expect(isPresetModified(fullPreset, { ...baseCurrent, measure: 'cases' })).toBe(true);
    expect(
      isPresetModified(fullPreset, {
        ...baseCurrent,
        appliedFilters: { ...baseCurrent.appliedFilters, endDate: '2026-12' },
      })
    ).toBe(true);
  });
});

