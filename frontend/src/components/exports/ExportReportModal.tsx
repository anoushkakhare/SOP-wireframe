import React, { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { Modal } from '../layout/Modal';
import { KpiItem } from '../../types';
import { useViewStore } from '../../store/viewStore';
import { useUiStore } from '../../store/uiStore';
import { labels } from '../../constants/labels';
import { useExportContext } from '../../exports/useExportContext';
import {
  exportSummaryReport,
  ReportChartEntry,
  ReportFormat,
  ReportSectionFlags,
} from '../../exports/reportExport';

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  kpis: KpiItem[];
  chartTitles: {
    forecastTrend: string;
    buildupOrByLevel: string;
    forecastBridge: string;
    productMix: string;
  };
  compareACycle?: string;
}

export const ExportReportModal: React.FC<ExportReportModalProps> = ({
  isOpen,
  onClose,
  kpis,
  chartTitles,
  compareACycle,
}) => {
  const [format, setFormat] = useState<ReportFormat>('pdf');
  const [sections, setSections] = useState<ReportSectionFlags>({
    kpis: true,
    forecastTrend: true,
    buildupOrByLevel: true,
    forecastBridge: true,
    productMix: true,
  });
  const [isExporting, setIsExporting] = useState(false);

  const { measure, currency } = useViewStore();
  const { addToast } = useUiStore();
  const ctx = useExportContext(compareACycle);

  const l = labels.exports;
  const ml = l.reportModal;
  const anySelected = Object.values(sections).some(Boolean);

  const toggle = (key: keyof ReportSectionFlags) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleGenerate = async () => {
    if (!anySelected) return;
    setIsExporting(true);
    try {
      const charts: ReportChartEntry[] = [];
      if (sections.forecastTrend) {
        charts.push({
          id: 'chart-line',
          title: chartTitles.forecastTrend,
          containerEl: document.querySelector('[data-export-chart="chart-line"]'),
        });
      }
      if (sections.buildupOrByLevel) {
        charts.push({
          id: 'chart-stacked',
          title: chartTitles.buildupOrByLevel,
          containerEl: document.querySelector('[data-export-chart="chart-stacked"]'),
        });
      }
      if (sections.forecastBridge) {
        charts.push({
          id: 'chart-waterfall',
          title: chartTitles.forecastBridge,
          containerEl: document.querySelector('[data-export-chart="chart-waterfall"]'),
        });
      }
      if (sections.productMix) {
        charts.push({
          id: 'chart-treemap',
          title: chartTitles.productMix,
          containerEl: document.querySelector('[data-export-chart="chart-treemap"]'),
        });
      }

      const fileName = await exportSummaryReport({
        format,
        sections,
        context: ctx,
        kpis,
        measure,
        currency,
        charts,
      });
      addToast(l.toasts.reportSuccess(fileName), 'success');
      onClose();
    } catch {
      addToast(l.toasts.error, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const sectionItems: Array<{ key: keyof ReportSectionFlags; label: string }> = [
    { key: 'kpis', label: ml.sections.kpis },
    { key: 'forecastTrend', label: ml.sections.forecastTrend },
    { key: 'buildupOrByLevel', label: ml.sections.buildupOrByLevel },
    { key: 'forecastBridge', label: ml.sections.forecastBridge },
    { key: 'productMix', label: ml.sections.productMix },
  ];

  return (
    <Modal isOpen={isOpen} onClose={() => !isExporting && onClose()} title={ml.title} maxWidth="max-w-sm">
      <div className="p-5 space-y-4">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
            {ml.formatLabel}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(['pdf', 'pptx'] as const).map((fmt) => (
              <label
                key={fmt}
                className={`flex items-center gap-2 px-3 py-2 rounded-card border text-xs font-medium cursor-pointer transition-colors ${
                  format === fmt
                    ? 'border-primary-700 bg-primary-50 text-primary-900'
                    : 'border-border bg-surface text-text-primary hover:bg-primary-50/40'
                }`}
              >
                <input
                  type="radio"
                  name="report-format"
                  checked={format === fmt}
                  onChange={() => setFormat(fmt)}
                  className="accent-primary-700"
                />
                <span>{fmt === 'pdf' ? ml.formatPdf : ml.formatPptx}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-border">
          <div className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
            {ml.sectionsLabel}
          </div>
          <div className="space-y-1.5">
            {sectionItems.map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2.5 text-xs text-text-primary cursor-pointer py-0.5"
              >
                <input
                  type="checkbox"
                  checked={sections[item.key]}
                  onChange={() => toggle(item.key)}
                  className="accent-primary-700 rounded"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
          {!anySelected && (
            <p className="text-[11px] text-negative">{ml.noSections}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            className="px-3 py-1.5 rounded-card border border-border bg-surface text-xs font-medium text-text-secondary hover:text-text-primary disabled:opacity-50"
          >
            {ml.cancel}
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isExporting || !anySelected}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-card bg-primary-700 text-white text-xs font-semibold hover:bg-primary-600 disabled:opacity-60 transition-colors"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{ml.exporting}</span>
              </>
            ) : (
              <>
                <FileDown className="w-3.5 h-3.5" />
                <span>{ml.confirm}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};
