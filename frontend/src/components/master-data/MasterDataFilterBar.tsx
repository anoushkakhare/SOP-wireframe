import React, { useMemo } from 'react';
import { AlertCircle, Search, X } from 'lucide-react';
import {
  MASTER_DATA_APG_OPTIONS,
  MASTER_DATA_STATUS_ORDER,
  MASTER_DATA_UNSCOPED_APG_VALUE,
  MasterDataStatus,
} from '@shared/masterData';
import { labels } from '../../constants/labels';
import { SingleFilterSelect } from '../filters/FilterSelect';

interface MasterDataFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  status?: MasterDataStatus | 'all';
  onStatusChange?: (value: MasterDataStatus | 'all') => void;
  apg?: string;
  onApgChange?: (value: string) => void;
  includeUnscopedApg?: boolean;
  shownCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  showHiddenNewRecordNotice?: boolean;
  onDismissHiddenNotice?: () => void;
}

export const MasterDataFilterBar: React.FC<MasterDataFilterBarProps> = ({
  search,
  onSearchChange,
  status,
  onStatusChange,
  apg,
  onApgChange,
  includeUnscopedApg = false,
  shownCount,
  totalCount,
  hasActiveFilters,
  onClearFilters,
  showHiddenNewRecordNotice = false,
  onDismissHiddenNotice,
}) => {
  const statusOptions = useMemo(
    () => [
      { value: 'all', label: labels.masterData.filters.allStatuses },
      ...MASTER_DATA_STATUS_ORDER.map((s) => ({
        value: s,
        label: labels.masterData.statuses[s],
      })),
    ],
    []
  );

  const apgOptions = useMemo(() => {
    const opts: Array<{ value: string; label: string }> = [
      { value: 'all', label: labels.masterData.filters.allApgsOption },
      ...MASTER_DATA_APG_OPTIONS.map((a) => ({ value: a, label: a })),
    ];
    if (includeUnscopedApg) {
      opts.push({
        value: MASTER_DATA_UNSCOPED_APG_VALUE,
        label: labels.masterData.filters.unscopedApgOption,
      });
    }
    return opts;
  }, [includeUnscopedApg]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-bg-page px-3 py-2 rounded-card border border-border">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          {/* Search */}
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-text-secondary absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={labels.masterData.filters.searchPlaceholder}
              aria-label={labels.masterData.filters.searchPlaceholder}
              className="w-full h-8 pl-8 pr-7 text-xs bg-surface text-text-primary placeholder:text-text-disabled border border-border rounded-card focus:outline-none focus:border-primary-700"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={labels.masterData.filters.clear}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status */}
          {onStatusChange && status !== undefined && (
            <div className="w-36 shrink-0">
              <SingleFilterSelect
                label={labels.masterData.filters.statusLabel}
                labelClassName="sr-only"
                options={statusOptions}
                value={status}
                onChange={(v) => onStatusChange(v as MasterDataStatus | 'all')}
              />
            </div>
          )}

          {/* APG */}
          {onApgChange && apg !== undefined && (
            <div className="w-40 shrink-0">
              <SingleFilterSelect
                label={labels.masterData.filters.apgLabel}
                labelClassName="sr-only"
                options={apgOptions}
                value={apg}
                onChange={onApgChange}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium text-text-secondary">
            {labels.masterData.filters.resultCount(shownCount, totalCount)}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-card text-xs font-medium text-primary-700 hover:bg-primary-50 border border-border bg-surface transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>{labels.masterData.filters.clearFilters}</span>
            </button>
          )}
        </div>
      </div>

      {showHiddenNewRecordNotice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-card bg-warning-bg border border-warning/30 text-xs text-text-primary"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-warning shrink-0" />
            <span>{labels.masterData.filters.hiddenNewRecordNotice}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClearFilters}
              className="px-2.5 py-1 rounded-card bg-surface border border-border text-xs font-semibold text-primary-700 hover:bg-primary-50 transition-colors cursor-pointer"
            >
              {labels.masterData.filters.clearFilters}
            </button>
            {onDismissHiddenNotice && (
              <button
                type="button"
                onClick={onDismissHiddenNotice}
                aria-label={labels.masterData.actions.close}
                className="p-1 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

