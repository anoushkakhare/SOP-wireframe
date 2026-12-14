import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { DemandDriver, HierarchyNode } from '../../types';
import { APG_OPTIONS } from '../../constants/hierarchy';
import { getGrainPeriods, isPeriodActualized } from '../../utils/dateRange';
import { HierarchyTreePicker } from '../filters/HierarchyTreePicker';
import { FilterSelect, SingleFilterSelect } from '../filters/FilterSelect';
import {
  ActivityFilterState,
  DEFAULT_ACTIVITY_FILTERS,
  countActiveActivityFilters,
} from './activityHelpers';

interface ActivityFilterBarProps {
  filters: ActivityFilterState;
  onChange: (next: ActivityFilterState) => void;
  hierarchyNodes: HierarchyNode[];
  drivers: DemandDriver[];
  placeholder?: string;
}

export const ActivityFilterBar: React.FC<ActivityFilterBarProps> = ({
  filters,
  onChange,
  hierarchyNodes,
  drivers,
  placeholder = 'Search…',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  const activeCount = countActiveActivityFilters(filters);

  const monthOptions = useMemo(
    () => [
      { value: '', label: 'Any' },
      ...getGrainPeriods('month').map((m) => {
        const act = isPeriodActualized(m, 'month');
        return {
          value: m,
          label: m,
          disabled: act.actualized,
          title: act.tooltip,
        };
      }),
    ],
    []
  );

  const driverOptions = useMemo(
    () => [
      { value: 'all', label: 'All drivers' },
      ...drivers.map((d) => ({ value: d.id, label: d.label })),
    ],
    [drivers]
  );

  const statusOptions = [
    { value: 'all', label: 'All statuses' },
    { value: 'enabled', label: 'Enabled' },
    { value: 'disabled', label: 'Disabled' },
  ];

  const nodeById = useMemo(
    () => new Map(hierarchyNodes.map((n) => [n.id, n])),
    [hierarchyNodes]
  );

  const driverMap = useMemo(() => new Map(drivers.map((d) => [d.id, d.label])), [drivers]);

  const clearAll = () => {
    onChange({ ...DEFAULT_ACTIVITY_FILTERS, search: filters.search });
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-text-secondary absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder={placeholder}
            className="w-full h-8 pl-8 pr-2.5 text-xs bg-surface border border-border rounded-card focus:outline-none focus:border-primary-700"
          />
        </div>

        <div ref={popoverRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-expanded={isOpen}
            aria-haspopup="dialog"
            className={`h-8 inline-flex items-center gap-1.5 px-2.5 text-xs font-medium rounded-card border transition-colors cursor-pointer ${
              isOpen || activeCount > 0
                ? 'bg-primary-50 border-primary-700 text-primary-700'
                : 'bg-surface border-border text-text-primary hover:border-border-strong'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-primary-700 text-white text-[10px] font-bold leading-none">
                {activeCount}
              </span>
            )}
          </button>

          {isOpen && (
            <div
              role="dialog"
              aria-label="Filter activities and adjustments"
              className="absolute right-0 top-full mt-1.5 w-80 max-w-[calc(100vw-2rem)] bg-surface border border-border rounded-card shadow-xl p-3.5 z-40 space-y-3"
            >
              <div className="flex items-center justify-between pb-2 border-b border-border">
                <span className="text-xs font-bold text-text-primary">Filters</span>
                <div className="flex items-center gap-2">
                  {activeCount > 0 && (
                    <button
                      type="button"
                      onClick={clearAll}
                      className="text-[11px] font-medium text-primary-700 hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close filters"
                    className="p-0.5 rounded text-text-secondary hover:text-text-primary hover:bg-bg-subtle cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Product tree */}
              <div>
                <label className="block text-[11px] font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  Product
                </label>
                <HierarchyTreePicker
                  nodes={hierarchyNodes}
                  value={filters.nodeIds}
                  onChange={(nodeIds) => onChange({ ...filters, nodeIds })}
                  placeholder="Search products…"
                />
              </div>

              {/* Customer (APG) */}
              <FilterSelect
                label="Customer"
                options={APG_OPTIONS as unknown as string[]}
                selected={filters.apgs}
                onChange={(apgs) => onChange({ ...filters, apgs })}
                allLabel="All APGs"
              />

              {/* Period from / to */}
              <div className="grid grid-cols-2 gap-2">
                <SingleFilterSelect
                  label="Period from"
                  options={monthOptions}
                  value={filters.periodFrom}
                  onChange={(periodFrom) => onChange({ ...filters, periodFrom })}
                />
                <SingleFilterSelect
                  label="Period to"
                  options={monthOptions}
                  value={filters.periodTo}
                  onChange={(periodTo) => onChange({ ...filters, periodTo })}
                />
              </div>

              {/* Demand driver & Status */}
              <div className="grid grid-cols-2 gap-2">
                <SingleFilterSelect
                  label="Demand driver"
                  options={driverOptions}
                  value={filters.driverId}
                  onChange={(driverId) => onChange({ ...filters, driverId })}
                />
                <SingleFilterSelect
                  label="Status"
                  options={statusOptions}
                  value={filters.status}
                  onChange={(status) => onChange({ ...filters, status })}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Active filter chips */}
      {activeCount > 0 && (
        <div className="flex items-center flex-wrap gap-1.5 pt-0.5">
          {filters.nodeIds.length > 0 && (
            <FilterChip
              label={
                filters.nodeIds.length === 1
                  ? `Product: ${nodeById.get(filters.nodeIds[0])?.name || filters.nodeIds[0]}`
                  : `Products: ${filters.nodeIds.length}`
              }
              onRemove={() => onChange({ ...filters, nodeIds: [] })}
            />
          )}
          {filters.apgs.length > 0 && (
            <FilterChip
              label={
                filters.apgs.length === 1
                  ? `Customer: ${filters.apgs[0]}`
                  : `Customers: ${filters.apgs.length}`
              }
              onRemove={() => onChange({ ...filters, apgs: [] })}
            />
          )}
          {(filters.periodFrom || filters.periodTo) && (
            <FilterChip
              label={`Period: ${filters.periodFrom || 'Any'}–${filters.periodTo || 'Any'}`}
              onRemove={() => onChange({ ...filters, periodFrom: '', periodTo: '' })}
            />
          )}
          {filters.driverId !== 'all' && (
            <FilterChip
              label={`Driver: ${driverMap.get(filters.driverId as any) || filters.driverId}`}
              onRemove={() => onChange({ ...filters, driverId: 'all' })}
            />
          )}
          {filters.status !== 'all' && (
            <FilterChip
              label={`Status: ${filters.status === 'enabled' ? 'Enabled' : 'Disabled'}`}
              onRemove={() => onChange({ ...filters, status: 'all' })}
            />
          )}
          <button
            type="button"
            onClick={clearAll}
            className="text-[11px] font-medium text-primary-700 hover:underline px-1 cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
};

const FilterChip: React.FC<{ label: string; onRemove: () => void }> = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-primary-50 text-primary-800 border border-primary-200">
    <span className="truncate max-w-40">{label}</span>
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove ${label}`}
      className="hover:text-primary-950 cursor-pointer"
    >
      <X className="w-2.5 h-2.5" />
    </button>
  </span>
);
