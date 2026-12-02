import React, { useMemo, useState } from 'react';
import { PlanningTableRow, ProductLevel } from '../../types';
import { TableMode, DraftCellEdit, makeDraftKey, useTableStore } from '../../store/tableStore';
import { EditableCell } from './EditableCell';
import { DeltaCell } from './DeltaCell';
import { formatCompactNumber } from '../../utils/formatters';
import { labels } from '../../constants/labels';
import { LEVELS } from '../../constants/hierarchy';
import { ROW_DEFS, RowDef } from '../../constants/tableRows';
import { useViewStore } from '../../store/viewStore';
import { getStraddlingTooltip } from '../../utils/weekSplit';

interface PlanningTableProps {
  rows: PlanningTableRow[];
  period: string[];
  currentMonthIndex: number;
  level: ProductLevel;
  productLevelNum?: number;
  rowLabels?: Record<string, string>;
  mode: TableMode;
  draftEdits: Record<string, DraftCellEdit>;
  onCellEdit: (row: PlanningTableRow, defType: 'opportunity' | 'actualFcst' | 'risk', month: string, deltaBase: number) => void;
  onCellRevert?: (row: PlanningTableRow, defType: 'opportunity' | 'actualFcst' | 'risk', month: string) => void;
  isLoading?: boolean;
}

function getLevelValue(row: PlanningTableRow, levelId: number): string {
  switch (levelId) {
    case 1: return row.category || '—';
    case 2: return row.sop || '—';
    case 3: return row.brand || '—';
    case 4: return row.forecastGroup || '—';
    case 5: return row.forecastUnit || row.product || '—';
    default: return '—';
  }
}

function getApgValue(row: PlanningTableRow): string {
  return row.apg || row.customerGroup || 'All';
}

