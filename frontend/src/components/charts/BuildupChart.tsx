import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { BuildupResponse } from '../../types';
import { formatCompactNumber } from '../../utils/formatters';
import { labels } from '../../constants/labels';
import { ChartEmptyState } from './ChartEmptyState';
import { useViewStore } from '../../store/viewStore';
import { VerticalZoomSlider } from './VerticalZoomSlider';
import { getStraddlingTooltip } from '../../utils/weekSplit';
import { getSeriesColor, renderSeriesMarker } from './ForecastLineChart';

const BAR_COLORS: Record<string, string> = {
  selected: '#0F0E9A',
  totalAssumptions: '#4F4EC6',
  mixedBrand: '#A3A2E2',
  specialPack: '#D6D6F1',
};

const BAR_ORDER: Array<{ id: string; defaultLabel: string }> = [
  { id: 'selected', defaultLabel: 'Selected forecast' },
  { id: 'totalAssumptions', defaultLabel: 'Total assumptions' },
  { id: 'mixedBrand', defaultLabel: 'Mixed brand exploded' },
  { id: 'specialPack', defaultLabel: 'Special pack placeholder' },
];

const AXIS_COLOR = '#5A6078';
const GRID_COLOR = '#E8EAF1';
const VISIBILITY_STORAGE_KEY = 'buildup-chart-visibility:v1';

