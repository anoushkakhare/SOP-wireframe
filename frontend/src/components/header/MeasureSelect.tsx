import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { labels } from '../../constants/labels';
import { useViewStore } from '../../store/viewStore';
import {
  CURRENCY_CODES,
  CurrencyCode,
  getCurrencySymbol,
  getMeasureGroup,
  MeasureGroup,
  normalizeCurrency,
  normalizeMeasure,
  VOLUME_UNITS,
  VolumeUnit,
} from '@shared/measure';

export function formatMeasurePillLabel(measure: string, currency?: string): string {
  const mp = labels.header.selects.measurePopover;
  const normMeas = normalizeMeasure(measure);
  if (normMeas === 'value') {
    const sym = getCurrencySymbol(currency);
    return mp.formatPill(mp.groupOptions.value, sym);
  }
  return mp.formatPill(mp.groupOptions.volume, mp.volumeOptions[normMeas]);
}

export function formatMeasureAxisUnit(measure: string, currency?: string): string {
  const mp = labels.header.selects.measurePopover;
  const normMeas = normalizeMeasure(measure);
  if (normMeas === 'value') {
    return getCurrencySymbol(currency);
  }
  return mp.volumeOptions[normMeas];
}

interface MeasurePanelProps {
  onClose: () => void;
  className?: string;
}

export const MeasurePanel: React.FC<MeasurePanelProps> = ({ onClose, className = '' }) => {
  const { measure, currency, setMeasure, setCurrency } = useViewStore();
  const mp = labels.header.selects.measurePopover;
  const normMeas = normalizeMeasure(measure);
  const normCurr = normalizeCurrency(currency);
  const activeGroup: MeasureGroup = getMeasureGroup(normMeas);
  const lastVolumeRef = useRef<VolumeUnit>(normMeas === 'value' ? 'cases' : normMeas);

  useEffect(() => {
    if (normMeas !== 'value') {
      lastVolumeRef.current = normMeas;
    }
  }, [normMeas]);

  const handleGroupChange = (group: MeasureGroup) => {
    if (group === 'volume') {
      setMeasure(lastVolumeRef.current);
    } else {
      setMeasure('value');
      if (!currency) setCurrency('INR');
    }
  };

  const handleVolumeSelect = (unit: VolumeUnit) => {
    lastVolumeRef.current = unit;
    setMeasure(unit);
    onClose();
  };

  const handleCurrencySelect = (code: CurrencyCode) => {
    setMeasure('value');
    setCurrency(code);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label={mp.title}
      className={`bg-surface border border-border shadow-xl p-3.5 z-50 ${className}`}
    >
      <div className="flex items-center justify-between pb-2 mb-3 border-b border-border">
        <span className="text-xs font-bold text-text-primary">{mp.title}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label={mp.close}
          className="p-1 rounded text-text-secondary hover:text-text-primary hover:bg-bg-page transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-3">
        <div
          role="group"
          aria-label={mp.title}
          className="grid grid-cols-2 gap-1 p-1 rounded-card bg-bg-page border border-border"
        >
          {(['volume', 'value'] as MeasureGroup[]).map((grp) => {
            const active = activeGroup === grp;
            return (
              <button
                key={grp}
                type="button"
                aria-pressed={active}
                onClick={() => handleGroupChange(grp)}
                className={`px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-700 text-white shadow-xs'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface'
                }`}
              >
                {mp.groupOptions[grp]}
              </button>
            );
          })}
        </div>

        {activeGroup === 'volume' ? (
          <div className="grid grid-cols-3 gap-1.5">
            {VOLUME_UNITS.map((unit) => {
              const active = normMeas === unit;
              return (
                <button
                  key={unit}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleVolumeSelect(unit)}
                  className={`px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer border ${
                    active
                      ? 'bg-primary-700 text-white border-primary-700 shadow-xs'
                      : 'bg-bg-page text-text-secondary border-border hover:text-text-primary hover:bg-surface'
                  }`}
                >
                  {mp.volumeOptions[unit]}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="grid grid-cols-3 gap-1.5">
              {CURRENCY_CODES.map((code) => {
                const active = normMeas === 'value' && normCurr === code;
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleCurrencySelect(code)}
                    className={`px-2 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer border ${
                      active
                        ? 'bg-primary-700 text-white border-primary-700 shadow-xs'
                        : 'bg-bg-page text-text-secondary border-border hover:text-text-primary hover:bg-surface'
                    }`}
                  >
                    {mp.currencyOptions[code].label}
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-text-secondary text-right">
              {mp.demoRatesNote}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface MeasureSelectProps {
  disabled?: boolean;
  title?: string;
  compact?: boolean;
}

export const MeasureSelect: React.FC<MeasureSelectProps> = ({
  disabled = false,
  title,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { measure, currency } = useViewStore();
  const { selects } = labels.header;
  const displayValue = formatMeasurePillLabel(measure, currency);

  useEffect(() => {
    if (disabled && isOpen) setIsOpen(false);
  }, [disabled, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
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

  return (
    <div
      className={`relative inline-flex shrink ${compact ? 'w-full' : ''}`}
      ref={containerRef}
    >
      <button
        type="button"
        onClick={() => !disabled && setIsOpen((o) => !o)}
        disabled={disabled}
        title={title}
        aria-label={`${selects.measure}: ${displayValue}`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`relative inline-flex flex-col justify-center ${
          compact
            ? 'w-full'
            : 'min-w-[118px] min-[1500px]:min-w-[140px] max-w-[165px] min-[1500px]:max-w-none'
        } shrink px-2 min-[1500px]:px-2.5 py-1.5 bg-white/12 border border-white/25 rounded-card hover:bg-white/20 disabled:opacity-50 disabled:hover:bg-white/12 disabled:cursor-not-allowed transition-colors cursor-pointer text-left`}
      >
        <span className="text-[10px] font-medium text-white/70 uppercase tracking-wider leading-none mb-0.5 truncate">
          {selects.measure}
        </span>
        <div className="flex items-center justify-between gap-1.5 min-w-0 w-full">
          <span className="text-xs min-[1500px]:text-sm font-semibold text-white truncate">
            {displayValue}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-white/70 shrink-0" />
        </div>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/40 z-40 sm:hidden"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />
          <MeasurePanel
            onClose={() => setIsOpen(false)}
            className="fixed inset-x-0 bottom-0 rounded-t-card sm:rounded-card sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-2 sm:w-64"
          />
        </>
      )}
    </div>
  );
};

