import React, { useMemo } from 'react';
import { ForecastLinePoint } from '../../types';

const MONTHS = [
  'Jan 26',
  'Feb 26',
  'Mar 26',
  'Apr 26',
  'May 26',
  'Jun 26',
  'Jul 26',
  'Aug 26',
  'Sep 26',
  'Oct 26',
  'Nov 26',
  'Dec 26',
] as const;

type RowKind = 'value' | 'section' | 'percent';

interface TrendTableRow {
  key: string;
  label: string;
  kind: RowKind;
  values: Array<number | null>;
}

interface ForecastTrendTableProps {
  points?: ForecastLinePoint[];
  isLoading?: boolean;
}

function normalizeMonthKey(label: string): string {
  return label.replace(/\b20(\d{2})\b/g, '$1').trim();
}

function formatNumberCell(val: number | null): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '';
  return Math.round(val).toLocaleString('en-US');
}

function formatPercentCell(val: number | null): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1)}%`;
}

function computePctRow(
  current: Array<number | null>,
  previous: Array<number | null>
): Array<number | null> {
  return MONTHS.map((_, idx) => {
    const cur = current[idx];
    const prev = previous[idx];
    if (cur === null || prev === null || prev === 0) return null;
    return ((cur - prev) / Math.abs(prev)) * 100;
  });
}

/**
 * ForecastTrendTable – stacked table shown below the expanded Forecast trend chart.
 * Derives rows from existing forecastLine points; leaves cells blank when no source exists.
 */
export const ForecastTrendTable: React.FC<ForecastTrendTableProps> = ({
  points = [],
  isLoading = false,
}) => {
  const rows = useMemo<TrendTableRow[]>(() => {
    const byMonth = new Map<string, ForecastLinePoint>();
    for (const pt of points) {
      byMonth.set(normalizeMonthKey(pt.time), pt);
    }

    const selectedForecast = MONTHS.map((m) => {
      const pt = byMonth.get(m);
      return pt && typeof pt.forecast === 'number' ? pt.forecast : null;
    });

    const emptyRow = (): Array<number | null> => MONTHS.map(() => null);
    const actuals2024 = emptyRow();
    const actuals2025 = emptyRow();
    const actualsForecast2026 = selectedForecast;

    return [
      { key: 'selected-forecast', label: 'Selected Forecast', kind: 'value', values: selectedForecast },
      { key: 'total-assumptions', label: 'Total Assumptions', kind: 'value', values: emptyRow() },
      { key: 'total-header-forecast', label: 'Total Header Forecast', kind: 'value', values: emptyRow() },
      { key: 'special-pack-placeholder', label: 'Special Pack Placeholder', kind: 'value', values: emptyRow() },
      { key: 'mixed-brand-exploded', label: 'Mixed Brand Exploded Forecast', kind: 'value', values: emptyRow() },
      { key: 'section-actuals-forecast', label: 'Actuals + Forecast', kind: 'section', values: emptyRow() },
      { key: 'actuals-2024', label: '2024 Actuals', kind: 'value', values: actuals2024 },
      { key: 'actuals-2025', label: '2025 Actuals', kind: 'value', values: actuals2025 },
      { key: 'actuals-forecast-2026', label: '2026 Actuals + Forecast', kind: 'value', values: actualsForecast2026 },
      {
        key: 'pct-2025-vs-2024',
        label: 'Actuals + Forecast 2025 vs 2024 %',
        kind: 'percent',
        values: computePctRow(actuals2025, actuals2024),
      },
      {
        key: 'pct-2026-vs-2025',
        label: 'Actuals + Forecast 2026 vs 2025 %',
        kind: 'percent',
        values: computePctRow(actualsForecast2026, actuals2025),
      },
    ];
  }, [points]);

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-surface border border-border rounded-card animate-pulse text-xs text-text-secondary">
        Loading forecast data...
      </div>
    );
  }

  return (
    <table className="w-full text-left border-collapse text-xs">
      <thead>
        <tr className="bg-primary-700 text-white text-[10px] font-semibold border-b border-primary-900">
          <th className="sticky top-0 left-0 z-30 bg-primary-700 py-2 px-3 min-w-[230px] border-r border-primary-900 whitespace-nowrap shadow-[2px_0_4px_rgba(0,0,0,0.12)]">
            Metric
          </th>
          {MONTHS.map((m) => (
            <th
              key={m}
              className="sticky top-0 z-20 bg-primary-700 py-2 px-3 text-right min-w-[88px] border-r border-primary-900 whitespace-nowrap"
            >
              {m}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-border bg-surface">
        {rows.map((row) => {
          const isSection = row.kind === 'section';
          return (
            <tr
              key={row.key}
              className={
                isSection
                  ? 'bg-primary-50/70 font-semibold text-text-primary'
                  : 'hover:bg-primary-50 transition-colors'
              }
            >
              <td
                className={`sticky left-0 z-10 py-1.5 px-3 border-r border-border whitespace-nowrap shadow-[2px_0_4px_rgba(0,0,0,0.06)] ${
                  isSection
                    ? 'bg-primary-50 font-semibold text-text-primary'
                    : 'bg-surface font-medium text-text-primary'
                }`}
              >
                {row.label}
              </td>
              {row.values.map((val, idx) => {
                if (isSection) {
                  return (
                    <td
                      key={MONTHS[idx]}
                      className="py-1.5 px-3 border-r border-border bg-primary-50/70"
                    />
                  );
                }

                let cellTone = 'text-text-primary';
                if (row.kind === 'percent' && val !== null) {
                  if (val > 0) cellTone = 'bg-positive-bg text-positive font-semibold';
                  else if (val < 0) cellTone = 'bg-negative-bg text-negative font-semibold';
                }

                const text =
                  row.kind === 'percent'
                    ? formatPercentCell(val)
                    : formatNumberCell(val);

                return (
                  <td
                    key={MONTHS[idx]}
                    className={`py-1.5 px-3 text-right tabular-nums border-r border-border whitespace-nowrap ${cellTone}`}
                  >
                    {text}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