function loadVisibility(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(VISIBILITY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveVisibility(map: Record<string, boolean>): void {
  try {
    localStorage.setItem(VISIBILITY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

const CustomBuildupXAxisTick = (props: any) => {
  const { x, y, payload } = props;
  const fullText = String(payload?.value || '');
  const splitTooltip = getStraddlingTooltip(fullText);
  const maxChars = 12;
  const displayText = fullText.length > maxChars ? `${fullText.slice(0, maxChars)}…` : fullText;

  return (
    <g transform={`translate(${x},${y})`}>
      <title>{splitTooltip || fullText}</title>
      <text
        x={0}
        y={0}
        dy={12}
        dx={-4}
        textAnchor="end"
        transform="rotate(-35)"
        fill={splitTooltip ? '#B7791F' : AXIS_COLOR}
        fontSize={11}
        fontWeight={splitTooltip ? 600 : 500}
      >
        {displayText}
      </text>
    </g>
  );
};

interface BuildupChartProps {
  data?: BuildupResponse;
  isLoading?: boolean;
  isError?: boolean;
  statusCode?: number;
  onRetry?: () => void;
}

export const BuildupChart: React.FC<BuildupChartProps> = ({
  data,
  isLoading = false,
  isError = false,
  statusCode,
  onRetry,
}) => {
  const { charts } = labels;
  const { productLevel, scope, apg, measure, timeGrain } = useViewStore();
  const measureLabel = measure === 'value' ? 'Value (₹)' : measure === 'cases' ? 'Cases' : 'Units';

  const [zoomRange, setZoomRange] = useState<[number, number]>([0, 100]);
  const [visibilityMap, setVisibilityMap] = useState<Record<string, boolean>>(() => loadVisibility());
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  useEffect(() => {
    setZoomRange([0, 100]);
  }, [productLevel, scope, apg, measure, timeGrain]);

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-primary-50 animate-pulse rounded-card">
        <span className="text-xs text-text-secondary">{charts.loading}</span>
      </div>
    );
  }

  if (isError) {
    return <ChartEmptyState isError statusCode={statusCode} onRetry={onRetry} />;
  }

  if (!data || data.x.length === 0) {
    return (
      <ChartEmptyState>
        <span>{charts.noData}</span>
      </ChartEmptyState>
    );
  }

  const barMap = new Map(data.bars.map((b) => [b.id, b]));
  const orderedBars = BAR_ORDER.map(({ id, defaultLabel }) => ({
    id,
    label: barMap.get(id)?.label ?? defaultLabel,
    values: barMap.get(id)?.values ?? [],
    color: BAR_COLORS[id] ?? '#8A8FA8',
  }));
  const lineSeries = data.lines ?? [];

  const isVisible = (key: string, defaultVisible: boolean): boolean =>
    visibilityMap[key] ?? defaultVisible;

  const toggleKey = (key: string, defaultVisible: boolean) => {
    setVisibilityMap((prev) => {
      const next = { ...prev, [key]: !(prev[key] ?? defaultVisible) };
      saveVisibility(next);
      return next;
    });
  };

  const handleReset = () => {
    const next: Record<string, boolean> = {};
    for (const b of orderedBars) {
      next[`bar:${b.id}`] = true;
    }
    for (const s of lineSeries) {
      next[`line:${s.id}`] = s.defaultVisible;
    }
    setVisibilityMap(next);
    saveVisibility(next);
  };

  const visibleBars = orderedBars.filter((b) => isVisible(`bar:${b.id}`, true));
  const visibleLines = lineSeries.filter((s) => isVisible(`line:${s.id}`, s.defaultVisible));

  const chartData = data.x.map((time, idx) => {
    const row: Record<string, any> = { time };
    for (const b of orderedBars) {
      row[`bar_${b.id}`] = b.values[idx] ?? 0;
    }
    for (const s of lineSeries) {
      row[`line_${s.id}`] = s.values[idx] ?? null;
    }
    return row;
  });

  const periodMaxes = chartData.map((row) => {
    const barStackSum = visibleBars.reduce((sum, b) => sum + (Number(row[`bar_${b.id}`]) || 0), 0);
    const lineMax = visibleLines.reduce((m, s) => {
      const v = row[`line_${s.id}`];
      return typeof v === 'number' && v > m ? v : m;
    }, 0);
    return Math.max(barStackSum, lineMax);
  });

  const maxTotal = Math.max(...periodMaxes, 1);
  const isZoomed = zoomRange[0] > 0 || zoomRange[1] < 100;
  const yMin = Math.round((maxTotal * zoomRange[0]) / 100);
  const yMax = Math.max(yMin + 1, Math.round((maxTotal * zoomRange[1]) / 100));

  const minPlotWidth = data.x.length * 56;

  return (
    <div className="w-full h-full flex flex-col relative min-h-0">
      <div className="flex-1 flex flex-row relative min-h-0">
        {isZoomed && (
          <div className="absolute top-1 right-8 z-20 flex items-center gap-1.5 px-2 py-0.5 bg-primary-50 border border-primary-200 rounded text-[11px] text-primary-800 shadow-sm">
            <span>Y-axis zoomed</span>
            <button
              type="button"
              onClick={() => setZoomRange([0, 100])}
              className="text-primary-700 underline font-medium hover:text-primary-900 ml-1"
            >
              Reset zoom
            </button>
          </div>
        )}

        {/* Horizontal scrollable plot area */}
        <div className="flex-1 h-full min-h-0 overflow-x-auto overflow-y-hidden">
          <div
            style={{
              minWidth: '100%',
              width: minPlotWidth > 0 ? `${Math.max(minPlotWidth, 100)}px` : '100%',
              height: '100%',
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData}
                margin={{ top: 16, right: 15, left: 0, bottom: 25 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} vertical={false} />
                <XAxis
                  dataKey="time"
                  interval={0}
                  tick={<CustomBuildupXAxisTick />}
                  height={60}
                  tickLine={false}
                  axisLine={{ stroke: GRID_COLOR }}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: AXIS_COLOR }}
                  tickLine={false}
                  axisLine={{ stroke: GRID_COLOR }}
                  tickFormatter={(val) => formatCompactNumber(val, { isNeutral: true, measure })}
                  name={measureLabel}
                  domain={isZoomed ? [yMin, yMax] : [0, 'auto']}
                  allowDataOverflow={true}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      const straddlingTooltip = getStraddlingTooltip(String(label || ''));
                      const stackTotal = visibleBars.reduce(
                        (sum, b) => sum + (Number(item[`bar_${b.id}`]) || 0),
                        0
                      );

                      return (
                        <div className="bg-surface border border-border p-2.5 text-xs shadow-md rounded-card space-y-1.5 z-50">
                          <div className="font-semibold text-text-primary border-b border-border pb-1 flex items-center justify-between gap-2">
                            <span>{label}</span>
                            {straddlingTooltip && (
                              <span className="text-[10px] px-1 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                                Split week
                              </span>
                            )}
                          </div>
                          {straddlingTooltip && (
                            <div className="text-[11px] text-amber-800 bg-amber-50/50 p-1.5 rounded font-mono border border-amber-200/50">
                              {straddlingTooltip}
                            </div>
                          )}

                          {visibleBars.length > 0 && (
                            <div className="space-y-1">
                              {[...visibleBars].reverse().map((b) => {
                                const val = Number(item[`bar_${b.id}`]) || 0;
                                return (
                                  <div key={b.id} className="flex justify-between gap-4 items-center">
                                    <span className="flex items-center gap-1.5 text-text-primary">
                                      <span
                                        className="w-2.5 h-2.5 rounded-[2px] inline-block shrink-0"
                                        style={{ backgroundColor: b.color }}
                                      />
                                      <span>{b.label}:</span>
                                    </span>
                                    <span className="font-semibold tabular-nums">
                                      {formatCompactNumber(val, { isNeutral: true, measure })}
                                    </span>
                                  </div>
                                );
                              })}
                              <div className="pt-1 border-t border-border flex justify-between gap-4 font-bold text-text-primary">
                                <span>Total ahead forecast:</span>
                                <span className="tabular-nums">
                                  {formatCompactNumber(stackTotal, { isNeutral: true, measure })}
                                </span>
                              </div>
                            </div>
                          )}

                          {visibleLines.length > 0 && (
                            <div className="pt-1 border-t border-border/60 space-y-1">
                              {visibleLines.map((s) => {
                                const val = item[`line_${s.id}`];
                                const color = getSeriesColor(s.id);
                                return (
                                  <div key={s.id} className="flex justify-between gap-4 items-center">
                                    <span className="flex items-center gap-1.5 text-text-primary">
                                      <span
                                        className="w-2 h-2 rounded-full inline-block shrink-0"
                                        style={{ backgroundColor: color }}
                                      />
                                      <span>{s.label}:</span>
                                    </span>
                                    <span className="font-semibold tabular-nums">
                                      {val !== null && val !== undefined
                                        ? formatCompactNumber(val, { isNeutral: true, measure })
                                        : '–'}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />

                {visibleBars.map((b) => {
                  const key = `bar:${b.id}`;
                  const isHovered = hoveredKey === key;
                  const isDimmed = hoveredKey !== null && !isHovered;
                  return (
                    <Bar
                      key={b.id}
                      dataKey={`bar_${b.id}`}
                      name={b.label}
                      stackId="buildup-stack"
                      fill={b.color}
                      fillOpacity={isDimmed ? 0.25 : 1}
                      stroke="none"
                      maxBarSize={40}
                      isAnimationActive={false}
                      onMouseEnter={() => setHoveredKey(key)}
                      onMouseLeave={() => setHoveredKey(null)}
                    />
                  );
                })}

                {visibleLines.map((s) => {
                  const key = `line:${s.id}`;
                  const color = getSeriesColor(s.id);
                  const isHovered = hoveredKey === key;
                  const isDimmed = hoveredKey !== null && !isHovered;
                  const opacity = isDimmed ? 0.25 : 1;

                  return (
                    <Line
                      key={s.id}
                      name={s.label}
                      type="monotone"
                      dataKey={`line_${s.id}`}
                      stroke={color}
                      strokeWidth={isHovered ? 2.8 : 2}
                      strokeOpacity={opacity}
                      strokeDasharray={s.kind === 'forecast' ? '5 4' : undefined}
                      connectNulls={false}
                      isAnimationActive={false}
                      onMouseEnter={() => setHoveredKey(key)}
                      onMouseLeave={() => setHoveredKey(null)}
                      dot={(dotProps: any) => {
                        if (dotProps.cx == null || dotProps.cy == null || dotProps.value == null) {
                          return <g key={dotProps.key} />;
                        }
                        return renderSeriesMarker(
                          s.id,
                          dotProps.cx,
                          dotProps.cy,
                          color,
                          opacity,
                          isHovered ? 3.5 : 2.8,
                          dotProps.key
                        );
                      }}
                      activeDot={(dotProps: any) => {
                        if (dotProps.cx == null || dotProps.cy == null || dotProps.value == null) {
                          return <g key={dotProps.key} />;
                        }
                        return renderSeriesMarker(s.id, dotProps.cx, dotProps.cy, color, 1, 4.5, dotProps.key);
                      }}
                    />
                  );
                })}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Vertical Y-axis zoom slider */}
        <div className="w-5 shrink-0 h-full flex flex-col items-center justify-center py-2 select-none border-l border-border/40">
          <VerticalZoomSlider zoomRange={zoomRange} onChange={setZoomRange} />
        </div>
      </div>

      {/* Toggleable legend chips in two groups: Build-up and Lines */}
      <div className="shrink-0 pt-1.5 mt-1 border-t border-border/40 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-text-secondary">
            Build-up
          </span>
          {orderedBars.map((b) => {
            const key = `bar:${b.id}`;
            const visible = isVisible(key, true);
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleKey(key, true)}
                onMouseEnter={() => setHoveredKey(key)}
                onMouseLeave={() => setHoveredKey(null)}
                aria-pressed={visible}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border transition-colors cursor-pointer select-none ${
                  visible
                    ? 'bg-surface border-border text-text-primary hover:border-primary-400'
                    : 'bg-surface/60 border-border/50 text-text-secondary opacity-55'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-[2px] inline-block shrink-0"
                  style={{ backgroundColor: b.color }}
                />
                <span className={visible ? '' : 'line-through'}>{b.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-text-secondary">
            Lines
          </span>
          {lineSeries.map((s) => {
            const key = `line:${s.id}`;
            const visible = isVisible(key, s.defaultVisible);
            const color = getSeriesColor(s.id);
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleKey(key, s.defaultVisible)}
                onMouseEnter={() => setHoveredKey(key)}
                onMouseLeave={() => setHoveredKey(null)}
                aria-pressed={visible}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border transition-colors cursor-pointer select-none ${
                  visible
                    ? 'bg-surface border-border text-text-primary hover:border-primary-400'
                    : 'bg-surface/60 border-border/50 text-text-secondary opacity-55'
                }`}
              >
                <span className="inline-flex items-center shrink-0">
                  <span
                    className="w-3 h-0 inline-block border-t-2"
                    style={{
                      borderColor: color,
                      borderStyle: s.kind === 'forecast' ? 'dashed' : 'solid',
                    }}
                  />
                </span>
                <span className={visible ? '' : 'line-through'}>{s.label}</span>
              </button>
            );
          })}
        </div>

        <div className="ml-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="px-1.5 py-0.5 rounded text-[11px] font-medium text-primary-700 hover:bg-primary-50 transition-colors cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};
