import React from 'react';
import { formatCompactNumber } from '../../utils/formatters';
import { TableScale, formatScaledNumber, formatExactNumber } from '../../utils/tableScale';

interface DeltaCellProps {
  delta: number;
  measure?: string;
  currency?: string;
  scale?: TableScale;
}

/**
 * DeltaCell – shows a signed delta value in the delta view.
 * Positive → positive-green tinted bg; Negative → negative-red tinted bg.
 */
export const DeltaCell: React.FC<DeltaCellProps> = ({ delta, measure, currency, scale }) => {
  const exactTitle = formatExactNumber(delta, { withSign: true, measure, currency });

  if (delta === 0 || isNaN(delta)) {
    return (
      <span className="text-text-secondary text-xs tabular-nums" title={exactTitle}>
        0
      </span>
    );
  }

  const isPositive = delta > 0;
  const formatted = scale
    ? formatScaledNumber(delta, scale, { withSign: true })
    : formatCompactNumber(delta, { withSign: true, measure, currency });

  return (
    <div
      title={exactTitle}
      className={`px-1.5 py-0.5 rounded text-xs font-semibold text-center inline-block min-w-[48px] tabular-nums ${isPositive
          ? 'bg-positive-bg text-positive border border-positive/30'
          : 'bg-negative-bg text-negative border border-negative/30'
        }`}
    >
      {formatted}
    </div>
  );
};
