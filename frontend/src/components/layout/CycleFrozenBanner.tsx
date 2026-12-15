import React from 'react';
import { Lock, Snowflake } from 'lucide-react';
import { useCycle } from '../../hooks/useCycle';
import { useViewStore } from '../../store/viewStore';
import { getSnapshotById } from '@shared/snapshots';
import { labels } from '../../constants/labels';

interface CycleFrozenBannerProps {
  className?: string;
}

export const CycleFrozenBanner: React.FC<CycleFrozenBannerProps> = ({ className = '' }) => {
  const { cycle } = useCycle();
  const snapshotId = useViewStore((s) => s.snapshotId);
  const activeSnapshot = snapshotId ? getSnapshotById(snapshotId) : undefined;
  const status = cycle?.status;

  if (activeSnapshot?.frozen) {
    return null;
  }

  if (status !== 'frozen' && status !== 'locked') {
    return null;
  }

  const isLocked = status === 'locked';
  const text = isLocked
    ? labels.leadership.plannerFrozenBanner.locked
    : labels.leadership.plannerFrozenBanner.frozen;
  const Icon = isLocked ? Lock : Snowflake;

  return (
    <div
      role="status"
      className={`flex items-center gap-2.5 px-4 py-2.5 rounded-card border text-xs font-medium ${
        isLocked
          ? 'bg-negative-bg border-negative/30 text-negative'
          : 'bg-warning-bg border-warning/30 text-warning'
      } ${className}`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span>{text}</span>
    </div>
  );
};

