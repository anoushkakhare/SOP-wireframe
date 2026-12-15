import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileDown, FileSpreadsheet, Layers, Table2 } from 'lucide-react';
import { labels } from '../../constants/labels';
import {
  exportMasterDataExcel,
  getMasterDataExportCounts,
  MasterDataExportScope,
} from '../../exports/masterDataExport';
import { useDataReviewCombos, useDataReviewReadiness } from '../../hooks/useDataReview';
import { useMasterDataRecords } from '../../hooks/useMasterData';
import { useMasterDataHeaderFilters } from '../../hooks/useMasterDataFilters';
import { useMasterDataNavStore } from '../../pages/masterData/sections';
import { useUiStore } from '../../store/uiStore';

interface MasterDataExportRailActionProps {
  variant: 'desktop' | 'mobile';
}

export const MasterDataExportRailAction: React.FC<MasterDataExportRailActionProps> = ({
  variant,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeSectionId = useMasterDataNavStore((s) => s.activeSectionId);
  const activeCatalogTab = useMasterDataNavStore((s) => s.activeCatalogTab);
  const localFilters = useMasterDataNavStore((s) => s.localFilters);
  const { headerFilters, hierarchyIndex } = useMasterDataHeaderFilters();

  const { data: records = [], isLoading: isRecordsLoading } = useMasterDataRecords();
  const { data: combos = [], isLoading: isCombosLoading } = useDataReviewCombos();
  const { data: readiness } = useDataReviewReadiness();
  const { addToast } = useUiStore();

  const isLoading = isRecordsLoading || isCombosLoading;
  const isComboPacksChecked =
    readiness?.checklist.find((c) => c.id === 'combo_packs_reviewed')?.checked ?? false;

  const counts = useMemo(
    () =>
      getMasterDataExportCounts({
        activeSectionId,
        activeCatalogTab,
        records,
        combos,
        headerFilters,
        localFilters,
        hierarchyIndex,
      }),
    [
      activeSectionId,
      activeCatalogTab,
      records,
      combos,
      headerFilters,
      localFilters,
      hierarchyIndex,
    ]
  );

  const hasAnyRows = counts.all > 0;
  const isButtonDisabled = isExporting || (!isLoading && !hasAnyRows);
  const buttonTooltip =
    !isLoading && !hasAnyRows
      ? labels.masterData.exportMenu.noRowsTooltip
      : labels.masterData.exportTooltip;

  useEffect(() => {
    if (!isOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const handleExport = async (scope: MasterDataExportScope) => {
    if (isExporting) return;
    setIsOpen(false);
    setIsExporting(true);
    try {
      const fileName = await exportMasterDataExcel({
        scope,
        activeSectionId,
        activeCatalogTab,
        records,
        combos,
        isComboPacksChecked,
        headerFilters,
        localFilters,
        hierarchyIndex,
      });
      addToast(labels.exports.toasts.tableSuccess(fileName), 'success');
    } catch {
      addToast(labels.exports.toasts.error, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const options: Array<{
    scope: MasterDataExportScope;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      scope: 'tab',
      label: labels.masterData.exportMenu.currentTab,
      count: counts.currentTab,
      icon: <Table2 className="w-3.5 h-3.5 text-primary-700 shrink-0" />,
    },
    {
      scope: 'section',
      label: labels.masterData.exportMenu.currentSection,
      count: counts.currentSection,
      icon: <Layers className="w-3.5 h-3.5 text-primary-700 shrink-0" />,
    },
    {
      scope: 'all',
      label: labels.masterData.exportMenu.allMasterData,
      count: counts.all,
      icon: <FileSpreadsheet className="w-3.5 h-3.5 text-primary-700 shrink-0" />,
    },
  ];

  const menuPopover = isOpen && (
    <div
      role="menu"
      aria-label={labels.masterData.exportMenu.title}
      className={
        variant === 'desktop'
          ? 'absolute left-[76px] bottom-2 w-60 bg-surface border border-border rounded-card shadow-lg py-1.5 z-50'
          : 'fixed bottom-16 right-2 w-60 bg-surface border border-border rounded-card shadow-lg py-1.5 z-50'
      }
    >
      <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-text-secondary border-b border-border">
        {labels.masterData.exportMenu.title}
      </div>
      <div className="py-1">
        {options.map((opt) => {
          const disabled = isExporting || opt.count === 0;
          return (
            <button
              key={opt.scope}
              type="button"
              role="menuitem"
              disabled={disabled}
              title={opt.count === 0 ? labels.masterData.exportMenu.noRowsTooltip : undefined}
              onClick={() => handleExport(opt.scope)}
              className="w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 text-text-primary hover:bg-primary-50 hover:text-primary-700 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-text-primary"
            >
              <span className="flex items-center gap-2 font-medium truncate">
                {opt.icon}
                <span className="truncate">{opt.label}</span>
              </span>
              <span className="text-[11px] text-text-secondary shrink-0">
                {labels.masterData.exportMenu.rowCount(opt.count)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  if (variant === 'mobile') {
    return (
      <div ref={containerRef} className="relative flex-1 flex items-center justify-center">
        <button
          type="button"
          onClick={() => !isButtonDisabled && setIsOpen((o) => !o)}
          disabled={isButtonDisabled}
          title={buttonTooltip}
          aria-label={buttonTooltip}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          className="flex flex-col items-center justify-center w-full py-1 transition-colors text-text-secondary hover:bg-primary-50 disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <FileDown className="w-[22px] h-[22px] shrink-0" />
          <span className="text-[10px] mt-0.5 tracking-tight">
            {isExporting ? labels.masterData.exportMenu.exporting : labels.exports.tableButton}
          </span>
        </button>
        {menuPopover}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center w-full px-1.5 py-2 border-t border-border shrink-0"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <button
        type="button"
        onClick={() => !isButtonDisabled && setIsOpen((o) => !o)}
        disabled={isButtonDisabled}
        title={isButtonDisabled ? buttonTooltip : undefined}
        aria-label={buttonTooltip}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`w-full min-h-[56px] py-1 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-primary-700 focus:outline-none disabled:opacity-45 disabled:cursor-not-allowed ${
          isOpen
            ? 'bg-primary-50 text-primary-700'
            : 'text-text-secondary hover:bg-primary-50 hover:text-primary-700'
        }`}
      >
        <FileDown className="w-[22px] h-[22px] transition-colors shrink-0" />
        <span
          className="text-[10.5px] font-medium leading-[1.15] text-center px-1"
          style={{ fontSize: '10.5px', fontWeight: 500, lineHeight: 1.15 }}
        >
          {isExporting ? labels.masterData.exportMenu.exporting : labels.exports.tableButton}
        </span>
      </button>

      {isHovered && !isOpen && (
        <div className="absolute left-[76px] top-1/2 -translate-y-1/2 px-2.5 py-1.5 bg-text-primary text-surface text-xs font-medium rounded-md shadow-lg whitespace-nowrap z-50 pointer-events-none animate-in fade-in slide-in-from-left-1 duration-150">
          {buttonTooltip}
          <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-text-primary" />
        </div>
      )}

      {menuPopover}
    </div>
  );
};
