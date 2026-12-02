import React from 'react';
import { Lock, Snowflake, Unlock } from 'lucide-react';
import { useCycle } from '../../hooks/useCycle';
import { CycleStatus } from '../../types';
import { labels } from '../../constants/labels';

const STATUS_STYLE: Record<CycleStatus, string> = {
  open: 'bg-positive-bg text-positive border-positive/30',
  frozen: 'bg-warning-bg text-warning border-warning/30',
  locked: 'bg-negative-bg text-negative border-negative/30',
};

export const CycleStatusChip: React.FC = () => {
  const { cycle } = useCycle();
  const status: CycleStatus = cycle?.status ?? 'open';
  const l = labels.leadership.cycleStatus;
  const label = l[status];

  const Icon = status === 'locked' ? Lock : status === 'frozen' ? Snowflake : Unlock;

  return (
    <span
      title={l.tooltip(label)}
      aria-label={l.tooltip(label)}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border shadow-sm ${STATUS_STYLE[status]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
};

