/**
 * BottomDockInline – same logic as BottomDock but rendered inline
 * (no fixed positioning). Used inside FullscreenSplitLayout.
 * Shares the same tableStore / viewStore state as the regular BottomDock.
 */
import React from 'react';
import { PlanningTable } from './PlanningTable';
import { ModeHint } from './ModeHint';
import { TableFloatingButtons } from './TableFloatingButtons';
import { TableRowsMenu } from './TableRowsMenu';
import { TableViewMenu } from './TableViewMenu';
import { TableExportButton } from './TableExportButton';
import { TableResponse, ProductLevel, ProductLevelNum } from '../../types';
import { useTableStore } from '../../store/tableStore';
import { useUiStore } from '../../store/uiStore';
import { useViewStore } from '../../store/viewStore';
import { useCycle } from '../../hooks/useCycle';
import { labels } from '../../constants/labels';
import { computeTableScale } from '../../utils/tableScale';

interface BottomDockInlineProps {
  tableData?: TableResponse;
  level: ProductLevel;
  productLevelNum?: ProductLevelNum;
  isLoading?: boolean;
  isReviewMode?: boolean;
  isFullscreen?: boolean;
  readOnly?: boolean;
  onClose?: () => void;
}

export const BottomDockInline: React.FC<BottomDockInlineProps> = ({
  tableData,
  level,
  productLevelNum,
  isLoading = false,
  isReviewMode = false,
  isFullscreen = false,
  readOnly = false,
  onClose,
}) => {
  const {
    mode,
    draftEdits,
    isDesegregated,
    setMode,
    setCellEdit,
    revertCellEdit,
    saveEdits,
    discardEdits,
    hasUnsavedEdits,
  } = useTableStore();

  const { timeGrain, compare, measure, setTableVisible } = useViewStore();
  const isComparing = compare.on && Boolean(compare.b);
  const tableScale = React.useMemo(
    () => computeTableScale(tableData?.rows || [], tableData?.period || [], isComparing),
    [tableData?.rows, tableData?.period, isComparing]
  );
  const { cycle } = useCycle();
  const isCycleFrozen = cycle?.status === 'frozen' || cycle?.status === 'locked';
  const canEdit = !isReviewMode && !isCycleFrozen && !compare.on && (timeGrain === 'month' || timeGrain === 'week');
  const { disabledReasons } = labels.table;
  const disabledReason = isReviewMode
    ? disabledReasons.reviewMode
    : isCycleFrozen
      ? disabledReasons.cycleFrozen
      : compare.on
        ? disabledReasons.compareMode
        : disabledReasons.timeGrain;

  const { setDiscardConfirmModalOpen, addToast } = useUiStore();
  const hasDraft = Object.keys(draftEdits).length > 0;
  const effectiveMode = readOnly ? 'view' : mode;

  React.useEffect(() => {
    if (mode === 'edit' && !canEdit) setMode('view');
  }, [mode, canEdit, setMode]);

  const handleToggleEdit = () => {
    if (!canEdit) return;
    if (mode === 'edit') {
      if (hasDraft || hasUnsavedEdits()) {
        setDiscardConfirmModalOpen(true);
      } else {
        setMode('view');
      }
    } else {
      setMode('edit');
    }
  };

  const handleToggleDelta = () => {
    setMode(mode === 'delta' ? 'view' : 'delta');
  };

  const handleHideTable = () => {
    if (onClose) {
      onClose();
    } else {
      if (hasDraft) discardEdits();
      setTableVisible(false);
    }
  };

  const handleCloseOrSave = () => {
    if (mode === 'edit') {
      saveEdits();
      addToast(labels.toasts.editSaved, 'success');
    } else {
      handleHideTable();
    }
  };

  return (
    // flex-col fills the parent container's height
    <div className="flex flex-col h-full bg-surface">
      {/* Control bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-primary-50 border-b border-border shrink-0">
        <div className="flex-1 mr-4">
          <ModeHint mode={effectiveMode} isDesegregated={isDesegregated} scale={tableScale} measure={measure} readOnly={readOnly} />
        </div>
        <div className="shrink-0 flex items-center gap-3">
          {!readOnly && hasDraft && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300 shadow-sm animate-in fade-in">
              Previewing unsaved edits
            </span>
          )}
          <TableRowsMenu rowLabels={tableData?.rowLabels} />
          <TableViewMenu />
          <TableExportButton tableData={tableData} />
          {!readOnly && (
            <TableFloatingButtons
              mode={mode}
              onToggleEdit={handleToggleEdit}
              onToggleDelta={handleToggleDelta}
              onCloseOrSave={handleCloseOrSave}
              onHideTable={handleHideTable}
              canEdit={canEdit}
              disabledTooltip={disabledReason}
            />
          )}
        </div>
      </div>

      {/* Table body — PlanningTable owns the single scroll container */}
      <div className="flex-1 min-h-0 overflow-hidden bg-surface flex flex-col">
        <PlanningTable
          rows={tableData?.rows || []}
          period={tableData?.period || []}
          currentMonthIndex={tableData?.currentMonthIndex || 5}
          level={level}
          productLevelNum={productLevelNum}
          rowLabels={tableData?.rowLabels}
          mode={effectiveMode}
          draftEdits={draftEdits}
          onCellEdit={(row, defType, month, deltaBase) => {
            const fu = row.forecastUnit || row.product || row.forecastGroup || row.brand || row.id;
            const apg = row.apg || 'All';
            setCellEdit(
              {
                forecastUnit: fu,
                apg,
                period: month,
                defType,
                rowMeta: {
                  fuId: row.id,
                  forecastUnit: fu,
                  forecastGroup: row.forecastGroup,
                  brand: row.brand,
                  sop: row.sop,
                  category: row.category,
                  unitsPerCase: row.unitsPerCase || 12,
                  price: row.price || 100,
                },
              },
              deltaBase
            );
          }}
          onCellRevert={(row, defType, month) => {
            const fu = row.forecastUnit || row.product || row.forecastGroup || row.brand || row.id;
            const apg = row.apg || 'All';
            revertCellEdit({ forecastUnit: fu, apg, period: month, defType });
          }}
          isLoading={isLoading}
          isFullscreen={isFullscreen}
          readOnly={readOnly}
          scale={tableScale}
        />
      </div>
    </div>
  );
};
