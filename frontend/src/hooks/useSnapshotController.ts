import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getSnapshotById } from '@shared/snapshots';
import { useViewStore } from '../store/viewStore';
import { useFilterStore } from '../store/filterStore';
import { useTableStore } from '../store/tableStore';
import {
  getDefaultRangeForGrain,
  getSnapshotHorizonRangeForGrain,
} from '../utils/dateRange';
import { parseSnapshotParam, toSnapshotUrlParam } from '../utils/snapshotUtils';

/**
 * Single controller for reading and switching the active forecast snapshot.
 * Keeps viewStore (single source of truth), URL query (?snapshot=MRF0926),
 * and time-horizon clamping in sync.
 */
export function useSnapshotController() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    snapshotId,
    timeGrain,
    compare,
    preSnapshotTimeFilter,
    setSnapshotId,
    setPreSnapshotTimeFilter,
    setTimeGrain,
    setCompare,
    resetActivity,
  } = useViewStore();
  const { appliedFilters, replaceAppliedFilters } = useFilterStore();
  const { discardEdits, setMode } = useTableStore();

  const activeSnapshot = snapshotId ? getSnapshotById(snapshotId) : undefined;
  const isSnapshotReadOnly = Boolean(activeSnapshot?.frozen);

  const selectSnapshot = useCallback(
    (rawId: string | null, options?: { syncUrl?: boolean; replaceUrl?: boolean }) => {
      const nextId = parseSnapshotParam(rawId);
      const syncUrl = options?.syncUrl !== false;

      if (nextId) {
        const snap = getSnapshotById(nextId);
        if (!snap) return;

        if (!snapshotId && !preSnapshotTimeFilter) {
          setPreSnapshotTimeFilter({
            timeGrain,
            timeRange: [...appliedFilters.timeRange] as [number, number],
            startDate: appliedFilters.startDate,
            endDate: appliedFilters.endDate,
          });
        }

        // Exit any active edit/activity state when entering read-only snapshot mode
        resetActivity();
        discardEdits();
        setMode('view');
        if (compare.on && compare.b === snap.id) {
          setCompare({ on: false, b: '' });
        }

        const clamped = getSnapshotHorizonRangeForGrain(
          snap.horizonStart,
          snap.horizonEnd,
          timeGrain
        );
        replaceAppliedFilters(
          {
            timeRange: clamped.range,
            startDate: clamped.from,
            endDate: clamped.to,
          },
          timeGrain
        );
        setSnapshotId(snap.id);

        if (syncUrl) {
          const urlVal = toSnapshotUrlParam(snap.id);
          const nextParams = new URLSearchParams(searchParams);
          if (urlVal) nextParams.set('snapshot', urlVal);
          setSearchParams(nextParams, { replace: options?.replaceUrl ?? false });
        }
      } else {
        // Restore live cycle view
        const saved = preSnapshotTimeFilter;
        const targetGrain = saved ? saved.timeGrain : timeGrain;
        if (saved) {
          setTimeGrain(saved.timeGrain);
          replaceAppliedFilters(
            {
              timeRange: saved.timeRange,
              startDate: saved.startDate,
              endDate: saved.endDate,
            },
            targetGrain
          );
        } else {
          const def = getDefaultRangeForGrain(targetGrain);
          replaceAppliedFilters(
            {
              timeRange: def.range,
              startDate: def.from,
              endDate: def.to,
            },
            targetGrain
          );
        }
        setPreSnapshotTimeFilter(null);
        setSnapshotId(null);

        if (syncUrl && searchParams.has('snapshot')) {
          const nextParams = new URLSearchParams(searchParams);
          nextParams.delete('snapshot');
          setSearchParams(nextParams, { replace: options?.replaceUrl ?? false });
        }
      }
    },
    [
      snapshotId,
      timeGrain,
      compare,
      preSnapshotTimeFilter,
      appliedFilters.timeRange,
      appliedFilters.startDate,
      appliedFilters.endDate,
      searchParams,
      setSearchParams,
      setSnapshotId,
      setPreSnapshotTimeFilter,
      setTimeGrain,
      setCompare,
      resetActivity,
      discardEdits,
      setMode,
      replaceAppliedFilters,
    ]
  );

  return {
    snapshotId,
    activeSnapshot,
    isSnapshotReadOnly,
    selectSnapshot,
  };
}

