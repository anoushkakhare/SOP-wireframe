import React from 'react';
import { Search } from 'lucide-react';
import { DemandDriver } from '../../types';

export type DateFilter = 'all' | 'today' | '7d' | '30d';

export interface SectionFilters {
  search: string;
  kind: 'all' | 'activity' | 'adjustment';
  driverId: string;
  status: string;
  date: DateFilter;
}

export const DEFAULT_SECTION_FILTERS: SectionFilters = {
  search: '',
  kind: 'all',
  driverId: 'all',
  status: 'all',
  date: 'all',
};

export function matchesDateFilter(isoDate: string, dateFilter: DateFilter): boolean {
  if (dateFilter === 'all') return true;
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return true;
  const diffDays = (Date.now() - ts) / (1000 * 60 * 60 * 24);
  if (dateFilter === 'today') return diffDays <= 1;
  if (dateFilter === '7d') return diffDays <= 7;
  if (dateFilter === '30d') return diffDays <= 30;
  return true;
}

interface SectionFilterBarProps {
  filters: SectionFilters;
  onChange: (next: SectionFilters) => void;
  drivers?: DemandDriver[];
  statusOptions: Array<{ value: string; label: string }>;
  showKindFilter?: boolean;
  placeholder?: string;
}

export const SectionFilterBar: React.FC<SectionFilterBarProps> = ({
  filters,
  onChange,
  drivers = [],
  statusOptions,
  showKindFilter = false,
  placeholder = 'Search…',
}) => {
  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-text-secondary absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder={placeholder}
          className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-surface border border-border rounded-card focus:outline-none focus:border-primary-700"
        />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {showKindFilter && (
          <select
            aria-label="Filter by kind"
            value={filters.kind}
            onChange={(e) => onChange({ ...filters, kind: e.target.value as SectionFilters['kind'] })}
            className="text-[11px] px-2 py-1 bg-surface border border-border rounded-card text-text-primary focus:outline-none focus:border-primary-700"
          >
            <option value="all">All kinds</option>
            <option value="activity">Activities</option>
            <option value="adjustment">Adjustments</option>
          </select>
        )}
        <select
          aria-label="Filter by demand driver"
          value={filters.driverId}
          onChange={(e) => onChange({ ...filters, driverId: e.target.value })}
          className="text-[11px] px-2 py-1 bg-surface border border-border rounded-card text-text-primary focus:outline-none focus:border-primary-700"
        >
          <option value="all">All drivers</option>
          {drivers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => onChange({ ...filters, status: e.target.value })}
          className="text-[11px] px-2 py-1 bg-surface border border-border rounded-card text-text-primary focus:outline-none focus:border-primary-700"
        >
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by date"
          value={filters.date}
          onChange={(e) => onChange({ ...filters, date: e.target.value as DateFilter })}
          className="text-[11px] px-2 py-1 bg-surface border border-border rounded-card text-text-primary focus:outline-none focus:border-primary-700"
        >
          <option value="all">Any date</option>
          <option value="today">Today</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>
      </div>
    </div>
  );
};
