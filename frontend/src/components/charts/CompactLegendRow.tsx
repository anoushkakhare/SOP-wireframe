import React from 'react';

export interface CompactLegendItem {
  id: string;
  label: string;
  color: string;
  kind?: 'dot' | 'square' | 'line' | 'dashed-line' | 'band';
  bandEdgeColor?: string;
}

interface CompactLegendRowProps {
  items: CompactLegendItem[];
  overflowCount?: number;
  onOpenSeries?: () => void;
}

/**
 * Fixed 24px compact legend row at the top-left of normal-view chart cards.
 * Desktop (>=768px): inline dot/line sample + 11px label (no chip borders),
 * plus an optional "+N" trigger to open the Series popover.
 * Mobile (<768px): shows only "+N" / "Series" when onOpenSeries is provided.
 */
export const CompactLegendRow: React.FC<CompactLegendRowProps> = ({
  items,
  overflowCount = 0,
  onOpenSeries,
}) => {
  return (
    <div className="h-6 shrink-0 flex items-center gap-3 overflow-hidden text-[11px] leading-none text-text-secondary select-none">
      <div className="hidden md:flex items-center gap-3 min-w-0 overflow-hidden">
        {items.map((item) => (
          <span key={item.id} className="inline-flex items-center gap-1.5 min-w-0 shrink-0">
            {item.kind === 'line' || item.kind === 'dashed-line' ? (
              <span
                className="w-3 h-0 inline-block shrink-0 border-t-2"
                style={{
                  borderColor: item.color,
                  borderStyle: item.kind === 'dashed-line' ? 'dashed' : 'solid',
                }}
              />
            ) : item.kind === 'band' ? (
              <span
                className="w-2.5 h-2 rounded-[2px] border inline-block shrink-0"
                style={{
                  backgroundColor: item.color,
                  borderColor: item.bandEdgeColor ?? item.color,
                }}
              />
            ) : (
              <span
                className={`w-2 h-2 inline-block shrink-0 ${
                  item.kind === 'square' ? 'rounded-[2px]' : 'rounded-full'
                }`}
                style={{ backgroundColor: item.color }}
              />
            )}
            <span className="truncate max-w-[130px]">{item.label}</span>
          </span>
        ))}
        {overflowCount > 0 && onOpenSeries && (
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={onOpenSeries}
            className="text-[11px] font-medium text-primary-700 hover:text-primary-900 hover:underline shrink-0 cursor-pointer"
          >
            +{overflowCount}
          </button>
        )}
      </div>

      {onOpenSeries && (
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={onOpenSeries}
          className="md:hidden text-[11px] font-medium text-primary-700 hover:text-primary-900 hover:underline shrink-0 cursor-pointer"
        >
          {overflowCount > 0 ? `+${overflowCount}` : 'Series'}
        </button>
      )}
    </div>
  );
};
