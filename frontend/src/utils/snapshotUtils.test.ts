import { describe, it, expect, beforeEach } from 'vitest';
import { getSnapshots } from '@shared/snapshots';
import {
  buildSnapshotPickerOptions,
  formatSnapshotHorizon,
  parseSnapshotParam,
  toSnapshotUrlParam,
} from './snapshotUtils';
import {
  getSnapshotHorizonRangeForGrain,
  isPeriodInHorizon,
  isYearInHorizon,
} from './dateRange';
import { useViewStore } from '../store/viewStore';

describe('snapshotUtils & horizon clamping', () => {
  beforeEach(() => {
    useViewStore.getState().setSnapshotId(null);
    useViewStore.getState().setPreSnapshotTimeFilter(null);
  });

  it('orders MRF 1226 · Current first, then frozen snapshots newest first', () => {
    const options = buildSnapshotPickerOptions(getSnapshots());
    expect(options[0].value).toBe('');
    expect(options[0].label).toBe('MRF 1226 · Current');
    expect(options[1].value).toBe('MRF 1126');
    expect(options[1].label).toBe('MRF 1126 · Nov 2026-Dec 2027 · 14 months');

    const sep = options.find((o) => o.value === 'MRF 0926');
    expect(sep?.label).toBe('MRF 0926 · Sep 2026-Dec 2027 · 16 months');
    expect(options[options.length - 1].value).toBe('MRF 0126');
  });

  it('parses and formats URL snapshot param', () => {
    expect(parseSnapshotParam('MRF0926')).toBe('MRF 0926');
    expect(parseSnapshotParam('MRF 0926')).toBe('MRF 0926');
    expect(parseSnapshotParam('MRF1226')).toBeNull();
    expect(parseSnapshotParam(null)).toBeNull();
    expect(toSnapshotUrlParam('MRF 0926')).toBe('MRF0926');
    expect(toSnapshotUrlParam(null)).toBeNull();
    expect(formatSnapshotHorizon('2026-09', '2027-12')).toBe('Sep 2026-Dec 2027');
  });

  it('clamps month range and period membership to MRF 0926 horizon (Sep 2026-Dec 2027)', () => {
    const clamped = getSnapshotHorizonRangeForGrain('2026-09', '2027-12', 'month');
    expect(clamped.from).toBe('Sep 2026');
    expect(clamped.to).toBe('Dec 2027');
    expect(clamped.range[1] - clamped.range[0] + 1).toBe(16);

    expect(isPeriodInHorizon('Aug 2026', 'month', '2026-09', '2027-12')).toBe(false);
    expect(isPeriodInHorizon('Sep 2026', 'month', '2026-09', '2027-12')).toBe(true);
    expect(isPeriodInHorizon('Dec 2027', 'month', '2026-09', '2027-12')).toBe(true);
    expect(isYearInHorizon(2025, '2026-09', '2027-12')).toBe(false);
    expect(isYearInHorizon(2026, '2026-09', '2027-12')).toBe(true);
  });

  it('stores snapshot selection in viewStore as single source of truth', () => {
    useViewStore.getState().setSnapshotId('MRF0926');
    expect(useViewStore.getState().snapshotId).toBe('MRF 0926');
    useViewStore.getState().setSnapshotId('MRF 1226');
    expect(useViewStore.getState().snapshotId).toBeNull();
  });
});

