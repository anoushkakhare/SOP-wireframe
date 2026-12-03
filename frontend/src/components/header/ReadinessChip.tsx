import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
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

  const size = 32;
  const radius = 13;
  const circumference = 2 * Math.PI * radius;
  const fraction = totalSteps > 0 ? Math.min(1, Math.max(0, completedSteps / totalSteps)) : 0;
  const dashOffset = circumference * (1 - fraction);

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
        className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-colors shadow-sm cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
          isComplete
            ? 'bg-positive-bg text-positive hover:bg-positive-bg/90'
            : 'bg-warning-bg text-warning hover:bg-warning-bg/90'
        }`}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="absolute inset-0 -rotate-90 pointer-events-none"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.22}
            strokeWidth={3}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="relative z-10 flex items-center justify-center">
          {isComplete ? (
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
          ) : (
            <span className="text-[9px] font-bold leading-none tabular-nums">
              {percentage}%
            </span>
          )}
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

