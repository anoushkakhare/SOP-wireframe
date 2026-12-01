import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { TransactionReviewItem } from '../../types';
import { formatCompactNumber } from '../../utils/formatters';

// Consistent design system palette
export const TRANSACTION_PALETTE = [
  '#0F0E9A', // primary-700 (Deep Navy / Royal)
  '#3F6FD8', // primary-500 (Soft Cobalt)
  '#1B8A7A', // Teal
  '#B7791F', // Warm Amber
  '#8B5CB8', // Purple
  '#EC4899', // Pink
  '#6366F1', // Indigo
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#06B6D4', // Cyan
  '#84CC16', // Lime
  '#64748B', // Slate / "Other"
];

const GRID_COLOR = '#E8EAF1';
const AXIS_COLOR = '#5A6078';

interface TransactionChartCommonProps {
  items: TransactionReviewItem[];
  periods: string[];
  groups: string[];
  measure?: string;
  isLoading?: boolean;
}

// ─── 1. Stacked Bar Chart ───────────────────────────────────────────────────
export const TransactionBarChart: React.FC<TransactionChartCommonProps> = ({
  items,
  periods,
  groups,
  measure = 'value',
  isLoading = false,
}) => {
  // Transform flat items into { period, [group]: value, rowCounts: { [group]: rows } }
  const chartData = useMemo(() => {
    const periodMap = new Map<string, any>();
    for (const p of periods) {
      periodMap.set(p, { period: p, _rowCounts: {}, _anomalies: {} });
    }

    for (const it of items) {
      const entry = periodMap.get(it.period);
      if (entry) {
        entry[it.group] = it.value;
        entry._rowCounts[it.group] = it.rowCount;
        if (it.isAnomaly) {
          entry._anomalies[it.group] = it.isAnomaly;
        }
      }
    }

    return Array.from(periodMap.values());
  }, [items, periods]);

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-50/50 animate-pulse rounded-lg">
        <span className="text-xs text-text-secondary">Loading transactions...</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs text-text-disabled">
        No transaction data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={chartData} margin={{ top: 10, right: 15, left: -5, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} vertical={false} />
        <XAxis
          dataKey="period"
          stroke={AXIS_COLOR}
          tick={{ fontSize: 11, fill: AXIS_COLOR }}
          tickLine={false}
          interval={0}
          angle={-30}
          textAnchor="end"
          height={35}
        />
        <YAxis
          stroke={AXIS_COLOR}
          tick={{ fontSize: 11, fill: AXIS_COLOR }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => formatCompactNumber(v, { isNeutral: true, measure })}
        />
        <Tooltip
          content={({ active, payload, label }) => {
            if (!active || !payload || payload.length === 0) return null;
            const dataPoint = payload[0]?.payload;
            const total = payload.reduce((sum, p) => sum + (Number(p.value) || 0), 0);
            return (
              <div className="bg-surface border border-border rounded-lg shadow-dropdown p-2.5 text-xs select-none max-w-xs">
                <div className="font-semibold text-text-primary border-b border-border-subtle pb-1 mb-1.5 flex items-center justify-between">
                  <span>{label}</span>
                  <span className="font-mono tabular-nums text-primary-700">
                    Total: {formatCompactNumber(total, { isNeutral: true, measure })}
                  </span>
                </div>
                <div className="space-y-1 max-h-48 overflow-auto">
                  {payload.map((p: any) => {
                    const groupName = p.name;
                    const val = Number(p.value) || 0;
                    const rows = dataPoint?._rowCounts?.[groupName] ?? 0;
                    const anomaly = dataPoint?._anomalies?.[groupName];
                    return (
                      <div
                        key={groupName}
                        className="flex items-center justify-between gap-3 text-[11px]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: p.color }}
                          />
                          <span className="truncate text-text-secondary">{groupName}</span>
                          {anomaly === 'gap' && (
                            <span className="px-1 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800">
                              GAP
                            </span>
                          )}
                          {anomaly === 'spike' && (
                            <span className="px-1 py-0.2 rounded text-[9px] font-bold bg-blue-100 text-blue-800">
                              SPIKE
                            </span>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono tabular-nums font-medium text-text-primary mr-1.5">
                            {formatCompactNumber(val, { isNeutral: true, measure })}
                          </span>
                          <span className="font-mono text-[10px] text-text-disabled">
                            ({rows.toLocaleString()} r)
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          }}
        />
        <Legend
          verticalAlign="top"
          align="right"
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 11, paddingBottom: 6 }}
        />
        {groups.map((g, idx) => (
          <Bar
            key={g}
            dataKey={g}
            stackId="transactions"
            fill={TRANSACTION_PALETTE[idx % TRANSACTION_PALETTE.length]}
            maxBarSize={45}
            radius={idx === groups.length - 1 ? [3, 3, 0, 0] : [0, 0, 0, 0]}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
};

// ─── 2. Line Chart ──────────────────────────────────────────────────────────
export const TransactionLineChart: React.FC<TransactionChartCommonProps> = ({
  items,
  periods,
  groups,
  measure = 'value',
  isLoading = false,
}) => {
  const chartData = useMemo(() => {
    const periodMap = new Map<string, any>();
    for (const p of periods) {
      periodMap.set(p, { period: p, _rowCounts: {}, _anomalies: {} });
    }

    for (const it of items) {
      const entry = periodMap.get(it.period);
      if (entry) {
        entry[it.group] = it.value;
        entry._rowCounts[it.group] = it.rowCount;
        if (it.isAnomaly) {
          entry._anomalies[it.group] = it.isAnomaly;
        }
      }
    }

    return Array.from(periodMap.values());
  }, [items, periods]);

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-50/50 animate-pulse rounded-lg">
        <span className="text-xs text-text-secondary">Loading trend lines...</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs text-text-disabled">
        No transaction trend data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={chartData} margin={{ top: 10, right: 15, left: -5, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} vertical={false} />
        <XAxis
          dataKey="period"
          stroke={AXIS_COLOR}
          tick={{ fontSize: 11, fill: AXIS_COLOR }}
          tickLine={false}
          interval={0}
          angle={-30}
          textAnchor="end"
          height={35}
        />
        <YAxis
          stroke={AXIS_COLOR}
          tick={{ fontSize: 11, fill: AXIS_COLOR }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => formatCompactNumber(v, { isNeutral: true, measure })}
        />
        <Tooltip
          content={({ active, payload, label }) => {
            if (!active || !payload || payload.length === 0) return null;
            const dataPoint = payload[0]?.payload;
            return (
              <div className="bg-surface border border-border rounded-lg shadow-dropdown p-2.5 text-xs select-none max-w-xs">
                <div className="font-semibold text-text-primary border-b border-border-subtle pb-1 mb-1.5">
                  {label}
                </div>
                <div className="space-y-1 max-h-48 overflow-auto">
                  {payload.map((p: any) => {
                    const groupName = p.name;
                    const val = Number(p.value) || 0;
                    const rows = dataPoint?._rowCounts?.[groupName] ?? 0;
                    const anomaly = dataPoint?._anomalies?.[groupName];
                    return (
                      <div
                        key={groupName}
                        className="flex items-center justify-between gap-3 text-[11px]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: p.color }}
                          />
                          <span className="truncate text-text-secondary">{groupName}</span>
                          {anomaly === 'gap' && (
                            <span className="px-1 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800">
                              GAP (0)
                            </span>
                          )}
                          {anomaly === 'spike' && (
                            <span className="px-1 py-0.2 rounded text-[9px] font-bold bg-blue-100 text-blue-800">
                              SPIKE
                            </span>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono tabular-nums font-medium text-text-primary mr-1.5">
                            {formatCompactNumber(val, { isNeutral: true, measure })}
                          </span>
                          <span className="font-mono text-[10px] text-text-disabled">
                            ({rows.toLocaleString()} r)
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          }}
        />
        <Legend
          verticalAlign="top"
          align="right"
          iconType="plainline"
          iconSize={12}
          wrapperStyle={{ fontSize: 11, paddingBottom: 6 }}
        />
        {groups.map((g, idx) => (
          <Line
            key={g}
            type="monotone"
            dataKey={g}
            stroke={TRANSACTION_PALETTE[idx % TRANSACTION_PALETTE.length]}
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
};

