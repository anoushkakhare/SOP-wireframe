import React from 'react';
import { Copy, Edit2, History, Trash2 } from 'lucide-react';
import { Activity, DemandDriver } from '../../types';
import { formatRelativeTime } from '../../utils/relativeTime';
import { labels } from '../../constants/labels';

interface ActivityCardProps {
  activity: Activity;
  drivers: DemandDriver[];
  onToggleEnabled: (activity: Activity) => void;
  onEdit: (activity: Activity) => void;
  onVersions: (activity: Activity) => void;
  onDuplicate: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
}

function formatUnits(val: number): string {
  const rounded = Math.round(val);
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toLocaleString()} units`;
}

function formatPct(val: number): string {
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1)}%`;
}

export const ActivityCard: React.FC<ActivityCardProps> = ({
  activity,
  drivers,
  onToggleEnabled,
  onEdit,
  onVersions,
  onDuplicate,
  onDelete,
}) => {
  const { drawerSection: l } = labels.activity;
  const driverMap = new Map(drivers.map((d) => [d.id, d.label]));

  const units = activity.totalUpliftUnits ?? 0;
  const pct = activity.totalUpliftPct ?? 0;
  const isNegative = units < 0 || (units === 0 && pct < 0);
  const upliftColor = isNegative ? 'text-negative' : 'text-emerald-700';

  const nodeCount = activity.scope?.nodeIds?.length || 0;
  const apgPart =
    activity.scope?.apgs && activity.scope.apgs.length > 0
      ? ` · ${activity.scope.apgs.length} APG`
      : '';
  const scopeSummary = `L${activity.scope?.productLevel || 3} · ${nodeCount} ${
    nodeCount === 1 ? 'node' : 'nodes'
  }${apgPart} · ${activity.scope?.monthRange?.from || ''}–${activity.scope?.monthRange?.to || ''}`;

  return (
    <div className="p-3.5 bg-surface border border-border rounded-card shadow-card hover:border-border-strong transition-all space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="text-xs font-semibold text-text-primary truncate" title={activity.name}>
              {activity.name}
            </h4>
            <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-primary-100 text-primary-900">
              v{activity.version || 1}
            </span>
          </div>
          <p className="text-[11px] text-text-secondary mt-0.5 truncate" title={scopeSummary}>
            {scopeSummary}
          </p>
        </div>

        <label className="inline-flex items-center gap-1.5 cursor-pointer shrink-0 select-none">
          <span className="text-[10px] font-medium text-text-secondary">{l.enabledLabel}</span>
          <button
            type="button"
            role="switch"
            aria-checked={activity.enabled}
            aria-label={`${l.enabledLabel}: ${activity.name}`}
            onClick={() => onToggleEnabled(activity)}
            className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
              activity.enabled ? 'bg-primary-700' : 'bg-border-strong'
            }`}
          >
            <span
              className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                activity.enabled ? 'translate-x-3.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </label>
      </div>

      {activity.driverIds && activity.driverIds.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {activity.driverIds.map((id) => (
            <span
              key={id}
              className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-bg-subtle text-text-secondary border border-border"
            >
              {driverMap.get(id) || id}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-2 text-[11px]">
          <span className={`font-semibold ${upliftColor}`}>
            {formatUnits(units)} ({formatPct(pct)})
          </span>
          <span className="text-text-secondary">
            · {formatRelativeTime(activity.updatedAt)}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(activity)}
            title={l.edit}
            aria-label={`${l.edit}: ${activity.name}`}
            className="w-7 h-7 flex items-center justify-center rounded-card border border-border hover:border-primary-700 hover:bg-primary-50 text-text-secondary hover:text-primary-700 transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onVersions(activity)}
            title={l.versions}
            aria-label={`${l.versions}: ${activity.name}`}
            className="w-7 h-7 flex items-center justify-center rounded-card border border-border hover:border-primary-700 hover:bg-primary-50 text-text-secondary hover:text-primary-700 transition-colors"
          >
            <History className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDuplicate(activity)}
            title={l.duplicate}
            aria-label={`${l.duplicate}: ${activity.name}`}
            className="w-7 h-7 flex items-center justify-center rounded-card border border-border hover:border-primary-700 hover:bg-primary-50 text-text-secondary hover:text-primary-700 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(activity)}
            title={l.delete}
            aria-label={`${l.delete}: ${activity.name}`}
            className="w-7 h-7 flex items-center justify-center rounded-card border border-border hover:border-negative hover:bg-negative-bg text-text-secondary hover:text-negative transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
