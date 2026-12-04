import React, { useState, useRef, useEffect } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { ROW_DEFS } from '../../constants/tableRows';
import { DEFAULT_HIDDEN_ROWS, useTableStore } from '../../store/tableStore';

interface TableRowsMenuProps {
  rowLabels?: Record<string, string>;
}

export const TableRowsMenu: React.FC<TableRowsMenuProps> = ({ rowLabels }) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { hiddenRows, toggleRowVisibility, resetRowVisibility } = useTableStore();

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

  const hiddenCount = hiddenRows.length;
  const isDefault =
    hiddenRows.length === DEFAULT_HIDDEN_ROWS.length &&
    DEFAULT_HIDDEN_ROWS.every((id) => hiddenRows.includes(id));

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`h-8 px-2.5 rounded-card border text-xs font-medium flex items-center gap-1.5 shadow-sm transition-all ${open || !isDefault
            ? 'bg-primary-700 text-white border-primary-700'
            : 'bg-surface text-text-secondary border-border hover:border-primary-700 hover:text-primary-700 hover:bg-primary-50'
          }`}
        title="Show or hide table rows"
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        <span>Rows{hiddenCount > 0 ? ` (${ROW_DEFS.length - hiddenCount}/${ROW_DEFS.length})` : ''}</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-72 bg-surface border border-border-strong rounded-lg shadow-lg z-50 py-2 text-xs">
          <div className="flex items-center justify-between px-3 pb-1.5 mb-1 border-b border-border">
            <span className="font-semibold text-text-primary">Visible row types</span>
            <button
              type="button"
              onClick={resetRowVisibility}
              disabled={isDefault}
              className={`text-[11px] font-medium ${isDefault
                  ? 'text-text-secondary/50 cursor-default'
                  : 'text-primary-700 hover:underline cursor-pointer'
                }`}
            >
              Reset
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto px-1">
            {ROW_DEFS.map((def) => {
              const checked = !hiddenRows.includes(def.id);
              const label = rowLabels?.[def.id] || def.defaultLabel;
              return (
                <label
                  key={def.id}
                  className="flex items-center gap-2 px-2 py-1 rounded hover:bg-primary-50 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRowVisibility(def.id)}
                    className="rounded border-border text-primary-700 focus:ring-primary-500"
                  />
                  <span
                    className={`truncate ${def.bold ? 'font-bold text-text-primary' : 'text-text-primary'
                      } ${def.indented ? 'pl-2 text-text-secondary' : ''}`}
                    title={label}
                  >
                    {label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
