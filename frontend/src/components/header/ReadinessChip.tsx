import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDataReviewReadiness } from '../../hooks/useDataReview';
import { DATA_REVIEW_TOTAL_STEPS } from '../../constants/dataReviewSections';
import { labels } from '../../constants/labels';

export const ReadinessChip: React.FC = () => {
  const navigate = useNavigate();
  const { data: readiness } = useDataReviewReadiness();

  const isSignedOff = readiness?.signedOff ?? false;
  const rawCompleted = readiness?.completedSteps ?? 3;
  const rawTotal = readiness?.totalSteps ?? 7;

  // Scale or derive completed steps against DATA_REVIEW_TOTAL_STEPS (6) so it cannot drift
  const totalSteps = DATA_REVIEW_TOTAL_STEPS;
  const progressRatio = rawTotal > 0 ? Math.min(1, Math.max(0, rawCompleted / rawTotal)) : 0;
  const completedSteps = isSignedOff
    ? totalSteps
    : Math.min(totalSteps, Math.max(0, Math.round(progressRatio * totalSteps)));
  const percentage = Math.round((completedSteps / totalSteps) * 100);
  const isComplete = isSignedOff || completedSteps >= totalSteps;

  const l = labels.header.readiness;
  const tooltipText = l.tooltip(completedSteps, totalSteps);
  const ariaLabel = l.ariaLabel(completedSteps, totalSteps, percentage, isSignedOff);

  const handleClick = () => {
    navigate('/data-review');
  };

  return (
    <div className="relative group shrink-0">
      <button
        type="button"
        onClick={handleClick}
        aria-label={ariaLabel}
        className="flex items-center gap-1.5 px-1.5 py-1 rounded-full hover:bg-white/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
      >
        <span
          aria-hidden="true"
          className={`w-[72px] h-[14px] rounded-full border p-[2px] flex items-center gap-[2px] ${
            isComplete ? 'border-header-positive/80' : 'border-white/50'
          }`}
        >
          {Array.from({ length: totalSteps }).map((_, idx) => {
            const isFilled = idx < completedSteps;
            const segmentColor = isComplete
              ? 'bg-header-positive'
              : isFilled
                ? 'bg-white'
                : 'bg-white/25';
            return (
              <span
                key={idx}
                className={`flex-1 h-full rounded-[2px] first:rounded-l-full last:rounded-r-full transition-colors ${segmentColor}`}
              />
            );
          })}
        </span>
        <span
          className={`text-[11px] font-bold leading-none tabular-nums ${
            isComplete ? 'text-header-positive' : 'text-white'
          }`}
        >
          {l.fraction(completedSteps, totalSteps)}
        </span>
      </button>

      <div className="absolute top-full mt-1.5 left-1/2 -translate-x-1/2 hidden group-hover:block group-focus-within:block z-50 pointer-events-none">
        <div className="bg-text-primary text-white text-[11px] font-medium py-1 px-2.5 rounded-card whitespace-nowrap shadow-md">
          {tooltipText}
        </div>
      </div>
    </div>
  );
};

