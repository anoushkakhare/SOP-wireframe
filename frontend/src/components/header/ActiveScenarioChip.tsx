import React, { useState, useRef, useEffect } from 'react';
import { Eye, ChevronDown, Check } from 'lucide-react';
import { useScenarios } from '../../hooks/useScenarios';
import { useScenarioStore } from '../../store/scenarioStore';
import { useViewStore } from '../../store/viewStore';

export const ActiveScenarioChip: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { scenarios } = useScenarios();
  const { activeScenario, isBaselineOnly, setActiveScenario, setBaselineOnly } = useScenarioStore();
  const { activityMode } = useViewStore();
  const isActivityActive = activityMode !== 'none';

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setIsOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const activeLabel = isBaselineOnly
    ? 'Baseline only'
    : activeScenario?.name || 'Baseline only';
  const chipTooltip =
    "Choose which scenario's activities and adjustments the dashboard shows. Baseline only = none applied.";

  return (
    <div className="relative flex items-center shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => !isActivityActive && setIsOpen((o) => !o)}
        disabled={isActivityActive}
        aria-label={`Viewing: ${activeLabel}`}
        title={chipTooltip}
        className="h-8 min-[1500px]:h-9 px-2.5 flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 text-white hover:bg-white/25 hover:border-white/50 transition-all shadow-sm max-w-[210px] min-[1500px]:max-w-[260px] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <Eye className="w-3.5 h-3.5 shrink-0" />
        <span className="text-[11px] min-[1500px]:text-xs font-medium truncate">
          Viewing: {activeLabel}
        </span>
        <ChevronDown className="w-3 h-3 shrink-0 opacity-80" />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Viewing scenario"
          className="absolute right-0 top-full mt-2 w-64 bg-surface border border-border rounded-card shadow-xl py-1 z-50 animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-text-secondary border-b border-border">
            Baseline
          </div>
          <button
            type="button"
            role="option"
            aria-selected={isBaselineOnly || !activeScenario}
            onClick={() => {
              setBaselineOnly();
              setIsOpen(false);
            }}
            className="w-full px-3 py-2 text-left text-xs hover:bg-bg-page flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="font-medium text-text-primary">Baseline only</span>
            {(isBaselineOnly || !activeScenario) && <Check className="w-3.5 h-3.5 text-primary-700 shrink-0" />}
          </button>

          {scenarios.length > 0 && (
            <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-text-secondary border-t border-b border-border mt-1">
              Scenarios
            </div>
          )}

          <div className="max-h-60 overflow-y-auto">
            {scenarios.map((scen) => {
              const selected = !isBaselineOnly && activeScenario?.id === scen.id;
              return (
                <button
                  key={scen.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveScenario(scen);
                    setIsOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-xs hover:bg-bg-page flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0 flex items-center gap-1.5">
                    <span className="font-medium text-text-primary truncate">{scen.name}</span>
                    {scen.status === 'committed' && (
                      <span className="px-1.5 py-0.5 text-[9px] font-semibold rounded bg-emerald-100 text-emerald-800 shrink-0">
                        Committed
                      </span>
                    )}
                  </div>
                  {selected && <Check className="w-3.5 h-3.5 text-primary-700 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
