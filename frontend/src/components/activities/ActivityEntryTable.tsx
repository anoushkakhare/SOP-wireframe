import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, Megaphone, RotateCcw, Sliders, Sparkles } from 'lucide-react';
import {
  ActivityEntryTableRow,
  ActivityReconciliationSummary,
} from '@shared/activityDisaggregation';
import {
  periodPluralLabel,
  rowKey as makeRowKey,
} from '../../../../backend/src/shared/activityDisaggregation';
import {
  ActivityOverride,
  ActivityPreviewResponse,
  ActivityRowEntry,
  ActivityValidationIssue,
  ProductLevelNum,
} from '../../types';
import { LEVELS, LEVEL_MAP } from '../../constants/hierarchy';
import { labels } from '../../constants/labels';
import { useViewStore } from '../../store/viewStore';
import { useUiStore } from '../../store/uiStore';
import { useActivities } from '../../hooks/useActivities';
import { formatCompactNumber } from '../../utils/formatters';
import { ActivitySaveDialog } from './ActivitySaveDialog';
import { ActivityWarningsDialog } from './ActivityWarningsDialog';

function getRowLevelValue(row: ActivityEntryTableRow, levelId: number): string {
  switch (levelId) {
    case 1: return row.category || '—';
    case 2: return row.sop || '—';
    case 3: return row.brand || '—';
    case 4: return row.forecastGroup || '—';
    case 5: return row.forecastUnit || '—';
    default: return '—';
  }
}

interface InlineNumberCellProps {
  rawInputValue: number;
  displayText: string;
  title?: string;
  disabled?: boolean;
  highlight?: 'positive' | 'negative' | 'overridden' | 'none';
  hasIndicator?: boolean;
  onCommit: (nextVal: number) => void;
  onRevert?: () => void;
}

const InlineNumberCell: React.FC<InlineNumberCellProps> = ({
  rawInputValue,
  displayText,
  title,
  disabled = false,
  highlight = 'none',
  hasIndicator = false,
  onCommit,
  onRevert,
}) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => String(Number(rawInputValue.toFixed(4))));

  useEffect(() => {
    if (!focused) {
      setDraft(String(Number(rawInputValue.toFixed(4))));
    }
  }, [rawInputValue, focused]);

  if (disabled) {
    return (
      <span
        title={title}
        className="block px-1.5 py-1 text-xs tabular-nums text-text-secondary text-center select-none"
      >
        {displayText}
      </span>
    );
  }

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed === '') {
      if (onRevert) {
        onRevert();
      } else {
        onCommit(0);
      }
      return;
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num)) {
      setDraft(String(Number(rawInputValue.toFixed(4))));
      return;
    }
    onCommit(num);
  };

  const bgCls =
    highlight === 'overridden'
      ? 'bg-primary-50 border-primary-500 text-primary-900 font-semibold'
      : highlight === 'positive'
        ? 'bg-[#F0FAF5] border-positive/40 text-positive font-semibold'
        : highlight === 'negative'
          ? 'bg-[#FDF3F2] border-negative/40 text-negative font-semibold'
          : 'bg-surface border-border text-text-primary';

  if (!focused) {
    return (
      <div
        role="textbox"
        tabIndex={0}
        title={title}
        onFocus={() => {
          setDraft(String(Number(rawInputValue.toFixed(4))));
          setFocused(true);
        }}
        onClick={() => {
          setDraft(String(Number(rawInputValue.toFixed(4))));
          setFocused(true);
        }}
        className={`relative w-full min-w-[68px] px-1.5 py-1 text-xs text-center tabular-nums rounded border cursor-text hover:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 ${bgCls}`}
      >
        {displayText}
        {hasIndicator && (
          <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-primary-600 pointer-events-none" />
        )}
      </div>
    );
  }

  return (
    <input
      type="number"
      step="any"
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        commit();
        setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === 'Tab') {
          commit();
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setDraft(String(Number(rawInputValue.toFixed(4))));
          setFocused(false);
        }
      }}
      className="w-full min-w-[68px] px-1.5 py-1 text-xs text-center tabular-nums rounded border border-primary-600 bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500/30"
    />
  );
};

