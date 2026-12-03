import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Wrench, ChevronDown, Download, Upload } from 'lucide-react';
import { DataValidationData } from '../../types';
import { useUiStore } from '../../store/uiStore';
import { labels } from '../../constants/labels';
import {
  ValidationTabKey,
  buildBulkFixTemplate,
  downloadCsvFile,
  parseSpreadsheetFile,
  validateAndMatchBulkFixRows,
} from '../../utils/bulkFixFile';

type BulkButtonTone = 'primary' | 'amber';

interface BulkActionItem {
  id: string;
  label: string;
}

interface BulkTabConfig {
  label: string;
  tone: BulkButtonTone;
  icon: 'wrench' | 'upload';
  items: BulkActionItem[];
}

const TONE_CLASSES: Record<BulkButtonTone, string> = {
  primary: 'bg-primary-700 text-white hover:bg-primary-900',
  amber: 'bg-amber-600 text-white hover:bg-amber-700',
};

const BULK_TAB_CONFIG: Record<ValidationTabKey, BulkTabConfig> = {
  mapping: {
    label: labels.dataValidation.bulkActions.mapping.label,
    tone: 'primary',
    icon: 'wrench',
    items: [
      { id: 'master', label: labels.dataValidation.bulkActions.items.fixMasterData },
      { id: 'transaction', label: labels.dataValidation.bulkActions.items.fixTransactionCode },
    ],
  },
  nulls: {
    label: labels.dataValidation.bulkActions.nulls.label,
    tone: 'amber',
    icon: 'wrench',
    items: [
      { id: 'zero', label: labels.dataValidation.bulkActions.items.zero },
      { id: 'mean', label: labels.dataValidation.bulkActions.items.mean },
      { id: 'median', label: labels.dataValidation.bulkActions.items.median },
    ],
  },
  missing: {
    label: labels.dataValidation.bulkActions.missing.label,
    tone: 'primary',
    icon: 'upload',
    items: [],
  },
};

interface BulkFixMenuProps {
  tab: ValidationTabKey;
  validation: DataValidationData | undefined;
  remainingCount?: number;
  isBusy?: boolean;
  onSelectAction?: (tab: ValidationTabKey, actionId: string) => void;
  onApplyBulkFix: (
    tab: ValidationTabKey,
    updates: Array<{ id: string; correctedValue: string }>
  ) => Promise<void>;
}

const POPOVER_WIDTH = 208;

export const BulkFixMenu: React.FC<BulkFixMenuProps> = ({
  tab,
  validation,
  remainingCount = 0,
  isBusy = false,
  onSelectAction,
  onApplyBulkFix,
}) => {
  const config = BULK_TAB_CONFIG[tab];
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addToast } = useUiStore();

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const left = Math.max(
      8,
      Math.min(rect.right - POPOVER_WIDTH, window.innerWidth - POPOVER_WIDTH - 8)
    );
    setCoords({
      top: rect.bottom + 6,
      left,
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        buttonRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, updatePosition]);

  const handleDownloadTemplate = () => {
    if (!validation) return;
    const { filename, csv, rowCount } = buildBulkFixTemplate(tab, validation);
    downloadCsvFile(filename, csv);
    setIsOpen(false);
    addToast(
      rowCount > 0
        ? `Downloaded template with ${rowCount} affected record${rowCount === 1 ? '' : 's'}`
        : 'Downloaded template (0 remaining affected records)',
      'info'
    );
  };

  const handleUploadClick = () => {
    setIsOpen(false);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !validation) return;

    setIsProcessing(true);
    try {
      const matrix = await parseSpreadsheetFile(file);
      const result = validateAndMatchBulkFixRows(tab, matrix, validation);

      if (!result.valid) {
        addToast(result.headerError || 'Invalid template columns.', 'error');
        return;
      }

      const fixedCount = result.updates.length;
      const { skippedCount, errors } = result;

      if (fixedCount > 0) {
        await onApplyBulkFix(tab, result.updates);
      }

      const errorPreview =
        errors.length > 0
          ? ` (${errors.slice(0, 3).join('; ')}${
              errors.length > 3 ? `; +${errors.length - 3} more` : ''
            })`
          : '';
      const summary = `Bulk fix: ${fixedCount} fixed, ${skippedCount} skipped, ${errors.length} error${
        errors.length === 1 ? '' : 's'
      }${errorPreview}`;

      if (errors.length > 0 && fixedCount === 0) {
        addToast(summary, 'error');
      } else if (errors.length > 0 || fixedCount === 0) {
        addToast(summary, 'info');
      } else {
        addToast(summary, 'success');
      }
    } catch (err: any) {
      addToast(err?.message || 'Failed to process uploaded file', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const disabled = isBusy || isProcessing || !validation;
  const Icon = config.icon === 'upload' ? Upload : Wrench;

  return (
    <div className="relative inline-flex">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer inline-flex items-center gap-1 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed ${TONE_CLASSES[config.tone]}`}
      >
        <Icon className="w-3 h-3" />
        <span>{config.label}</span>
        <ChevronDown className="w-3 h-3" />
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />

      {isOpen &&
        createPortal(
          <div
            ref={popoverRef}
            role="menu"
            style={{ top: `${coords.top}px`, left: `${coords.left}px`, width: `${POPOVER_WIDTH}px` }}
            className="fixed z-50 bg-white rounded-lg shadow-lg border border-gray-200 py-1 animate-in fade-in zoom-in-95"
          >
            {config.items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                disabled={remainingCount === 0}
                onClick={() => {
                  setIsOpen(false);
                  onSelectAction?.(tab, item.id);
                }}
                className={`w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 hover:text-gray-900 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  idx > 0 ? 'border-t border-gray-100' : ''
                }`}
              >
                {item.label}
              </button>
            ))}
            {config.items.length > 0 && (
              <div className="my-1 border-t border-gray-200" role="separator" />
            )}
            <button
              type="button"
              role="menuitem"
              onClick={handleDownloadTemplate}
              className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 hover:text-gray-900 cursor-pointer flex items-center gap-2"
            >
              <Download className="w-3.5 h-3.5 text-primary-700 shrink-0" />
              <span>{labels.dataValidation.bulkActions.items.downloadTemplate}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleUploadClick}
              className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 hover:text-gray-900 cursor-pointer border-t border-gray-100 flex items-center gap-2"
            >
              <Upload className="w-3.5 h-3.5 text-primary-700 shrink-0" />
              <span>{labels.dataValidation.bulkActions.items.uploadCorrectedFile}</span>
            </button>
          </div>,
          document.body
        )}
    </div>
  );
};
