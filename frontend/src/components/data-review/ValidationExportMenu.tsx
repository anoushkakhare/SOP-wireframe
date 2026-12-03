import React, { useState, useRef, useEffect } from 'react';
import { Download, ChevronDown, FileSpreadsheet, FileText, Layers } from 'lucide-react';
import { DataValidationData } from '../../types';
import { ValidationTabKey } from '../../utils/bulkFixFile';
import { useUiStore } from '../../store/uiStore';
import { useExportContext } from '../../exports/useExportContext';
import { exportAllValidationIssues, exportValidationTab } from '../../exports/dataReviewExport';
import { labels } from '../../constants/labels';

interface ValidationExportMenuProps {
  tab: ValidationTabKey;
  validation: DataValidationData | undefined;
}

export const ValidationExportMenu: React.FC<ValidationExportMenuProps> = ({ tab, validation }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { addToast } = useUiStore();
  const ctx = useExportContext();

  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  const handleExportTab = async (format: 'xlsx' | 'csv') => {
    if (!validation || isExporting) return;
    setIsOpen(false);
    setIsExporting(true);
    try {
      const fileName = await exportValidationTab(tab, validation, format, ctx);
      addToast(labels.exports.toasts.tableSuccess(fileName), 'success');
    } catch {
      addToast(labels.exports.toasts.error, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAll = async () => {
    if (!validation || isExporting) return;
    setIsOpen(false);
    setIsExporting(true);
    try {
      const fileName = await exportAllValidationIssues(validation, ctx);
      addToast(labels.exports.toasts.tableSuccess(fileName), 'success');
    } catch {
      addToast(labels.exports.toasts.error, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        disabled={!validation || isExporting}
        onClick={() => setIsOpen((o) => !o)}
        className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
      >
        <Download className="w-3.5 h-3.5 text-gray-500" />
        <span>{isExporting ? labels.exports.chartMenu.exporting : 'Export'}</span>
        <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-30">
          <button
            type="button"
            onClick={() => handleExportTab('xlsx')}
            className="w-full px-3 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => handleExportTab('csv')}
            className="w-full px-3 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            CSV (.csv)
          </button>
          <div className="my-1 border-t border-gray-100" />
          <button
            type="button"
            onClick={handleExportAll}
            className="w-full px-3 py-1.5 text-left text-xs font-medium text-primary-700 hover:bg-primary-50 flex items-center gap-2 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            Export all issues
          </button>
        </div>
      )}
    </div>
  );
};
