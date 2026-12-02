import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, BarChart3, MessageSquare, Table2 } from 'lucide-react';
import { LeadershipAdjustment, LeadershipWaterfallResponse, WaterfallStep } from '../../types';
import { labels } from '../../constants/labels';
import { formatCompactNumber } from '../../utils/formatters';
import { WaterfallChart } from '../charts/WaterfallChart';
import { BuildupChart, BuildupSeriesPopover, useBuildupVisibility } from '../charts/BuildupChart';
import { useChartData } from '../../hooks/useChartData';

type SortKey = 'createdAt' | 'plannerName' | 'name' | 'type' | 'scope' | 'deltaUnits' | 'status' | 'commentCount';

interface AdjustmentsCardProps {
  adjustments: LeadershipAdjustment[];
  isLoading: boolean;
  isError: boolean;
  waterfall?: LeadershipWaterfallResponse;
  isWaterfallLoading: boolean;
  isWaterfallError: boolean;
  onRetryWaterfall: () => void;
}

export const AdjustmentsCard: React.FC<AdjustmentsCardProps> = ({
  adjustments,
  isLoading,
  isError,
  waterfall,
  isWaterfallLoading,
  isWaterfallError,
  onRetryWaterfall,
}) => {
  const navigate = useNavigate();
  const l = labels.leadership.adjustments;
  const [viewMode, setViewMode] = useState<'table' | 'graph'>('table');
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const chartData = useChartData();
  const buildupVisibility = useBuildupVisibility(chartData.buildup.data);

  const sortedAdjustments = useMemo(() => {
    const copy = [...adjustments];
    copy.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'createdAt':
          cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'plannerName':
          cmp = a.plannerName.localeCompare(b.plannerName);
          break;
        case 'name':
          cmp = a.name.localeCompare(b.name);
          break;
        case 'type':
          cmp = a.type.localeCompare(b.type);
          break;
        case 'scope':
          cmp = a.scope.text.localeCompare(b.scope.text);
          break;
        case 'deltaUnits':
          cmp = a.deltaUnits - b.deltaUnits;
          break;
        case 'status':
          cmp = a.status.localeCompare(b.status);
          break;
        case 'commentCount':
          cmp = a.commentCount - b.commentCount;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [adjustments, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'createdAt' ? 'desc' : 'asc');
    }
  };

  const navigateToReview = (id: string) => {
    navigate(`/summary?review=${encodeURIComponent(id)}`);
  };

  const handleWaterfallClick = (step: WaterfallStep, index: number) => {
    if (step.type === 'total') return;
    // Steps between MRF (0) and Current (last) correspond to adjustments in list order
    const adjByIdx = adjustments[index - 1];
    const match = adjByIdx && adjByIdx.name === step.name
      ? adjByIdx
      : adjustments.find((a) => a.name === step.name);
    if (match) {
      navigateToReview(match.id);
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3 h-3 opacity-40" />;
    return sortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />;
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });
  };

  return (
    <section className="bg-surface border border-border rounded-card shadow-card p-4 sm:p-5 flex flex-col gap-4 flex-1 min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-text-primary">{l.title}</h2>
          <p className="text-xs text-text-secondary">{l.subtitle}</p>
        </div>

        <div
          role="group"
          aria-label={l.title}
          className="inline-flex rounded-card border border-border bg-bg-page p-0.5"
        >
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
              viewMode === 'table'
                ? 'bg-surface text-primary-700 shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            {l.viewTable}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('graph')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
              viewMode === 'graph'
                ? 'bg-surface text-primary-700 shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            {l.viewGraph}
          </button>
        </div>
      </div>

      {viewMode === 'table' ? (
        isLoading ? (
          <div className="py-10 text-center text-xs text-text-secondary">{labels.generic.loading}</div>
        ) : isError ? (
          <div className="py-10 text-center text-xs text-negative">{labels.generic.error}</div>
        ) : sortedAdjustments.length === 0 ? (
          <div className="py-10 text-center text-xs text-text-secondary">{l.empty}</div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
            <table className="w-full table-fixed text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-surface">
                <tr className="border-b border-border text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
                  {(
                    [
                      ['createdAt', l.columns.date, 'w-[78px]'],
                      ['plannerName', l.columns.planner, 'w-[112px]'],
                      ['name', l.columns.name, 'w-auto'],
                      ['type', l.columns.type, 'w-[88px]'],
                      ['scope', l.columns.scope, 'w-[140px]'],
                      ['deltaUnits', l.columns.change, 'w-[125px]'],
                      ['status', l.columns.status, 'w-[78px]'],
                      ['commentCount', l.columns.comments, 'w-[56px]'],
                    ] as Array<[SortKey, string, string]>
                  ).map(([key, label, widthClass]) => (
                    <th key={key} className={`py-2 px-2 whitespace-nowrap ${widthClass}`}>
                      <button
                        type="button"
                        onClick={() => handleSort(key)}
                        className="inline-flex items-center gap-1 hover:text-text-primary transition-colors cursor-pointer"
                      >
                        <span>{label}</span>
                        {renderSortIcon(key)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sortedAdjustments.map((adj) => {
                  const isNeg = adj.direction === 'down' || adj.deltaUnits < 0;
                  const isPos = adj.direction === 'up' || adj.deltaUnits > 0;
                  const changeColor = isNeg
                    ? 'text-negative'
                    : isPos
                      ? 'text-positive'
                      : 'text-text-secondary';
                  const sign = adj.deltaUnits > 0 ? '+' : '';
                  const pctSign = adj.deltaPct > 0 ? '+' : '';

                  return (
                    <tr
                      key={adj.id}
                      onClick={() => navigateToReview(adj.id)}
                      className="hover:bg-primary-50/50 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-2 whitespace-nowrap text-text-secondary tabular-nums">
                        {formatDate(adj.createdAt)}
                      </td>
                      <td
                        className="py-2.5 px-2 whitespace-nowrap truncate font-medium text-text-primary"
                        title={adj.plannerName}
                      >
                        {adj.plannerName}
                      </td>
                      <td
                        className="py-2.5 px-2 whitespace-nowrap truncate font-semibold text-primary-700 hover:underline"
                        title={adj.name}
                      >
                        {adj.name}
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-bg-page border border-border text-text-secondary">
                          {l.types[adj.type] || adj.type}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-text-secondary whitespace-nowrap truncate" title={adj.scope.text}>
                        {adj.scope.text}
                      </td>
                      <td className={`py-2.5 px-2 whitespace-nowrap font-semibold tabular-nums ${changeColor}`}>
                        <div>
                          {sign}
                          {formatCompactNumber(adj.deltaUnits, { measure: 'units', withSign: false })} ({pctSign}
                          {adj.deltaPct.toFixed(1)}%)
                        </div>
                        <div className="text-[11px] font-medium opacity-85">
                          {adj.deltaValue > 0 ? '+' : ''}
                          {formatCompactNumber(adj.deltaValue, { measure: 'value', withSign: false })}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-primary-50 text-primary-700 capitalize">
                          {adj.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap text-text-secondary tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="w-3.5 h-3.5" />
                          {adj.commentCount}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="flex-1 min-h-0 flex flex-col gap-5 overflow-y-auto pr-1">
          <div className="flex-1 min-h-[280px] flex flex-col">
            <div className="flex items-center justify-between mb-2 shrink-0">
              <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                {l.waterfallTitle}
              </h3>
              <span className="text-[11px] text-text-secondary">{l.clickHint}</span>
            </div>
            <div className="flex-1 min-h-[240px] w-full">
              <WaterfallChart
                data={waterfall?.steps}
                isLoading={isWaterfallLoading}
                isError={isWaterfallError}
                onRetry={onRetryWaterfall}
                onStepClick={handleWaterfallClick}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-border flex-1 min-h-[280px] flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
              <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                {l.buildupTitle}
              </h3>
              <BuildupSeriesPopover data={chartData.buildup.data} visibility={buildupVisibility} />
            </div>
            <div className="flex-1 min-h-[240px] w-full">
              <BuildupChart
                data={chartData.buildup.data}
                isLoading={chartData.buildup.isLoading}
                isError={chartData.buildup.isError}
                visibility={buildupVisibility}
                onRetry={chartData.buildup.refetch}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

