import React, { useState } from 'react';
import { CheckCircle2, Square } from 'lucide-react';
import { ReadinessOverrideCheckId } from '@shared/readiness';
import { resolveUserName } from '@shared/display';
import { useAuthStore } from '../../store/authStore';
import { useDataReviewMutations, useDataReviewReadiness } from '../../hooks/useDataReview';
import { labels } from '../../constants/labels';
import { ReadinessOverrideDialog } from './ReadinessOverrideDialog';

interface ReadinessOverrideBannerProps {
  checkId: ReadinessOverrideCheckId;
  issueCount: number;
  issueLabel: string;
  systemResult: string;
}

export const ReadinessOverrideBanner: React.FC<ReadinessOverrideBannerProps> = ({
  checkId,
  issueCount,
  issueLabel,
  systemResult,
}) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { user } = useAuthStore();
  const { data: readiness } = useDataReviewReadiness();
  const {
    setReadinessOverride,
    isSetOverridePending,
    removeReadinessOverride,
    isRemoveOverridePending,
  } = useDataReviewMutations();

  const l = labels.readinessOverride;
  const isPlanner = user?.role === 'demand_planner';
  const isSignedOff = readiness?.signedOff ?? false;
  const item = readiness?.checklist.find((c) => c.id === checkId);
  const override = item?.override ?? null;
  const isOverridden = Boolean(override);
  const hasIssues = issueCount > 0;

  const formatShort = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleClick = async () => {
    if (!isPlanner || isSignedOff) return;
    if (isOverridden) {
      await removeReadinessOverride(checkId);
    } else if (hasIssues) {
      setDialogOpen(true);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3 p-3.5 bg-amber-50/50 border border-amber-200 rounded-lg">
        <div className="text-xs text-amber-900">
          <span className="font-bold">{l.manualReviewPrefix}</span>{' '}
          {isOverridden && override
            ? `${l.bannerOverridden(resolveUserName(override.byUserId), formatShort(override.at), override.reason)} (System: ${systemResult})`
            : hasIssues
              ? l.bannerPending(issueLabel)
              : l.bannerPassed}
        </div>
        <button
          type="button"
          onClick={handleClick}
          disabled={
            !isPlanner ||
            isSignedOff ||
            (!isOverridden && !hasIssues) ||
            isSetOverridePending ||
            isRemoveOverridePending
          }
          className={`shrink-0 px-3.5 py-1.5 text-xs font-semibold rounded-md border transition-colors flex items-center gap-1.5 ${
            isOverridden
              ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed'
              : 'bg-primary-700 text-white border-primary-800 hover:bg-primary-800 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
          }`}
        >
          {isOverridden ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
              <span>✓ {l.overriddenButton}</span>
            </>
          ) : (
            <>
              <Square className="w-3.5 h-3.5" />
              <span>{l.overrideButton}</span>
            </>
          )}
        </button>
      </div>

      <ReadinessOverrideDialog
        isOpen={dialogOpen}
        checkId={checkId}
        systemResult={systemResult}
        isSubmitting={isSetOverridePending}
        onConfirm={async (id, reason) => {
          await setReadinessOverride({ checkId: id, reason });
        }}
        onClose={() => setDialogOpen(false)}
      />
    </>
  );
};

