import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import { ForecastLinePoint, ForecastLinesResponse } from '../../types';
import { formatCompactNumber } from '../../utils/formatters';
import { labels } from '../../constants/labels';
import { ChartEmptyState } from './ChartEmptyState';
import { useViewStore } from '../../store/viewStore';
import { VerticalZoomSlider } from './VerticalZoomSlider';
import { getStraddlingTooltip } from '../../utils/weekSplit';

// ── Design-system colour constants (kept here for Recharts which needs hex values)
const COLORS = {
  forecast: '#0F0E9A',  // --color-primary-700 / --color-chart-forecast
  bandFill: '#E2E2F6',  // --color-primary-100  (60% opacity applied via fillOpacity)
  bandEdge: '#A3A2E2',  // --color-primary-300
  grid: '#E8EAF1',  // --color-chart-grid
  axis: '#5A6078',  // --color-text-secondary
  positive: '#1B7F55',  // --color-positive
  negative: '#C0392B',  // --color-negative
};

const SERIES_COLORS: Record<string, string> = {
  af: '#0F0E9A',
  actualsPY1: '#D35400',
  selected: '#0E8F7E',
  priorCycle: '#C2185B',
  baseline: '#475569',
  totalAhead: '#0284C7',
  cd: '#8A5A00',
  actualsPY2: '#7C3AED',
};

export const getSeriesColor = (id: string): string => SERIES_COLORS[id] ?? '#475569';

const VISIBILITY_STORAGE_KEY = 'forecast-line-visibility:v2';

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

export function renderSeriesMarker(
  id: string,
  cx: number,
  cy: number,
  color: string,
  opacity: number,
  r = 3,
  key?: string | number
) {
  switch (id) {
    case 'af':
      return (
        <rect
          key={key}
          x={cx - r}
          y={cy - r}
          width={r * 2}
          height={r * 2}
          fill={color}
          fillOpacity={opacity}
          stroke="#fff"
          strokeWidth={0.8}
        />
      );
    case 'totalAhead':
      return (
        <polygon
          key={key}
          points={`${cx},${cy - r - 0.5} ${cx + r + 0.5},${cy} ${cx},${cy + r + 0.5} ${cx - r - 0.5},${cy}`}
          fill={color}
          fillOpacity={opacity}
          stroke="#fff"
          strokeWidth={0.8}
        />
      );
    case 'cd':
      return (
        <polygon
          key={key}
          points={`${cx},${cy - r - 0.5} ${cx + r + 0.5},${cy + r} ${cx - r - 0.5},${cy + r}`}
          fill={color}
          fillOpacity={opacity}
          stroke="#fff"
          strokeWidth={0.8}
        />
      );
    case 'actualsPY1':
      return (
        <circle
          key={key}
          cx={cx}
          cy={cy}
          r={r}
          fill="#fff"
          fillOpacity={opacity}
          stroke={color}
          strokeOpacity={opacity}
          strokeWidth={1.5}
        />
      );
    case 'actualsPY2':
      return (
        <polygon
          key={key}
          points={`${cx - r - 0.5},${cy - r} ${cx + r + 0.5},${cy - r} ${cx},${cy + r + 0.5}`}
          fill={color}
          fillOpacity={opacity}
          stroke="#fff"
          strokeWidth={0.8}
        />
      );
    case 'priorCycle':
      return (
        <polygon
          key={key}
          points={`${cx - r},${cy - r * 0.6} ${cx + r},${cy - r * 0.6} ${cx + r},${cy + r * 0.6} ${cx - r},${cy + r * 0.6}`}
          transform={`rotate(45 ${cx} ${cy})`}
          fill="#fff"
          fillOpacity={opacity}
          stroke={color}
          strokeOpacity={opacity}
          strokeWidth={1.5}
        />
      );
    case 'baseline':
      return (
        <g key={key} opacity={opacity}>
          <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke={color} strokeWidth={1.8} />
          <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke={color} strokeWidth={1.8} />
        </g>
      );
    case 'selected':
    default:
      return (
        <circle
          key={key}
          cx={cx}
          cy={cy}
          r={r}
          fill={color}
          fillOpacity={opacity}
          stroke="#fff"
          strokeWidth={1}
        />
      );
  }
}

