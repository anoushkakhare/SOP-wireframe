import React from 'react';
import { Lock, ArrowLeft } from 'lucide-react';
import { useSnapshotController } from '../../hooks/useSnapshotController';
import { formatSnapshotHorizon } from '../../utils/snapshotUtils';
import { labels } from '../../constants/labels';

export const SnapshotBanner: React.FC = () => {
  const { activeSnapshot, isSnapshotReadOnly, selectSnapshot } = useSnapshotController();

  if (!isSnapshotReadOnly || !activeSnapshot) {
    return null;
  }

  const horizonText = formatSnapshotHorizon(
    activeSnapshot.horizonStart,
    activeSnapshot.horizonEnd
  );

  return (
    <div
      role="region"
      aria-label={labels.snapshot.bannerText(activeSnapshot.label, horizonText)}
      data-snapshot-banner="true"
      className="w-full bg-warning-bg border-b border-warning/30 px-3 md:px-6 py-1.5 overflow-hidden"
    >
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs min-w-0">
        <div className="flex items-center gap-2 min-w-0 flex-1 text-text-primary font-medium">
          <Lock className="w-3.5 h-3.5 text-warning shrink-0" aria-hidden="true" />
          <span className="truncate">
            {labels.snapshot.bannerText(activeSnapshot.label, horizonText)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => selectSnapshot(null)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-card bg-surface border border-border text-xs font-medium text-text-primary hover:bg-primary-50 hover:text-primary-700 hover:border-primary-300 transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>{labels.snapshot.backToCurrent}</span>
        </button>
      </div>
    </div>
  );
};

