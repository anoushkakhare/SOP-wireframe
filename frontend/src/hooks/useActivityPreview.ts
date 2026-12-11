import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityPreviewResponse,
  PlanningTableRow,
  ProductLevel,
  TableResponse,
} from '../types';
import { useViewStore } from '../store/viewStore';
import { useActivities } from './useActivities';

export function useActivityPreview(baseTableData?: TableResponse) {
  const { activityMode, activityDraft, productLevel, measure, timeGrain } = useViewStore();
  const { previewActivity, isPreviewing } = useActivities();

  const [previewData, setPreviewData] = useState<ActivityPreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isEditActivity = activityMode === 'edit' && Boolean(activityDraft?.scope);

  useEffect(() => {
    if (!isEditActivity || !activityDraft?.scope) {
      setPreviewData(null);
      setPreviewError(null);
      return;
    }

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      try {
        setPreviewError(null);
        const res = await previewActivity({
          scope: activityDraft.scope!,
          inputLevel: activityDraft.inputLevel || activityDraft.scope!.productLevel,
          uplift: activityDraft.uplift,
          overrides: activityDraft.overrides,
          measure,
          timeGrain,
        });
        setPreviewData(res);
      } catch (err: any) {
        setPreviewError(err?.message || 'Error previewing activity');
      }
    }, 250);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [
    isEditActivity,
    activityDraft?.scope,
    activityDraft?.inputLevel,
    activityDraft?.uplift,
    activityDraft?.overrides,
    measure,
    timeGrain,
    previewActivity,
  ]);

  const activityTableData: TableResponse | undefined = useMemo(() => {
    if (!isEditActivity || !previewData) return undefined;
    const hasErrors = Boolean(previewData.errors?.length);
    const groups = hasErrors ? [] : (previewData.rollupsByLevel?.[productLevel] || []);
    const period =
      baseTableData?.period?.length
        ? baseTableData.period
        : Object.keys(previewData.delta?.byPeriod || {});

    const levelStr: ProductLevel = productLevel >= 4 ? 'product' : 'brand';

    // In demo mode (or when previewData has no rollups without errors), derive scoped rows
    // from baseTableData and apply the draft uplift/overrides so the table stays populated.
    if (!hasErrors && groups.length === 0 && baseTableData) {
      const baseRows = baseTableData.rows || [];
      const rowCount = Math.max(1, baseRows.length);
      const uplift = activityDraft?.uplift;
      const overrides = activityDraft?.overrides || [];

      const rows: PlanningTableRow[] = baseRows.map((row) => {
        const actualFcst: Record<string, number> = {};
        const diffFcst: Record<string, number> = {};
        const selectedLine: Record<string, number> = {};
        const upliftLine: Record<string, number> = {};

        for (const m of period) {
          const baseVal = row.definitions?.actualFcst?.[m] ?? row.lines?.selected?.[m] ?? 0;
          const ov = overrides.find(
            (o) => o.level === productLevel && o.nodeId === row.id && o.period === m
          );
          let delta = 0;
          if (ov) {
            delta = ov.value;
          } else {
            const rawUplift = uplift?.byPeriod?.[m];
            if (rawUplift) {
              delta =
                uplift?.mode === 'pct'
                  ? baseVal * (rawUplift / 100)
                  : rawUplift / rowCount;
            }
          }
          actualFcst[m] = baseVal + delta;
          diffFcst[m] = delta;
          selectedLine[m] = baseVal + delta;
          upliftLine[m] = delta;
        }

        return {
          ...row,
          definitions: {
            ...row.definitions,
            actualFcst,
          },
          diffs: {
            ...row.diffs,
            actualFcst: diffFcst,
          },
          ...(row.lines
            ? {
                lines: {
                  ...row.lines,
                  selected: selectedLine,
                  activityUplift: upliftLine,
                },
              }
            : {}),
        };
      });

      return {
        ...baseTableData,
        period,
        rows,
      };
    }

    const rows: PlanningTableRow[] = groups.map((g: any) => {
      const sample = g.items?.[0] || {};
      const actualFcst: Record<string, number> = {};
      const opp: Record<string, number> = {};
      const rsk: Record<string, number> = {};
      const diffFcst: Record<string, number> = {};

      for (const m of period) {
        actualFcst[m] = g.periodSelectedForecast?.[m] ?? 0;
        opp[m] = g.periodOpportunity?.[m] ?? 0;
        rsk[m] = g.periodRisk?.[m] ?? 0;
        diffFcst[m] = g.periodActivityUplift?.[m] ?? 0;
      }

      return {
        id: g.id,
        category: sample.category || (productLevel === 1 ? g.name : undefined),
        sop: sample.sop || (productLevel === 2 ? g.name : undefined),
        brand: sample.brand || (productLevel === 3 ? g.name : undefined),
        forecastGroup: sample.forecastGroup || (productLevel === 4 ? g.name : undefined),
        forecastUnit: sample.forecastUnit || (productLevel === 5 ? g.name : undefined),
        customerGroup: activityDraft?.scope?.apgs?.join(', ') || 'All',
        customer: activityDraft?.scope?.apgs?.join(', ') || 'All',
        apg: activityDraft?.scope?.apgs?.join(', ') || 'All',
        unitsPerCase: sample.unitsPerCase || 12,
        price: sample.price || 100,
        pastActuals: g.periodActuals || {},
        definitions: {
          opportunity: opp,
          actualFcst,
          risk: rsk,
        },
        diffs: {
          actualFcst: diffFcst,
        },
        lines: {
          selected: g.periodSelectedForecast || {},
          activityUplift: g.periodActivityUplift || {},
          totalAssumptions: g.periodTotalAssumptions || {},
          totalAhead: g.periodTotalAhead || {},
          specialPack: g.periodSpecialPack || {},
          mixedBrand: g.periodMixedBrand || {},
          af: g.periodAf || {},
          actualsPY1: g.periodActualsPY1 || {},
          actualsPY2: g.periodActualsPY2 || {},
          growthCur: g.periodGrowthCur || {},
          growthPY: g.periodGrowthPY || {},
        },
      };
    });

    return {
      period,
      currentMonthIndex: baseTableData?.currentMonthIndex ?? 0,
      level: levelStr,
      productLevelNum: productLevel,
      rows,
      rowLabels: baseTableData?.rowLabels,
    };
  }, [
    isEditActivity,
    previewData,
    productLevel,
    baseTableData,
    activityDraft?.scope?.apgs,
    activityDraft?.uplift,
    activityDraft?.overrides,
  ]);

  // Mark overridden cells (${nodeId}:${period}) for PlanningTable
  const overriddenCells: Set<string> = useMemo(() => {
    const set = new Set<string>();
    if (!isEditActivity || !activityDraft?.overrides?.length) return set;
    for (const ov of activityDraft.overrides) {
      if (ov.level === productLevel) {
        set.add(`${ov.nodeId}:${ov.period}`);
      }
    }
    return set;
  }, [isEditActivity, activityDraft?.overrides, productLevel]);

  return {
    isEditActivity,
    previewData,
    isPreviewing,
    previewError,
    activityTableData,
    overriddenCells,
  };
}