export const PlanningTable: React.FC<PlanningTableProps> = ({
  rows,
  period,
  currentMonthIndex,
  level,
  productLevelNum,
  rowLabels,
  mode,
  draftEdits,
  onCellEdit,
  onCellRevert,
  isLoading = false,
}) => {
  const { measure, compare } = useViewStore();
  const { hiddenRows } = useTableStore();
  const [showAllCols, setShowAllCols] = useState(false);

  const isComparing = compare.on && Boolean(compare.b);
  const nameA = 'Current cycle';
  const nameB = compare.b;

  const activeLevel = productLevelNum || (level === 'product' ? 5 : 3);
  const activeLevels = useMemo(
    () => LEVELS.filter((l) => l.id <= activeLevel),
    [activeLevel]
  );

  const {
    visibleLevels,
    showApg,
    contextText,
    hasHiddenConstants,
  } = useMemo(() => {
    if (!rows || rows.length === 0) {
      return {
        visibleLevels: activeLevels,
        showApg: true,
        contextText: '',
        hasHiddenConstants: false,
      };
    }

    const constantLevels = activeLevels.filter((lvl) => {
      if (lvl.id === activeLevel) return false;
      const first = getLevelValue(rows[0], lvl.id);
      return rows.every((r) => getLevelValue(r, lvl.id) === first);
    });
    const constantIds = new Set(constantLevels.map((l) => l.id));

    const firstApg = getApgValue(rows[0]);
    const isApgConstant = rows.every((r) => getApgValue(r) === firstApg);

    const levelParts = constantLevels
      .map((l) => getLevelValue(rows[0], l.id))
      .filter((v) => v && v !== '—')
      .join(' › ');
    const apgPart = isApgConstant ? `APG: ${firstApg}` : '';
    const ctx = [levelParts, apgPart].filter(Boolean).join(' · ');

    const hasConst = constantLevels.length > 0 || isApgConstant;

    return {
      visibleLevels: showAllCols
        ? activeLevels
        : activeLevels.filter((l) => !constantIds.has(l.id)),
      showApg: showAllCols ? true : !isApgConstant,
      contextText: ctx,
      hasHiddenConstants: hasConst,
    };
  }, [rows, activeLevels, activeLevel, showAllCols]);

  const visibleRowDefs = useMemo(() => {
    const hasLinesData = rows.some((r) => r.lines !== undefined);
    return ROW_DEFS.filter((def) => {
      if (hiddenRows.includes(def.id)) return false;
      if (def.editable) return true;
      if (!hasLinesData) return def.id === 'af';
      return rows.some((r) =>
        period.some((m) => {
          const val = (r.lines as Record<string, Record<string, number | null> | undefined> | undefined)?.[def.id]?.[m];
          return val !== null && val !== undefined;
        })
      );
    });
  }, [rows, period, hiddenRows]);

  const toMeasure = (baseUnits: number, upc: number, prc: number) => {
    if (measure === 'cases') return Math.round(baseUnits / upc);
    if (measure === 'value') return Math.round(baseUnits * prc);
    return Math.round(baseUnits);
  };

  const toBase = (valInMeasure: number, upc: number, prc: number) => {
    if (measure === 'cases') return Math.round(valInMeasure * upc);
    if (measure === 'value') return Math.round(valInMeasure / prc);
    return Math.round(valInMeasure);
  };

  const renderSplitCell = (
    valA: number,
    valB: number,
    periodLabel: string,
    rowSpan?: number
  ) => {
    const delta = valB - valA;
    const isPos = delta >= 0;
    const pct = valA !== 0 ? ((delta / Math.abs(valA)) * 100).toFixed(1) : '0.0';
    const formattedA = formatCompactNumber(valA, { isNeutral: true, measure });
    const formattedB = formatCompactNumber(valB, { isNeutral: true, measure });
    const formattedDelta = `${isPos ? '+' : ''}${formatCompactNumber(delta, { measure })} (${isPos ? '+' : ''}${pct}%)`;
    const ariaLabel = `${periodLabel}: ${nameA} is ${formattedA}, ${nameB} is ${formattedB}, delta is ${formattedDelta}`;
    const title = `A (${nameA}): ${formattedA}\nB (${nameB}): ${formattedB}\nΔ (B - A): ${formattedDelta}`;

    return (
      <td
        key={periodLabel}
        rowSpan={rowSpan}
        aria-label={ariaLabel}
        title={title}
        style={{
          background: 'linear-gradient(135deg, transparent calc(50% - 1px), #CBD5E1 calc(50% - 0.5px), #CBD5E1 calc(50% + 0.5px), transparent calc(50% + 1px))',
        }}
        className="relative p-1 border-r border-border min-w-[85px] h-[28px] cursor-help select-none hover:bg-amber-50/40 transition-colors align-middle"
      >
        <div className="absolute top-0.5 left-1 text-[9px] font-bold text-primary-700 leading-none tabular-nums">
          {formattedA}
        </div>
        <div className="absolute bottom-0.5 right-1 text-[9px] font-bold text-[#D97706] leading-none tabular-nums">
          {formattedB}
        </div>
      </td>
    );
  };

  if (isLoading) {
    return (
      <div className="w-full h-64 flex items-center justify-center bg-surface border border-border animate-pulse text-xs text-text-secondary">
        {labels.table.loading}
      </div>
    );
  }

  if (!rows || rows.length === 0) {
    return (
      <div className="w-full h-48 flex items-center justify-center bg-surface border border-border text-xs text-text-secondary">
        {labels.table.noData}
      </div>
    );
  }

  const apgLeft = visibleLevels.length * 110;
  const defLeft = apgLeft + (showApg ? 100 : 0);

  const renderDefinitionCell = (def: RowDef) => {
    const label = rowLabels?.[def.id] || def.defaultLabel;
    let colorCls = 'text-text-secondary bg-surface';
    if (def.id === 'opportunity') {
      colorCls = 'font-semibold italic text-positive bg-positive-bg/20';
    } else if (def.id === 'risk') {
      colorCls = 'font-semibold italic text-negative bg-negative-bg/20';
    } else if (def.id === 'selected') {
      colorCls = 'font-semibold text-text-primary bg-surface';
    } else if (def.bold) {
      colorCls = 'font-bold text-text-primary bg-surface';
    }

    return (
      <td
        style={{ left: `${defLeft}px` }}
        title={label}
        className={`sticky z-10 py-1 px-2 border-r border-border w-[190px] min-w-[190px] max-w-[190px] whitespace-nowrap shadow-[2px_0_4px_rgba(0,0,0,0.06)] ${colorCls}`}
      >
        <span className={`block truncate ${def.indented ? 'pl-[12px]' : ''}`}>
          {label}
        </span>
      </td>
    );
  };

  const renderPeriodCell = (row: PlanningTableRow, def: RowDef, m: string, mIdx: number) => {
    const isPast = mIdx < currentMonthIndex;
    const upc = row.unitsPerCase || 12;
    const prc = row.price || 100;
    const fu = row.forecastUnit || row.product || row.forecastGroup || row.brand || row.id;
    const apg = row.apg || 'All';
    const cellDelta = draftEdits[makeDraftKey(fu, apg, m)];
    const fcstDeltaMeasure = cellDelta?.forecast !== undefined ? toMeasure(cellDelta.forecast, upc, prc) : 0;

    if (def.id === 'opportunity' || def.id === 'selected' || def.id === 'risk') {
      if (isPast) {
        return (
          <td
            key={m}
            className="py-1 px-2 text-center text-text-secondary/60 tabular-nums border-r border-border bg-[#F1F2F7]"
          >
            –
          </td>
        );
      }

      const defKey = def.id === 'selected' ? 'actualFcst' : def.id;
      if (isComparing) {
        const valA = row.definitions[defKey][m] ?? 0;
        const valB = row.definitionsB?.[defKey]?.[m] ?? 0;
        return renderSplitCell(valA, valB, `${m} ${def.defaultLabel}`);
      }

      const baseVal = row.definitions[defKey][m] ?? 0;
      const deltaField = def.id === 'selected' ? 'forecast' : def.id;
      const deltaBase = cellDelta?.[deltaField];
      const hasEdit = deltaBase !== undefined && deltaBase !== 0;
      const currentVal = deltaBase !== undefined ? baseVal + toMeasure(deltaBase, upc, prc) : baseVal;
      const diffVal = hasEdit ? toMeasure(deltaBase, upc, prc) : (row.diffs?.[defKey]?.[m] ?? 0);

      if (mode === 'delta') {
        return (
          <td key={m} className="py-1 px-1.5 text-center border-r border-border">
            <DeltaCell delta={diffVal} measure={measure} />
          </td>
        );
      }

      const textCls =
        def.id === 'opportunity'
          ? 'text-positive font-semibold'
          : def.id === 'risk'
            ? 'text-negative font-semibold'
            : 'text-text-primary font-medium';

      return (
        <td
          key={m}
          className={`py-1 px-2 text-center tabular-nums border-r border-border ${textCls} ${
            hasEdit
              ? diffVal > 0
                ? 'bg-positive-bg/40'
                : 'bg-negative-bg/40'
              : mode === 'edit'
                ? 'bg-surface border-primary-300'
                : ''
          }`}
        >
          <EditableCell
            value={currentVal}
            originalValue={baseVal}
            isEditable={mode === 'edit'}
            rowType={def.id === 'selected' ? 'forecast' : def.id}
            measure={measure}
            isNegative={def.id === 'risk'}
            hasEdit={hasEdit}
            onChange={(newVal) => {
              const newDeltaBase = toBase(newVal, upc, prc) - toBase(baseVal, upc, prc);
              onCellEdit(row, defKey, m, newDeltaBase);
            }}
            onRevert={() => onCellRevert?.(row, defKey, m)}
          />
        </td>
      );
    }

    if (def.forecastOnly) {
      if (isPast) {
        return (
          <td
            key={m}
            className="py-1 px-2 text-center text-text-secondary/60 tabular-nums border-r border-border bg-[#F1F2F7]"
          >
            –
          </td>
        );
      }
      const baseVal = (row.lines as Record<string, Record<string, number> | undefined> | undefined)?.[def.id]?.[m] ?? 0;
      const liveVal = def.id === 'totalAhead' ? baseVal + fcstDeltaMeasure : baseVal;
      return (
        <td
          key={m}
          className="py-1 px-2 text-center text-text-secondary tabular-nums border-r border-border"
        >
          {formatCompactNumber(liveVal, { isNeutral: true, measure })}
        </td>
      );
    }

    if (def.format === 'percent') {
      const baseVal = (row.lines as Record<string, Record<string, number | null> | undefined> | undefined)?.[def.id]?.[m] ?? null;
      let val = baseVal;
      if (def.id === 'growthCur' && !isPast && fcstDeltaMeasure !== 0) {
        const baseAf = row.lines?.af?.[m] ?? (row.definitions.actualFcst[m] ?? 0);
        const liveAf = baseAf + fcstDeltaMeasure;
        const afPy1 =
          baseVal !== null && baseVal !== -1
            ? baseAf / (1 + baseVal)
            : (row.lines?.actualsPY1?.[m] ?? null);
        if (afPy1 !== null && afPy1 !== 0) {
          val = liveAf / afPy1 - 1;
        }
      }

      if (val === null || val === undefined) {
        return (
          <td
            key={m}
            className={`py-1 px-2 text-center text-text-secondary/60 tabular-nums border-r border-border ${
              isPast ? 'bg-[#F1F2F7]' : ''
            }`}
          >
            –
          </td>
        );
      }

      const pct = val * 100;
      const formatted = formatCompactNumber(pct, { format: 'percent', withSign: val > 0 });
      const cellCls =
        val > 0
          ? 'text-positive bg-positive-bg/30 font-medium'
          : val < 0
            ? 'text-negative bg-negative-bg/30 font-medium'
            : 'text-text-secondary';

      return (
        <td
          key={m}
          className={`py-1 px-2 text-center tabular-nums border-r border-border ${cellCls}`}
        >
          {formatted}
        </td>
      );
    }

    if (def.id === 'af') {
      const baseVal =
        row.lines?.af?.[m] ??
        (isPast ? (row.pastActuals?.[m] ?? 0) : (row.definitions.actualFcst[m] ?? 0));
      const liveVal = !isPast ? baseVal + fcstDeltaMeasure : baseVal;
      return (
        <td
          key={m}
          className={`py-1 px-2 text-center font-bold text-text-primary tabular-nums border-r border-border ${
            isPast ? 'bg-[#F1F2F7]' : ''
          }`}
        >
          {formatCompactNumber(liveVal, { isNeutral: true, measure })}
        </td>
      );
    }

    const rawVal = (row.lines as Record<string, Record<string, number | null> | undefined> | undefined)?.[def.id]?.[m] ?? null;
    return (
      <td
        key={m}
        className={`py-1 px-2 text-center text-text-secondary tabular-nums border-r border-border ${
          isPast ? 'bg-[#F1F2F7]' : ''
        }`}
      >
        {rawVal === null || rawVal === undefined
          ? '–'
          : formatCompactNumber(rawVal, { isNeutral: true, measure })}
      </td>
    );
  };

  return (
    <div className="w-full overflow-x-auto border-t border-border-strong select-text bg-surface">
      {hasHiddenConstants && (
        <div className="bg-primary-50/60 border-b border-border px-3 py-1 flex items-center justify-between text-[11px] text-text-secondary">
          <span className="truncate">
            <span className="font-medium text-text-primary">{contextText}</span>
          </span>
          <button
            type="button"
            onClick={() => setShowAllCols((v) => !v)}
            className="ml-3 shrink-0 text-primary-700 hover:underline font-medium cursor-pointer"
          >
            {showAllCols ? 'Hide constant columns' : 'Show all columns'}
          </button>
        </div>
      )}

      {isComparing && (
        <div className="bg-amber-50/90 border-b border-amber-200 px-4 py-1.5 flex items-center justify-between text-xs text-amber-950 font-medium">
          <div className="flex items-center gap-3">
            <span className="font-semibold uppercase tracking-wider text-[10px] px-1.5 py-0.5 rounded bg-amber-200 text-amber-900">
              Compare Mode (View-Only)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-primary-700"></span>
              <span><strong>A (Top-Left):</strong> {nameA}</span>
            </span>
            <span className="text-amber-400 font-bold">⧸</span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#D97706]"></span>
              <span><strong>B (Bottom-Right):</strong> {nameB}</span>
            </span>
          </div>
          <div className="text-[11px] text-amber-800">
            Hover any split cell to view Δ (B - A)
          </div>
        </div>
      )}

      {visibleRowDefs.length === 0 ? (
        <div className="w-full h-32 flex items-center justify-center text-xs text-text-secondary">
          All row types are hidden. Use the Rows menu to show rows.
        </div>
      ) : (
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-primary-700 text-white text-[10px] font-semibold border-b border-primary-900">
              {visibleLevels.map((lvl, idx) => (
                <th
                  key={lvl.id}
                  style={{ left: `${idx * 110}px` }}
                  className="sticky z-20 bg-primary-700 py-2 px-2.5 w-[110px] min-w-[110px] max-w-[110px] border-r border-primary-900 whitespace-nowrap truncate"
                >
                  {lvl.label}
                </th>
              ))}
              {showApg && (
                <th
                  style={{ left: `${apgLeft}px` }}
                  className="sticky z-20 bg-primary-700 py-2 px-2.5 w-[100px] min-w-[100px] max-w-[100px] border-r border-primary-900 whitespace-nowrap truncate"
                >
                  APG
                </th>
              )}
              <th
                style={{ left: `${defLeft}px` }}
                className="sticky z-20 bg-primary-700 py-2 px-2 w-[190px] min-w-[190px] max-w-[190px] border-r border-primary-900 text-left whitespace-nowrap shadow-[2px_0_4px_rgba(0,0,0,0.15)]"
              >
                {isComparing ? (
                  <div className="flex flex-col items-start justify-center leading-tight">
                    <span className="text-[10px] text-white font-bold">A ⧸ B Legend</span>
                    <span className="text-[8px] text-amber-300 font-normal truncate max-w-[175px]" title={`A: ${nameA} / B: ${nameB}`}>
                      A:Top ⧸ B:Btm
                    </span>
                  </div>
                ) : (
                  'Definition'
                )}
              </th>

              {period.map((m, idx) => {
                const isPast = idx < currentMonthIndex;
                const straddlingTooltip = getStraddlingTooltip(m);
                return (
                  <th
                    key={m}
                    title={straddlingTooltip}
                    className={`py-2 px-2 text-center min-w-[85px] border-r border-primary-900 ${
                      isPast ? 'bg-primary-900 text-primary-300' : 'bg-primary-700'
                    }`}
                  >
                    <div className="font-semibold flex items-center justify-center gap-1">
                      <span>{m}</span>
                      {straddlingTooltip && (
                        <span className="text-[8px] px-1 py-0.2 rounded bg-amber-400/20 text-amber-200 border border-amber-300/30 uppercase tracking-wider font-bold">
                          split
                        </span>
                      )}
                    </div>
                    <div className="text-[8px] font-normal opacity-70">
                      {isPast ? labels.table.rows.actual : labels.table.rows.forecast}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {rows.map((row) => (
              <React.Fragment key={row.id}>
                {visibleRowDefs.map((def, defIdx) => (
                  <tr
                    key={`${row.id}_${def.id}`}
                    className={`h-[28px] hover:bg-primary-50/70 transition-colors ${
                      defIdx === 0 ? 'border-t border-border-strong' : 'border-t border-border/50'
                    }`}
                  >
                    {defIdx === 0 && (
                      <>
                        {visibleLevels.map((lvl, lvlIdx) => (
                          <td
                            key={lvl.id}
                            rowSpan={visibleRowDefs.length}
                            style={{ left: `${lvlIdx * 110}px` }}
                            className="sticky z-10 py-1.5 px-2.5 align-top font-medium text-text-primary border-r border-border bg-surface w-[110px] min-w-[110px] max-w-[110px] whitespace-nowrap truncate"
                          >
                            {getLevelValue(row, lvl.id)}
                          </td>
                        ))}
                        {showApg && (
                          <td
                            rowSpan={visibleRowDefs.length}
                            style={{ left: `${apgLeft}px` }}
                            className="sticky z-10 py-1.5 px-2.5 align-top text-text-secondary border-r border-border bg-surface w-[100px] min-w-[100px] max-w-[100px] whitespace-nowrap truncate"
                          >
                            {getApgValue(row)}
                          </td>
                        )}
                      </>
                    )}

                    {renderDefinitionCell(def)}

                    {period.map((m, mIdx) => renderPeriodCell(row, def, m, mIdx))}
                  </tr>
                ))}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};
