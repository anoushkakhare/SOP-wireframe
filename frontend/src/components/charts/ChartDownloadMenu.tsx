import React, { useEffect, useRef, useState } from 'react';
import { Download, FileSpreadsheet, Image as ImageIcon, Loader2 } from 'lucide-react';
import { labels } from '../../constants/labels';
import { useUiStore } from '../../store/uiStore';
import { useExportContext } from '../../exports/useExportContext';
import {
  ChartSheetModel,
  downloadChartPng,
  exportChartToExcel,
} from '../../exports/chartExport';

export interface ChartExportConfig {
  chartId: string;
  area: string;
  title: string;
  getSheetModel: () => ChartSheetModel;
  compareACycle?: string;
}

interface ChartDownloadMenuProps {
  config: ChartExportConfig;
  chartContainerRef: React.RefObject<HTMLDivElement | null>;
}

export const ChartDownloadMenu: React.FC<ChartDownloadMenuProps> = ({
  config,
  chartContainerRef,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { addToast } = useUiStore();
  const ctx = useExportContext(config.compareACycle);
  const l = labels.exports;

  useEffect(() => {
    if (!isOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [isOpen]);

  const handleDownloadPng = async () => {
    setIsExporting(true);
    try {
      const fileName = await downloadChartPng(
        chartContainerRef.current,
        config.area,
        config.title,
        ctx
      );
      addToast(l.toasts.chartPngSuccess(fileName), 'success');
      setIsOpen(false);
    } catch {
      addToast(l.toasts.error, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadExcel = async () => {
    setIsExporting(true);
    try {
      const model = config.getSheetModel();
      const fileName = await exportChartToExcel(config.area, model, ctx);
      addToast(l.toasts.chartExcelSuccess(fileName), 'success');
      setIsOpen(false);
    } catch {
      addToast(l.toasts.error, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        disabled={isExporting}
        aria-label={l.chartMenu.tooltip}
        title={l.chartMenu.tooltip}
        className="w-7 h-7 flex items-center justify-center rounded-card hover:bg-primary-50 text-text-secondary hover:text-primary-700 transition-colors border border-transparent hover:border-border disabled:opacity-50"
      >
        {isExporting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Download className="w-3.5 h-3.5" />
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-1 w-48 rounded-card bg-surface border border-border-strong shadow-lg py-1 z-40 animate-in fade-in zoom-in-95 duration-100"
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleDownloadPng}
            disabled={isExporting}
            className="w-full px-3 py-1.5 text-left text-xs text-text-primary hover:bg-primary-50 hover:text-primary-700 flex items-center gap-2 disabled:opacity-50"
          >
            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{l.chartMenu.downloadPng}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={handleDownloadExcel}
            disabled={isExporting}
            className="w-full px-3 py-1.5 text-left text-xs text-text-primary hover:bg-primary-50 hover:text-primary-700 flex items-center gap-2 disabled:opacity-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
            <span>{l.chartMenu.downloadExcel}</span>
          </button>
        </div>
      )}
    </div>
  );
};
