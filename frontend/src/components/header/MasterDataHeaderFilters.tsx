import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { labels } from '../../constants/labels';
import { useMasterDataHeaderFilters } from '../../hooks/useMasterDataFilters';
import { Tooltip } from '../common/Tooltip';
import { MasterDataPresetsMenu } from './MasterDataPresetsMenu';

interface HeaderMultiSelectProps {
  label: string;
  options: string[];
  selected: string[];
  allLabel: string;
  onChange: (selected: string[]) => void;
  disabled?: boolean;
  fullWidth?: boolean;
}

const HeaderMultiSelect: React.FC<HeaderMultiSelectProps> = ({
  label,
  options,
  selected,
  allLabel,
  onChange,
  disabled = false,
  fullWidth = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (disabled) setIsOpen(false);
  }, [disabled]);

  const toggleOption = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((item) => item !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  const summaryText =
    selected.length === 0
      ? allLabel
      : selected.length === 1
        ? selected[0]
        : labels.masterData.filters.selectedCount(selected.length);

  return (
    <div
      ref={containerRef}
      className={`relative ${fullWidth ? 'w-full' : ''}`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={label}
        className={`relative inline-flex flex-col justify-center text-left px-2 min-[1500px]:px-2.5 py-1.5 bg-white/12 border border-white/25 rounded-card transition-colors ${
          fullWidth
            ? 'w-full'
            : 'min-w-[96px] min-[1500px]:min-w-[138px] max-w-[140px] min-[1500px]:max-w-[165px]'
        } ${
          disabled
            ? 'opacity-50 cursor-not-allowed'
            : 'hover:bg-white/20 cursor-pointer'
        }`}
      >
        <span className="text-[10px] font-medium text-white/70 uppercase tracking-wider leading-none mb-0.5 truncate w-full">
          {label}
        </span>
        <span className="flex items-center justify-between gap-1 min-w-0 w-full">
          <span className="text-xs min-[1500px]:text-sm font-semibold text-white truncate">
            {summaryText}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-white/70 shrink-0 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {isOpen && !disabled && (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label={label}
          className="absolute left-0 top-full mt-1 min-w-[200px] max-w-[260px] bg-surface border border-border rounded-card shadow-lg z-40 max-h-56 overflow-y-auto p-1"
        >
          {options.length === 0 ? (
            <div className="px-2.5 py-2 text-xs text-text-secondary">
              {allLabel}
            </div>
          ) : (
            options.map((opt) => {
              const isChecked = selected.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  role="option"
                  aria-selected={isChecked}
                  onClick={() => toggleOption(opt)}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 hover:bg-primary-50 rounded text-left cursor-pointer text-xs font-medium text-text-primary transition-colors"
                >
                  <span
                    className={`w-3.5 h-3.5 border rounded flex items-center justify-center shrink-0 transition-colors ${
                      isChecked
                        ? 'bg-primary-700 border-primary-700 text-white'
                        : 'border-border-strong bg-surface'
                    }`}
                  >
                    {isChecked && <Check className="w-2.5 h-2.5" />}
                  </span>
                  <span className="truncate">{opt}</span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

interface MasterDataHeaderFiltersProps {
  variant?: 'desktop' | 'mobile';
}

export const MasterDataHeaderFilters: React.FC<MasterDataHeaderFiltersProps> = ({
  variant = 'desktop',
}) => {
  const {
    isDisabled,
    categories,
    brands,
    categoryOptions,
    brandOptions,
    setCategories,
    setBrands,
    clearHeaderFilters,
  } = useMasterDataHeaderFilters();

  const hasFilters = categories.length > 0 || brands.length > 0;
  const isMobile = variant === 'mobile';

  const controls = (
    <div
      className={
        isMobile
          ? 'grid grid-cols-1 sm:grid-cols-3 gap-2 w-full'
          : 'flex items-center gap-1.5'
      }
    >
      <MasterDataPresetsMenu disabled={isDisabled} fullWidth={isMobile} />
      <HeaderMultiSelect
        label={labels.masterData.filters.category}
        options={categoryOptions}
        selected={categories}
        allLabel={labels.masterData.filters.allCategories}
        onChange={setCategories}
        disabled={isDisabled}
        fullWidth={isMobile}
      />
      <HeaderMultiSelect
        label={labels.masterData.filters.brand}
        options={brandOptions}
        selected={brands}
        allLabel={labels.masterData.filters.allBrands}
        onChange={setBrands}
        disabled={isDisabled}
        fullWidth={isMobile}
      />
    </div>
  );

  return (
    <div
      className={
        isMobile
          ? 'flex flex-col gap-2 w-full'
          : 'flex items-center gap-1.5 shrink-0'
      }
    >
      {isDisabled ? (
        <Tooltip
          content={labels.masterData.filters.customerDisabledTooltip}
          align={isMobile ? 'left' : 'right'}
          className={isMobile ? 'w-full' : 'relative inline-flex'}
        >
          {controls}
        </Tooltip>
      ) : (
        controls
      )}

      <button
        type="button"
        onClick={clearHeaderFilters}
        disabled={!hasFilters}
        className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-card text-xs font-medium transition-colors ${
          hasFilters
            ? 'text-white bg-white/12 border border-white/25 hover:bg-white/20 cursor-pointer'
            : 'text-white/45 border border-transparent cursor-not-allowed'
        } ${isMobile ? 'self-end' : ''}`}
        aria-label={labels.masterData.filters.clear}
      >
        <X className="w-3.5 h-3.5" />
        <span>{labels.masterData.filters.clear}</span>
      </button>
    </div>
  );
};