export const ActivityEntryTable: React.FC = () => {
  const {
    productLevel,
    measure,
    timeGrain,
    activityMode,
    activityDraft,
    updateActivityDraft,
    resetActivity,
  } = useViewStore();
  const { addToast } = useUiStore();
  const { previewActivity, isPreviewing, createActivity, isCreating, updateActivity, isUpdating } =
    useActivities();

  const [viewMode, setViewMode] = useState<'edit' | 'delta'>('edit');
  const [showAllCols, setShowAllCols] = useState(false);
  const [previewData, setPreviewData] = useState<ActivityPreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pendingWarnings, setPendingWarnings] = useState<ActivityValidationIssue[]>([]);
  const [isWarningsOpen, setIsWarningsOpen] = useState(false);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [pendingNote, setPendingNote] = useState('');
  const [isBalancing, setIsBalancing] = useState(false);
  const reqSeqRef = useRef(0);

  const isSaving = isCreating || isUpdating;
  const isOpen = activityMode === 'edit' && Boolean(activityDraft?.scope);

  const scope = activityDraft?.scope ?? null;
  const entryLevel: ProductLevelNum =
    activityDraft?.inputLevel || scope?.productLevel || 3;
  const effectiveGrain = scope?.timeGrain || timeGrain;
  const pluralPeriods = periodPluralLabel(effectiveGrain);
  const inputMode = activityDraft?.uplift.mode || 'pct';
  const sameInAllPeriods = activityDraft?.uplift.sameInAllPeriods ?? true;

  const runPreview = useCallback(
    async (
      draftOverride?: typeof activityDraft,
      autoBalance?: boolean | { nodeId?: string; apg?: string; period?: string }
    ) => {
      const target = draftOverride || activityDraft;
      if (!target?.scope) return null;
      const seq = ++reqSeqRef.current;
      try {
        setPreviewError(null);
        const res = await previewActivity({
          scope: target.scope,
          inputLevel: target.inputLevel || target.scope.productLevel,
          uplift: target.uplift,
          overrides: target.overrides,
          measure,
          editingActivityId: target.editingActivityId,
          autoBalance,
        });
        if (seq === reqSeqRef.current) {
          setPreviewData(res);
        }
        return res;
      } catch (err: any) {
        if (seq === reqSeqRef.current) {
          setPreviewError(err?.message || labels.activity.toasts.previewError);
        }
        return null;
      }
    },
    [activityDraft, measure, previewActivity]
  );

  useEffect(() => {
    if (!isOpen) {
      setPreviewData(null);
      setPreviewError(null);
      return;
    }
    const timer = setTimeout(() => {
      void runPreview();
    }, 80);
    return () => clearTimeout(timer);
  }, [
    isOpen,
    activityDraft?.scope,
    activityDraft?.inputLevel,
    activityDraft?.uplift,
    activityDraft?.overrides,
    measure,
    runPreview,
  ]);

  const rows: ActivityEntryTableRow[] = useMemo(() => {
    return previewData?.rowsByLevel?.[productLevel] || [];
  }, [previewData, productLevel]);

  const entryRows: ActivityEntryTableRow[] = useMemo(() => {
    return previewData?.rowsByLevel?.[entryLevel] || [];
  }, [previewData, entryLevel]);

  const periods = useMemo(() => previewData?.periods || [], [previewData]);

  const reconciliation: ActivityReconciliationSummary = useMemo(
    () =>
      previewData?.reconciliation || {
        hasMismatch: false,
        mismatchCount: 0,
        mismatchedCells: [],
      },
    [previewData]
  );

  const activeLevels = useMemo(
    () => LEVELS.filter((l) => l.id <= productLevel),
    [productLevel]
  );

  const { visibleLevels, showApg, contextText, hasHiddenConstants } = useMemo(() => {
    if (!rows || rows.length === 0) {
      return {
        visibleLevels: activeLevels,
        showApg: true,
        contextText: '',
        hasHiddenConstants: false,
      };
    }
    const constantLevels = activeLevels.filter((lvl) => {
      if (lvl.id === productLevel) return false;
      const first = getRowLevelValue(rows[0], lvl.id);
      return rows.every((r) => getRowLevelValue(r, lvl.id) === first);
    });
    const constantIds = new Set(constantLevels.map((l) => l.id));
    const firstApg = rows[0].apg;
    const isApgConstant = rows.every((r) => r.apg === firstApg);

    const levelParts = constantLevels
      .map((l) => getRowLevelValue(rows[0], l.id))
      .filter((v) => v && v !== '—')
      .join(' › ');
    const apgPart = isApgConstant ? `APG: ${firstApg}` : '';
    const ctx = [levelParts, apgPart].filter(Boolean).join(' · ');
    const hasConst = constantLevels.length > 0 || isApgConstant;

    return {
      visibleLevels: showAllCols ? activeLevels : activeLevels.filter((l) => !constantIds.has(l.id)),
      showApg: showAllCols ? true : !isApgConstant,
      contextText: ctx,
      hasHiddenConstants: hasConst,
    };
  }, [rows, activeLevels, productLevel, showAllCols]);

  if (!isOpen || !activityDraft || !scope) return null;

  const isReadOnlyLevel = productLevel < entryLevel;
  const isEntryLevel = productLevel === entryLevel;
  const isOverrideLevel = productLevel > entryLevel;

  const ensureByRow = (): Record<string, ActivityRowEntry> => {
    const existing = { ...(activityDraft.uplift.byRow || {}) };
    for (const er of entryRows) {
      if (!existing[er.rowKey]) {
        const legacyVal = activityDraft.uplift.byPeriod?.[periods[0]] ?? 0;
        const perPeriod: Record<string, number> = {};
        for (const p of periods) {
          perPeriod[p] = activityDraft.uplift.byPeriod?.[p] ?? 0;
        }
        existing[er.rowKey] = {
          nodeId: er.nodeId,
          apg: er.apg,
          sameInAllPeriods,
          uniformValue: legacyVal,
          byPeriod: perPeriod,
        };
      }
    }
    return existing;
  };

  const handleToggleInputMode = (nextMode: 'pct' | 'abs') => {
    if (nextMode === inputMode) return;
    const nextByRow = ensureByRow();
    for (const er of entryRows) {
      const cur = nextByRow[er.rowKey];
      const avgBase =
        periods.length > 0
          ? periods.reduce((s, p) => s + (er.baseByPeriod[p] || 0), 0) / periods.length
          : 0;
      const convertVal = (val: number, base: number) => {
        if (inputMode === 'pct' && nextMode === 'abs') {
          return base * (val / 100);
        }
        return base !== 0 ? (val / base) * 100 : 0;
      };
      const convertedPeriods: Record<string, number> = {};
      for (const p of periods) {
        convertedPeriods[p] = convertVal(cur.byPeriod[p] ?? 0, er.baseByPeriod[p] || 0);
      }
      nextByRow[er.rowKey] = {
        ...cur,
        uniformValue: convertVal(cur.uniformValue ?? 0, avgBase),
        byPeriod: convertedPeriods,
      };
    }
    updateActivityDraft({
      uplift: {
        ...activityDraft.uplift,
        mode: nextMode,
        byRow: nextByRow,
      },
    });
  };

  const handleToggleSameInAll = (checked: boolean) => {
    const nextByRow = ensureByRow();
    for (const er of entryRows) {
      const cur = nextByRow[er.rowKey];
      if (!checked) {
        // Expand uniformValue into all periods if not customized
        const u = cur.uniformValue ?? 0;
        const filled: Record<string, number> = {};
        for (const p of periods) {
          filled[p] = cur.sameInAllPeriods !== false ? u : (cur.byPeriod[p] ?? u);
        }
        nextByRow[er.rowKey] = {
          ...cur,
          sameInAllPeriods: false,
          byPeriod: filled,
        };
      } else {
        const firstVal = periods.length > 0 ? (cur.byPeriod[periods[0]] ?? cur.uniformValue ?? 0) : (cur.uniformValue ?? 0);
        const filled: Record<string, number> = {};
        for (const p of periods) filled[p] = firstVal;
        nextByRow[er.rowKey] = {
          ...cur,
          sameInAllPeriods: true,
          uniformValue: firstVal,
          byPeriod: filled,
        };
      }
    }
    updateActivityDraft({
      uplift: {
        ...activityDraft.uplift,
        sameInAllPeriods: checked,
        byRow: nextByRow,
      },
    });
  };

  const handleEntryRowUniformChange = (row: ActivityEntryTableRow, rawVal: number) => {
    const nextByRow = ensureByRow();
    const avgBase =
      periods.length > 0
        ? periods.reduce((s, p) => s + (row.baseByPeriod[p] || 0), 0) / periods.length
        : 0;
    let storedVal = rawVal;
    if (viewMode === 'edit') {
      const deltaAbs = rawVal - avgBase;
      storedVal = inputMode === 'pct' ? (avgBase !== 0 ? (deltaAbs / avgBase) * 100 : 0) : deltaAbs;
    }
    const filled: Record<string, number> = {};
    for (const p of periods) filled[p] = storedVal;
    nextByRow[row.rowKey] = {
      nodeId: row.nodeId,
      apg: row.apg,
      sameInAllPeriods: true,
      uniformValue: storedVal,
      byPeriod: filled,
    };
    updateActivityDraft({
      uplift: {
        ...activityDraft.uplift,
        sameInAllPeriods: true,
        byRow: nextByRow,
      },
    });
  };

  const handleEntryCellChange = (row: ActivityEntryTableRow, period: string, rawVal: number) => {
    const nextByRow = ensureByRow();
    const cur = nextByRow[row.rowKey] || {
      nodeId: row.nodeId,
      apg: row.apg,
      sameInAllPeriods: false,
      byPeriod: {},
    };
    const base = row.baseByPeriod[period] || 0;
    let storedVal = rawVal;
    if (viewMode === 'edit') {
      const deltaAbs = rawVal - base;
      storedVal = inputMode === 'pct' ? (base !== 0 ? (deltaAbs / base) * 100 : 0) : deltaAbs;
    }
    nextByRow[row.rowKey] = {
      ...cur,
      sameInAllPeriods: false,
      byPeriod: {
        ...cur.byPeriod,
        [period]: storedVal,
      },
    };
    updateActivityDraft({
      uplift: {
        ...activityDraft.uplift,
        sameInAllPeriods: false,
        byRow: nextByRow,
      },
    });
  };

  const handleOverrideUniformChange = (row: ActivityEntryTableRow, rawVal: number) => {
    const avgBase =
      periods.length > 0
        ? periods.reduce((s, p) => s + (row.baseByPeriod[p] || 0), 0) / periods.length
        : 0;
    const uniformDelta =
      viewMode === 'edit'
        ? rawVal - avgBase
        : inputMode === 'pct'
          ? avgBase * (rawVal / 100)
          : rawVal;

    const nextOverrides: ActivityOverride[] = activityDraft.overrides.filter(
      (o) => !(o.level === productLevel && o.nodeId === row.nodeId && o.apg === row.apg)
    );
    for (const p of periods) {
      const pBase = row.baseByPeriod[p] || 0;
      const pDelta =
        viewMode === 'delta' && inputMode === 'pct' ? pBase * (rawVal / 100) : uniformDelta;
      nextOverrides.push({
        level: productLevel,
        nodeId: row.nodeId,
        apg: row.apg,
        period: p,
        value: pDelta,
      });
    }
    updateActivityDraft({ overrides: nextOverrides });
  };

  const handleOverrideCellChange = (row: ActivityEntryTableRow, period: string, rawVal: number) => {
    const base = row.baseByPeriod[period] || 0;
    const deltaVal =
      viewMode === 'edit'
        ? rawVal - base
        : inputMode === 'pct'
          ? base * (rawVal / 100)
          : rawVal;

    const nextOverrides = activityDraft.overrides.filter(
      (o) =>
        !(
          o.level === productLevel &&
          o.nodeId === row.nodeId &&
          (!o.apg || o.apg === row.apg) &&
          o.period === period
        )
    );
    nextOverrides.push({
      level: productLevel,
      nodeId: row.nodeId,
      apg: row.apg,
      period,
      value: deltaVal,
    });
    updateActivityDraft({ overrides: nextOverrides });
  };

  const handleRevertOverrideCell = (row: ActivityEntryTableRow, period: string) => {
    const nextOverrides = activityDraft.overrides.filter(
      (o) =>
        !(
          o.level === productLevel &&
          o.nodeId === row.nodeId &&
          (!o.apg || o.apg === row.apg) &&
          o.period === period
        )
    );
    updateActivityDraft({ overrides: nextOverrides });
  };

  const handleAutoBalance = async (target?: { nodeId?: string; apg?: string; period?: string }) => {
    setIsBalancing(true);
    try {
      const res = await runPreview(activityDraft, target || true);
      if (res?.balancedOverrides) {
        updateActivityDraft({ overrides: res.balancedOverrides });
      }
    } finally {
      setIsBalancing(false);
    }
  };

  const handleSave = async (acknowledgeWarnings = false, note = '') => {
    if (!activityDraft.scope) return;
    setSaveError(null);
    const payload = {
      kind: activityDraft.kind,
      name: activityDraft.name,
      driverIds: activityDraft.driverIds,
      notes: activityDraft.notes,
      scope: activityDraft.scope,
      inputLevel: entryLevel,
      uplift: activityDraft.uplift,
      overrides: activityDraft.overrides,
      measure,
      acknowledgeWarnings,
      note,
    };
    try {
      if (activityDraft.editingActivityId) {
        const saved = await updateActivity({ id: activityDraft.editingActivityId, payload });
        addToast(labels.activity.toasts.updated(saved.version), 'success');
      } else {
        await createActivity(payload);
        addToast(labels.activity.toasts.created, 'success');
      }
      setIsWarningsOpen(false);
      setIsSaveDialogOpen(false);
      setPendingWarnings([]);
      setPendingNote('');
      resetActivity();
    } catch (err: any) {
      const data = err?.data;
      if (data?.requiresAcknowledgement && Array.isArray(data.warnings) && data.warnings.length > 0) {
        setPendingNote(note);
        setIsSaveDialogOpen(false);
        setPendingWarnings(data.warnings);
        setIsWarningsOpen(true);
      } else {
        setIsSaveDialogOpen(false);
        setSaveError(err?.message || labels.activity.toasts.createError);
      }
    }
  };

  const formatNum = (val: number, withSign = false) =>
    formatCompactNumber(val, { withSign, isNeutral: !withSign, measure });

  const formatDeltaDisplay = (row: ActivityEntryTableRow, period: string, storedPct?: number) => {
    const delta = row.deltaByPeriod[period] ?? 0;
    if (inputMode === 'pct') {
      const base = row.baseByPeriod[period] || 0;
      const pct = storedPct !== undefined ? storedPct : base !== 0 ? (delta / base) * 100 : 0;
      const sign = pct > 0 ? '+' : '';
      return `${sign}${pct.toFixed(1)}%`;
    }
    return formatNum(delta, true);
  };

  const HeaderIcon = activityDraft.kind === 'adjustment' ? Sliders : Megaphone;
  const hardError = previewData?.errors?.[0]?.message || previewError || saveError;
  const saveBlocked =
    isSaving ||
    isBalancing ||
    reconciliation.hasMismatch ||
    Boolean(previewData?.errors?.length) ||
    rows.length === 0;

  return (
    <section
      aria-label="Activity and adjustment entry table"
      className="mt-4 bg-surface border border-border-strong rounded-card shadow-card overflow-hidden"
    >
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-primary-50 border-b border-border">
        <div className="flex items-center gap-2.5 flex-wrap">
          <HeaderIcon className="w-4 h-4 text-primary-700 shrink-0" />
          <span className="text-xs font-semibold text-primary-900">
            {activityDraft.editingActivityId
              ? labels.activity.editBar.editingBanner(
                  activityDraft.name,
                  activityDraft.baseVersion ?? activityDraft.editingVersion ?? 1,
                  (activityDraft.editingVersion ?? 1) + 1
                )
              : labels.activity.editBar.titleByKind(activityDraft.kind, activityDraft.name)}
          </span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
              isReadOnlyLevel
                ? 'bg-bg-subtle text-text-secondary border-border'
                : isOverrideLevel
                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                  : 'bg-primary-100 text-primary-900 border-primary-300'
            }`}
          >
            {isReadOnlyLevel
              ? `Read-only rollup (${LEVEL_MAP[productLevel]?.label}; entry at ${LEVEL_MAP[entryLevel]?.label})`
              : isOverrideLevel
                ? `Manual override (${LEVEL_MAP[productLevel]?.label}; entry at ${LEVEL_MAP[entryLevel]?.label})`
                : `Entry level: ${LEVEL_MAP[entryLevel]?.label}`}
          </span>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Edit (resulting numbers) vs Delta (change) */}
          <div
            role="group"
            aria-label="Display and edit mode"
            className="inline-flex rounded-card border border-border overflow-hidden bg-surface"
          >
            {(['edit', 'delta'] as const).map((vm) => (
              <button
                key={vm}
                type="button"
                onClick={() => setViewMode(vm)}
                className={`px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === vm
                    ? 'bg-primary-700 text-white'
                    : 'text-text-secondary hover:bg-bg-subtle'
                }`}
              >
                {vm === 'edit' ? labels.activity.editBar.editMode : labels.activity.editBar.deltaView}
              </button>
            ))}
          </div>

          {/* % vs Abs */}
          <div
            role="group"
            aria-label="Input unit"
            className="inline-flex rounded-card border border-border overflow-hidden bg-surface"
          >
            {(['pct', 'abs'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleToggleInputMode(m)}
                className={`px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  inputMode === m
                    ? 'bg-primary-700 text-white'
                    : 'text-text-secondary hover:bg-bg-subtle'
                }`}
              >
                {m === 'pct' ? labels.activity.editBar.modePct : labels.activity.editBar.modeAbs}
              </button>
            ))}
          </div>

          {/* Same value in all {periods} */}
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-text-primary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={sameInAllPeriods}
              onChange={(e) => handleToggleSameInAll(e.target.checked)}
              className="rounded border-border text-primary-700 focus:ring-primary-500"
            />
            <span>{labels.activity.editBar.sameInAll(pluralPeriods)}</span>
          </label>

          {isPreviewing && (
            <span className="text-[11px] text-text-secondary italic">
              {labels.activity.editBar.previewing}
            </span>
          )}
        </div>
      </div>

      {/* Constant columns banner + Show all columns toggle */}
      {hasHiddenConstants && (
        <div className="bg-primary-50/60 border-b border-border px-4 py-1.5 flex items-center justify-between text-[11px] text-text-secondary">
          <span className="truncate">
            <span className="font-medium text-text-primary">{contextText}</span>
          </span>
          <button
            type="button"
            onClick={() => setShowAllCols((v) => !v)}
            className="ml-3 shrink-0 text-primary-700 hover:underline font-medium cursor-pointer"
          >
            {showAllCols ? labels.activity.editBar.hideConstCols : labels.activity.editBar.showAllCols}
          </button>
        </div>
      )}

      {/* Reconciliation warning banner */}
      {reconciliation.hasMismatch && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>{reconciliation.mismatchCount}</strong> cell(s) out of balance — children must sum to the entered value before saving.
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleAutoBalance()}
            disabled={isBalancing}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-card bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{labels.activity.editBar.autoBalance}</span>
          </button>
        </div>
      )}

      {/* Entry matrix table */}
      <div className="overflow-x-auto max-h-[440px] overflow-y-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 z-20 bg-primary-700 text-white text-[11px] font-semibold">
            <tr>
              {visibleLevels.map((lvl) => (
                <th key={lvl.id} className="py-2 px-3 whitespace-nowrap border-r border-primary-900/40">
                  {lvl.label}
                </th>
              ))}
              {showApg && (
                <th className="py-2 px-3 whitespace-nowrap border-r border-primary-900/40">APG</th>
              )}
              {sameInAllPeriods && !isReadOnlyLevel && (
                <th className="py-2 px-3 text-center whitespace-nowrap bg-primary-900 border-r border-primary-900/40">
                  All {pluralPeriods}
                </th>
              )}
              {(isEntryLevel || reconciliation.hasMismatch) && (
                <th className="py-2 px-3 text-center whitespace-nowrap border-r border-primary-900/40">
                  Diff
                </th>
              )}
              {periods.map((p) => (
                <th key={p} className="py-2 px-2.5 text-center whitespace-nowrap min-w-[84px]">
                  {p}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleLevels.length + (showApg ? 1 : 0) + periods.length + 2}
                  className="py-6 text-center text-xs text-text-secondary"
                >
                  {isPreviewing ? labels.activity.editBar.previewing : labels.generic.noData}
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const draftRow = activityDraft.uplift.byRow?.[row.rowKey];
                const avgBase =
                  periods.length > 0
                    ? periods.reduce((s, p) => s + (row.baseByPeriod[p] || 0), 0) / periods.length
                    : 0;
                const avgDelta =
                  periods.length > 0
                    ? periods.reduce((s, p) => s + (row.deltaByPeriod[p] || 0), 0) / periods.length
                    : 0;
                const avgResult = avgBase + avgDelta;

                // Total diff across periods for this row
                const netDiff = periods.reduce((s, p) => s + (row.diffByPeriod[p] || 0), 0);
                const firstNonZeroDiffPeriod = periods.find((p) => (row.diffByPeriod[p] || 0) !== 0);

                // Uniform input display & raw values
                const uniformStoredPct = draftRow?.uniformValue ?? 0;
                const uniformRawVal =
                  viewMode === 'edit'
                    ? avgResult
                    : isEntryLevel
                      ? inputMode === 'pct'
                        ? uniformStoredPct
                        : (draftRow?.uniformValue ?? avgDelta)
                      : inputMode === 'pct'
                        ? avgBase !== 0
                          ? (avgDelta / avgBase) * 100
                          : 0
                        : avgDelta;

                const uniformDisplay =
                  viewMode === 'edit'
                    ? formatNum(avgResult)
                    : inputMode === 'pct'
                      ? `${uniformRawVal > 0 ? '+' : ''}${uniformRawVal.toFixed(1)}%`
                      : formatNum(uniformRawVal, true);

                return (
                  <tr key={row.rowKey} className="hover:bg-[#F7F7FD] transition-colors">
                    {visibleLevels.map((lvl) => (
                      <td
                        key={lvl.id}
                        className="py-1.5 px-3 font-medium text-text-primary whitespace-nowrap border-r border-border"
                      >
                        {getRowLevelValue(row, lvl.id)}
                      </td>
                    ))}
                    {showApg && (
                      <td className="py-1.5 px-3 text-text-secondary whitespace-nowrap border-r border-border">
                        {row.apg}
                      </td>
                    )}

                    {sameInAllPeriods && !isReadOnlyLevel && (
                      <td className="py-1 px-2 bg-primary-50/40 border-r border-border">
                        <InlineNumberCell
                          rawInputValue={uniformRawVal}
                          displayText={uniformDisplay}
                          title={`Base avg: ${formatNum(avgBase)}`}
                          highlight={
                            avgDelta > 0 ? 'positive' : avgDelta < 0 ? 'negative' : 'none'
                          }
                          onCommit={(val) =>
                            isEntryLevel
                              ? handleEntryRowUniformChange(row, val)
                              : handleOverrideUniformChange(row, val)
                          }
                        />
                      </td>
                    )}

                    {(isEntryLevel || reconciliation.hasMismatch) && (
                      <td className="py-1 px-2 text-center whitespace-nowrap border-r border-border">
                        {row.hasMismatch ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span
                              title={
                                firstNonZeroDiffPeriod
                                  ? `${firstNonZeroDiffPeriod}: ${formatNum(
                                      row.diffByPeriod[firstNonZeroDiffPeriod],
                                      true
                                    )}`
                                  : undefined
                              }
                              className="px-1.5 py-0.5 rounded bg-negative-bg text-negative border border-negative/30 font-semibold tabular-nums"
                            >
                              {formatNum(netDiff, true)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleAutoBalance({ nodeId: row.nodeId, apg: row.apg })
                              }
                              disabled={isBalancing}
                              className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-semibold hover:bg-amber-200 cursor-pointer"
                            >
                              {labels.activity.editBar.autoBalance}
                            </button>
                          </div>
                        ) : (
                          <span className="text-text-secondary tabular-nums">0</span>
                        )}
                      </td>
                    )}

                    {periods.map((p) => {
                      const base = row.baseByPeriod[p] || 0;
                      const delta = row.deltaByPeriod[p] || 0;
                      const result = row.resultByPeriod[p] ?? base + delta;
                      const isOverridden = row.overriddenPeriods.includes(p);
                      const cellDisabled = isReadOnlyLevel || sameInAllPeriods;
                      const storedCellVal =
                        draftRow?.sameInAllPeriods === false
                          ? (draftRow.byPeriod?.[p] ?? 0)
                          : (draftRow?.uniformValue ?? 0);

                      const rawCellInput =
                        viewMode === 'edit'
                          ? result
                          : isEntryLevel && !sameInAllPeriods
                            ? storedCellVal
                            : inputMode === 'pct'
                              ? base !== 0
                                ? (delta / base) * 100
                                : 0
                              : delta;

                      const displayCell =
                        viewMode === 'edit'
                          ? formatNum(result)
                          : formatDeltaDisplay(
                              row,
                              p,
                              isEntryLevel && inputMode === 'pct' ? storedCellVal : undefined
                            );

                      const highlight = isOverridden
                        ? 'overridden'
                        : delta > 0
                          ? 'positive'
                          : delta < 0
                            ? 'negative'
                            : 'none';

                      return (
                        <td key={p} className="py-1 px-1.5 text-center">
                          <div className="flex items-center gap-0.5 justify-center">
                            <InlineNumberCell
                              rawInputValue={rawCellInput}
                              displayText={displayCell}
                              disabled={cellDisabled}
                              highlight={highlight}
                              hasIndicator={isOverridden}
                              title={`Base: ${formatNum(base)} | Change: ${formatNum(delta, true)} | Result: ${formatNum(result)}`}
                              onCommit={(val) =>
                                isEntryLevel
                                  ? handleEntryCellChange(row, p, val)
                                  : handleOverrideCellChange(row, p, val)
                              }
                              onRevert={
                                isOverrideLevel && isOverridden
                                  ? () => handleRevertOverrideCell(row, p)
                                  : undefined
                              }
                            />
                            {isOverrideLevel && isOverridden && !sameInAllPeriods && (
                              <button
                                type="button"
                                onClick={() => handleRevertOverrideCell(row, p)}
                                title="Revert override"
                                className="p-0.5 text-text-secondary hover:text-negative cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-bg-subtle border-t border-border">
        <div className="flex-1 min-w-0">
          {hardError ? (
            <p className="text-xs font-medium text-negative truncate">{hardError}</p>
          ) : reconciliation.hasMismatch ? (
            <p className="text-xs font-medium text-amber-800 truncate">
              Resolve or Auto-balance reconciliation differences to enable Save.
            </p>
          ) : (
            <p className="text-xs text-text-secondary truncate">
              {activityDraft.kind === 'adjustment'
                ? 'Positive cells add to Opportunity; negative cells add to Risk. Forecast stays unchanged.'
                : 'Saved activity adds to Total assumptions and moves Total header forecast.'}
              {previewData?.delta ? ` Net change: ${formatNum(previewData.delta.total, true)}` : ''}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSaveError(null);
              resetActivity();
            }}
            disabled={isSaving}
            className="px-3.5 py-1.5 text-xs font-medium text-text-secondary bg-surface border border-border rounded-card hover:bg-bg-subtle disabled:opacity-50 cursor-pointer"
          >
            {labels.activity.editBar.footerCancel}
          </button>
          <button
            type="button"
            onClick={() => setIsSaveDialogOpen(true)}
            disabled={saveBlocked}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-primary-700 rounded-card hover:bg-primary-900 disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>
              {isSaving
                ? labels.activity.editBar.saving
                : labels.activity.editBar.footerSaveByKind(activityDraft.kind)}
            </span>
          </button>
        </div>
      </div>

      <ActivitySaveDialog
        isOpen={isSaveDialogOpen}
        activityName={activityDraft.name}
        nextVersion={
          activityDraft.editingActivityId ? (activityDraft.editingVersion ?? 1) + 1 : undefined
        }
        isSaving={isSaving}
        onCancel={() => setIsSaveDialogOpen(false)}
        onConfirm={(note) => handleSave(false, note)}
      />

      <ActivityWarningsDialog
        isOpen={isWarningsOpen}
        warnings={pendingWarnings}
        isSaving={isSaving}
        onCancel={() => setIsWarningsOpen(false)}
        onAcknowledge={() => handleSave(true, pendingNote)}
      />
    </section>
  );
};