interface ForecastLineChartProps {
  data?: ForecastLinePoint[];
  forecastLines?: ForecastLinesResponse;
  isLoading?: boolean;
  isError?: boolean;
  statusCode?: number;
  onRetry?: () => void;
}

const CustomLineXAxisTick = (props: any) => {
  const { x, y, payload } = props;
  const val = String(payload?.value || '');
  const splitTooltip = getStraddlingTooltip(val);

  return (
    <g transform={`translate(${x},${y})`}>
      {splitTooltip && <title>{splitTooltip}</title>}
      <text
        x={0}
        y={0}
        dy={12}
        textAnchor="middle"
        fill={splitTooltip ? '#B7791F' : COLORS.axis}
        fontSize={11}
        fontWeight={splitTooltip ? 600 : 400}
      >
        {val}
      </text>
    </g>
  );
};

export const ForecastLineChart: React.FC<ForecastLineChartProps> = ({
  data = [],
  forecastLines,
  isLoading = false,
  isError = false,
  statusCode,
  onRetry,
}) => {
  const { charts } = labels;
  const { productLevel, scope, apg, measure, timeGrain, compare } = useViewStore();
  const measureLabel = measure === 'value' ? 'Value (₹)' : measure === 'cases' ? 'Cases' : 'Units';

  const [zoomRange, setZoomRange] = useState<[number, number]>([0, 100]);
  const [visibilityMap, setVisibilityMap] = useState<Record<string, boolean>>(() => loadVisibility());
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Reset zoom on level/filter/measure change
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

  const isComparing = compare.on && Boolean(compare.b);
  const apiSeries = forecastLines?.series ?? [];
  const hasApiSeries = !isComparing && apiSeries.length > 0 && (forecastLines?.x.length ?? 0) > 0;

  if (!hasApiSeries && (!data || data.length === 0)) {
    return <ChartEmptyState />;
  }

  const isSeriesVisible = (id: string, defaultVisible = true): boolean =>
    visibilityMap[id] ?? defaultVisible;

  const toggleSeries = (id: string, defaultVisible = true) => {
    setVisibilityMap((prev) => {
      const next = { ...prev, [id]: !(prev[id] ?? defaultVisible) };
      saveVisibility(next);
      return next;
    });
  };

  const handleResetVisibility = () => {
    const next: Record<string, boolean> = { band: true };
    for (const s of apiSeries) {
      next[s.id] = s.defaultVisible;
    }
    setVisibilityMap(next);
    saveVisibility(next);
  };

  const handleShowAll = () => {
    const next: Record<string, boolean> = { band: true };
    for (const s of apiSeries) {
      next[s.id] = true;
    }
    setVisibilityMap(next);
    saveVisibility(next);
  };

  const handleHideAll = () => {
    const next: Record<string, boolean> = { band: false };
    for (const s of apiSeries) {
      next[s.id] = false;
    }
    setVisibilityMap(next);
    saveVisibility(next);
  };

  const nameA = data[0]?.aName || 'Current cycle';
  const nameB = data[0]?.bName || compare.b;
  const bandVisible = isSeriesVisible('band', true);
  const hasBandData = data.length > 0;

  const currentPeriodIndex = forecastLines?.currentPeriodIndex ?? -1;
  const lastActualIndex = currentPeriodIndex > 0 ? currentPeriodIndex - 1 : currentPeriodIndex === 0 ? -1 : (forecastLines?.x.length ?? 0) - 1;

  const bandByTime = new Map(data.map((d) => [d.time, d]));

  const chartData: Record<string, any>[] = hasApiSeries
    ? forecastLines!.x.map((time, idx) => {
      const pt = bandByTime.get(time);
      const row: Record<string, any> = { time };
      const isForecastPeriod = currentPeriodIndex >= 0 ? idx >= currentPeriodIndex : true;
      if (pt) {
        row.band = isForecastPeriod ? [pt.worstCase, pt.bestCase] : null;
        row.worstCase = pt.worstCase;
        row.bestCase = pt.bestCase;
      }
      for (const s of apiSeries) {
        const v = s.values[idx] ?? null;
        row[s.id] = v;
        if (s.id === 'af') {
          row.af_actual = idx <= lastActualIndex ? v : null;
          row.af_forecast = idx >= Math.max(0, lastActualIndex) && currentPeriodIndex >= 0 ? v : null;
        }
      }
      return row;
    })
    : data.map((d) => ({
      time: d.time,
      forecast: d.forecast,
      band: [d.worstCase, d.bestCase],
      worstCase: d.worstCase,
      bestCase: d.bestCase,
      seriesA: d.seriesA !== undefined ? d.seriesA : d.forecast,
      seriesB: d.seriesB,
      delta: d.delta,
    }));

  const allVals = hasApiSeries
    ? [
      ...(bandVisible
        ? data.flatMap((d) => [d.worstCase, d.bestCase].filter((v): v is number => typeof v === 'number'))
        : []),
      ...apiSeries
        .filter((s) => isSeriesVisible(s.id, s.defaultVisible))
        .flatMap((s) => s.values.filter((v): v is number => typeof v === 'number')),
    ]
    : data.flatMap((d) =>
      [d.forecast, d.worstCase, d.bestCase, d.seriesA, d.seriesB].filter(
        (v): v is number => typeof v === 'number'
      )
    );
  const minVal = allVals.length ? Math.min(...allVals) : 0;
  const maxVal = allVals.length ? Math.max(...allVals) : 100;
  const naturalMin = Math.max(0, Math.floor(minVal * 0.9));
  const naturalMax = Math.ceil(maxVal * 1.05);

  const isZoomed = zoomRange[0] > 0 || zoomRange[1] < 100;
  const yMin = Math.round(naturalMin + (naturalMax - naturalMin) * (zoomRange[0] / 100));
  const yMax = Math.max(yMin + 1, Math.round(naturalMin + (naturalMax - naturalMin) * (zoomRange[1] / 100)));

  return (
    <div className="w-full h-full flex flex-col relative min-h-0">
      <div className="flex-1 flex flex-row relative min-h-0">
        {/* Zoomed chip */}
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

        {/* Main chart area */}
        <div className="flex-1 h-full min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 12, right: 18, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
              <XAxis
                dataKey="time"
                tick={<CustomLineXAxisTick />}
                tickLine={false}
                axisLine={{ stroke: COLORS.grid }}
              />
              <YAxis
                tick={{ fontSize: 12, fill: COLORS.axis }}
                tickLine={false}
                axisLine={{ stroke: COLORS.grid }}
                tickFormatter={(val) => formatCompactNumber(val, { isNeutral: true, measure })}
                domain={isZoomed ? [yMin, yMax] : ['auto', 'auto']}
                allowDataOverflow={true}
                name={labels.charts.axisForecast(measureLabel)}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload;
                    const straddlingTooltip = getStraddlingTooltip(label);

                    if (isComparing) {
                      const valA = item.seriesA ?? item.forecast;
                      const valB = item.seriesB;
                      const delta = item.delta;
                      const pct = valA && delta !== null ? ((delta / Math.abs(valA)) * 100).toFixed(1) : null;
                      const isDeltaPos = delta !== null && delta >= 0;

                      return (
                        <div className="bg-surface border border-border p-2.5 text-xs shadow-md rounded-card space-y-1.5 z-50">
                          <div className="font-semibold text-text-primary border-b border-border pb-1 flex items-center justify-between gap-2">
                            <span>{label}</span>
                            <span className="text-[10px] px-1 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                              Compare
                            </span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="font-medium text-primary-700 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-primary-700 inline-block" />
                              {nameA}:
                            </span>
                            <span className="font-bold tabular-nums">
                              {formatCompactNumber(valA, { isNeutral: true, measure })}
                            </span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="font-medium text-[#D97706] flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-[#D97706] inline-block" />
                              {nameB}:
                            </span>
                            <span className="font-bold tabular-nums">
                              {valB !== null && valB !== undefined ? formatCompactNumber(valB, { isNeutral: true, measure }) : '–'}
                            </span>
                          </div>
                          {delta !== null && delta !== undefined && (
                            <div className={`pt-1 border-t border-border flex justify-between gap-4 font-bold ${isDeltaPos ? 'text-positive' : 'text-negative'
                              }`}>
                              <span>Delta (B - A):</span>
                              <span className="tabular-nums">
                                {isDeltaPos ? '+' : ''}{formatCompactNumber(delta, { measure })} {pct ? `(${isDeltaPos ? '+' : ''}${pct}%)` : ''}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    }

                    if (hasApiSeries) {
                      const visibleSeries = apiSeries.filter((s) => isSeriesVisible(s.id, s.defaultVisible));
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
                          {visibleSeries.map((s) => {
                            const val = item[s.id];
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
                          {bandVisible && item.bestCase !== undefined && item.worstCase !== undefined && (
                            <div className="pt-1 border-t border-border/60 space-y-1">
                              <div className="flex justify-between gap-4">
                                <span style={{ color: COLORS.positive }}>{charts.tooltip.bestCase}:</span>
                                <span className="font-semibold tabular-nums">
                                  {formatCompactNumber(item.bestCase, { isNeutral: true, measure })}
                                </span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span style={{ color: COLORS.negative }}>{charts.tooltip.worstCase}:</span>
                                <span className="font-semibold tabular-nums">
                                  {formatCompactNumber(item.worstCase, { isNeutral: true, measure })}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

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
                        <div className="flex justify-between gap-4">
                          <span style={{ color: COLORS.positive }}>{charts.tooltip.bestCase}:</span>
                          <span className="font-semibold tabular-nums">{formatCompactNumber(item.bestCase, { isNeutral: true, measure })}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="font-semibold text-text-primary">{charts.tooltip.forecast}:</span>
                          <span className="font-bold tabular-nums">{formatCompactNumber(item.forecast, { isNeutral: true, measure })}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span style={{ color: COLORS.negative }}>{charts.tooltip.worstCase}:</span>
                          <span className="font-semibold tabular-nums">{formatCompactNumber(item.worstCase, { isNeutral: true, measure })}</span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              {isComparing && (
                <Legend
                  verticalAlign="top"
                  align="right"
                  wrapperStyle={{ fontSize: '11px', paddingBottom: '8px' }}
                  formatter={(value) => <span className="text-text-secondary text-xs">{value}</span>}
                />
              )}

              {/* In compare mode: A solid indigo, B dashed amber (#D97706) */}
              {isComparing ? (
                <>
                  <Line
                    name={nameA}
                    type="monotone"
                    dataKey="seriesA"
                    stroke={COLORS.forecast}
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: COLORS.forecast, strokeWidth: 1 }}
                    activeDot={{ r: 5, fill: COLORS.forecast }}
                  />
                  <Line
                    name={nameB}
                    type="monotone"
                    dataKey="seriesB"
                    stroke="#D97706"
                    strokeWidth={2.5}
                    strokeDasharray="5 5"
                    connectNulls={false}
                    dot={{ r: 3, fill: '#D97706', strokeWidth: 1 }}
                    activeDot={{ r: 5, fill: '#D97706' }}
                  />
                </>
              ) : (
                <>
                  {/* Forecast zone light tint & Today marker */}
                  {hasApiSeries && currentPeriodIndex >= 0 && currentPeriodIndex < chartData.length && (
                    <>
                      <ReferenceArea
                        x1={chartData[currentPeriodIndex].time}
                        x2={chartData[chartData.length - 1].time}
                        fill="#0F0E9A"
                        fillOpacity={0.035}
                        ifOverflow="extendDomain"
                      />
                      {lastActualIndex >= 0 && (
                        <ReferenceLine
                          x={chartData[0].time}
                          stroke="none"
                          label={{ value: 'Actuals', position: 'insideTopLeft', fill: '#475569', fontSize: 10, fontWeight: 600 }}
                        />
                      )}
                      <ReferenceLine
                        x={chartData[currentPeriodIndex].time}
                        stroke="#64748B"
                        strokeWidth={1}
                        strokeDasharray="3 3"
                        label={{ value: 'Today', position: 'top', fill: '#334155', fontSize: 10, fontWeight: 600 }}
                      />
                      <ReferenceLine
                        x={chartData[currentPeriodIndex].time}
                        stroke="none"
                        label={{ value: 'Forecast', position: 'insideTopRight', fill: '#0F0E9A', fontSize: 10, fontWeight: 600 }}
                      />
                    </>
                  )}

                  {/* Shaded band between worst and best case (forecast periods only, ~0.10 opacity) */}
                  {bandVisible && hasBandData && (
                    <Area
                      name={charts.series.band}
                      dataKey="band"
                      stroke={COLORS.bandEdge}
                      strokeDasharray="4 3"
                      strokeOpacity={hoveredId && hoveredId !== 'band' ? 0.25 : 0.6}
                      fill={COLORS.bandFill}
                      fillOpacity={hoveredId === 'band' ? 0.22 : hoveredId ? 0.03 : 0.10}
                      activeDot={false}
                      isAnimationActive={false}
                      connectNulls={false}
                    />
                  )}

                  {hasApiSeries ? (
                    <>
                      {/* Non-af series rendered first so af draws on top */}
                      {apiSeries
                        .filter((s) => s.id !== 'af' && isSeriesVisible(s.id, s.defaultVisible))
                        .map((s) => {
                          const color = getSeriesColor(s.id);
                          const isHovered = hoveredId === s.id;
                          const isDimmed = hoveredId !== null && !isHovered;
                          const opacity = isDimmed ? 0.25 : 1;

                          return (
                            <Line
                              key={s.id}
                              name={s.label}
                              type="monotone"
                              dataKey={s.id}
                              stroke={color}
                              strokeWidth={isHovered ? 2.8 : 2}
                              strokeOpacity={opacity}
                              strokeDasharray={s.kind === 'forecast' ? '5 4' : undefined}
                              connectNulls={false}
                              isAnimationActive={false}
                              onMouseEnter={() => setHoveredId(s.id)}
                              onMouseLeave={() => setHoveredId(null)}
                              dot={
                                isHovered
                                  ? (dotProps: any) => {
                                    if (dotProps.cx == null || dotProps.cy == null || dotProps.value == null) {
                                      return <g key={dotProps.key} />;
                                    }
                                    return renderSeriesMarker(s.id, dotProps.cx, dotProps.cy, color, 1, 3.2, dotProps.key);
                                  }
                                  : false
                              }
                              activeDot={(dotProps: any) => {
                                if (dotProps.cx == null || dotProps.cy == null || dotProps.value == null) {
                                  return <g key={dotProps.key} />;
                                }
                                return renderSeriesMarker(s.id, dotProps.cx, dotProps.cy, color, 1, 4.5, dotProps.key);
                              }}
                            />
                          );
                        })}

                      {/* Hero af series drawn on top in two segments (solid actuals, dashed forecast) */}
                      {(() => {
                        const afSeries = apiSeries.find((s) => s.id === 'af');
                        if (!afSeries || !isSeriesVisible('af', afSeries.defaultVisible)) return null;
                        const color = getSeriesColor('af');
                        const isHovered = hoveredId === 'af';
                        const isDimmed = hoveredId !== null && !isHovered;
                        const opacity = isDimmed ? 0.25 : 1;
                        const strokeW = isHovered ? 3.5 : 3;

                        const afDot = (dotProps: any) => {
                          if (dotProps.cx == null || dotProps.cy == null || dotProps.value == null) {
                            return <g key={dotProps.key} />;
                          }
                          return renderSeriesMarker('af', dotProps.cx, dotProps.cy, color, opacity, isHovered ? 3.5 : 2.8, dotProps.key);
                        };
                        const afActiveDot = (dotProps: any) => {
                          if (dotProps.cx == null || dotProps.cy == null || dotProps.value == null) {
                            return <g key={dotProps.key} />;
                          }
                          return renderSeriesMarker('af', dotProps.cx, dotProps.cy, color, 1, 4.5, dotProps.key);
                        };

                        return (
                          <>
                            {lastActualIndex >= 0 && (
                              <Line
                                key="af_actual"
                                name={afSeries.label}
                                type="monotone"
                                dataKey="af_actual"
                                stroke={color}
                                strokeWidth={strokeW}
                                strokeOpacity={opacity}
                                connectNulls={false}
                                isAnimationActive={false}
                                onMouseEnter={() => setHoveredId('af')}
                                onMouseLeave={() => setHoveredId(null)}
                                dot={afDot}
                                activeDot={afActiveDot}
                              />
                            )}
                            {currentPeriodIndex >= 0 && (
                              <Line
                                key="af_forecast"
                                name={afSeries.label}
                                type="monotone"
                                dataKey="af_forecast"
                                stroke={color}
                                strokeWidth={strokeW}
                                strokeOpacity={opacity}
                                strokeDasharray="5 4"
                                connectNulls={false}
                                isAnimationActive={false}
                                onMouseEnter={() => setHoveredId('af')}
                                onMouseLeave={() => setHoveredId(null)}
                                dot={afDot}
                                activeDot={afActiveDot}
                              />
                            )}
                          </>
                        );
                      })()}
                    </>
                  ) : (
                    <Line
                      name={charts.series.forecastLine}
                      type="monotone"
                      dataKey="forecast"
                      stroke={COLORS.forecast}
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: COLORS.forecast, strokeWidth: 1 }}
                      activeDot={{ r: 5, fill: COLORS.forecast }}
                    />
                  )}
                </>
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Vertical Y-axis zoom slider */}
        <div className="w-5 shrink-0 h-full flex flex-col items-center justify-center py-2 select-none border-l border-border/40">
          <VerticalZoomSlider zoomRange={zoomRange} onChange={setZoomRange} />
        </div>
      </div>

      {/* Toggleable legend chips below the chart */}
      {!isComparing && (
        <div className="shrink-0 pt-1.5 mt-1 border-t border-border/40 flex flex-wrap items-center gap-1.5 text-[11px]">
          {hasBandData && (
            <button
              type="button"
              onClick={() => toggleSeries('band', true)}
              onMouseEnter={() => setHoveredId('band')}
              onMouseLeave={() => setHoveredId(null)}
              aria-pressed={bandVisible}
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border transition-colors cursor-pointer select-none ${bandVisible
                  ? 'bg-surface border-border text-text-primary hover:border-primary-400'
                  : 'bg-surface/60 border-border/50 text-text-secondary opacity-55'
                }`}
            >
              <span
                className="w-3 h-2 rounded-[2px] border border-dashed inline-block shrink-0"
                style={{ backgroundColor: COLORS.bandFill, borderColor: COLORS.bandEdge }}
              />
              <span className={bandVisible ? '' : 'line-through'}>{charts.series.band}</span>
            </button>
          )}

          {apiSeries.map((s) => {
            const visible = isSeriesVisible(s.id, s.defaultVisible);
            const color = getSeriesColor(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => toggleSeries(s.id, s.defaultVisible)}
                onMouseEnter={() => setHoveredId(s.id)}
                onMouseLeave={() => setHoveredId(null)}
                aria-pressed={visible}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border transition-colors cursor-pointer select-none ${visible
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

          {hasApiSeries && (
            <div className="ml-auto flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleResetVisibility}
                className="px-1.5 py-0.5 rounded text-[11px] font-medium text-primary-700 hover:bg-primary-50 transition-colors cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={handleShowAll}
                className="px-1.5 py-0.5 rounded text-[11px] font-medium text-text-secondary hover:text-text-primary hover:bg-primary-50 transition-colors cursor-pointer"
              >
                Show all
              </button>
              <button
                type="button"
                onClick={handleHideAll}
                className="px-1.5 py-0.5 rounded text-[11px] font-medium text-text-secondary hover:text-text-primary hover:bg-primary-50 transition-colors cursor-pointer"
              >
                Hide all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
