import React, { useState, useRef, useEffect } from 'react';
import { Columns3, Check } from 'lucide-react';
import { RowDensity, useTableStore } from '../../store/tableStore';

const DENSITY_OPTIONS: { id: RowDensity; label: string; px: string }[] = [
  { id: 'compact', label: 'Compact', px: '24px' },
  { id: 'default', label: 'Default', px: '28px' },
  { id: 'comfortable', label: 'Comfortable', px: '36px' },
];

export const TableViewMenu: React.FC = () => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const {
    columnWidths,
    wrapText,
    rowDensity,
    requestFitColumns,
    resetColumnWidths,
    toggleWrapText,
    setRowDensity,
  } = useTableStore();

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const hasCustomWidths = Object.keys(columnWidths).length > 0;

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`h-8 px-2.5 rounded-full border text-xs font-medium flex items-center gap-1.5 shadow-sm transition-all ${open
            ? 'bg-primary-700 text-white border-primary-700'
            : 'bg-surface text-text-secondary border-border hover:border-primary-700 hover:text-primary-700 hover:bg-primary-50'
          }`}
        title="Table column and density options"
      >
        <Columns3 className="w-3.5 h-3.5" />
        <span>View</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-56 bg-surface border border-border-strong rounded-lg shadow-lg z-50 py-1.5 text-xs">
          <div className="px-3 py-1 text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
            Columns
          </div>
          <button
            type="button"
            onClick={() => {
              requestFitColumns();
              setOpen(false);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-primary-50 text-text-primary cursor-pointer"
          >
            Fit columns
          </button>
          <button
            type="button"
            onClick={() => {
              resetColumnWidths();
              setOpen(false);
            }}
            disabled={!hasCustomWidths}
            className={`w-full text-left px-3 py-1.5 ${hasCustomWidths
                ? 'hover:bg-primary-50 text-text-primary cursor-pointer'
                : 'text-text-secondary/50 cursor-default'
              }`}
          >
            Reset widths
          </button>

          <div className="my-1 border-t border-border" />

          <label className="flex items-center justify-between px-3 py-1.5 hover:bg-primary-50 cursor-pointer select-none">
            <span className="text-text-primary">Wrap text</span>
            <input
              type="checkbox"
              checked={wrapText}
              onChange={toggleWrapText}
              className="rounded border-border text-primary-700 focus:ring-primary-500"
            />
          </label>

          <div className="my-1 border-t border-border" />

          <div className="px-3 py-1 text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
            Row density
          </div>
          {DENSITY_OPTIONS.map((opt) => {
            const active = rowDensity === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRowDensity(opt.id)}
                className="w-full flex items-center justify-between px-3 py-1.5 hover:bg-primary-50 text-text-primary cursor-pointer"
              >
                <span>
                  {opt.label} <span className="text-text-secondary text-[11px]">({opt.px})</span>
                </span>
                {active && <Check className="w-3.5 h-3.5 text-primary-700" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

