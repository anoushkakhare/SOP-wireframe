import React, { useEffect, useRef, useState } from 'react';

export interface CompactLegendItem {
  id: string;
  label: string;
  color: string;
  kind?: 'dot' | 'square' | 'line' | 'dashed-line' | 'band';
  bandEdgeColor?: string;
}

interface CompactLegendRowProps {
  items: CompactLegendItem[];
  secondaryItems?: CompactLegendItem[];
  forceTwoRows?: boolean;
  overflowCount?: number;
  onOpenSeries?: () => void;
}

const LegendItemView: React.FC<{ item: CompactLegendItem }> = ({ item }) => (
  <span className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
    {item.kind === 'line' || item.kind === 'dashed-line' ? (
      <span
        className="w-2.5 h-0 inline-block shrink-0 border-t-2"
        style={{
          borderColor: item.color,
          borderStyle: item.kind === 'dashed-line' ? 'dashed' : 'solid',
        }}
      />
    ) : item.kind === 'band' ? (
      <span
        className="w-2 h-2 rounded-[2px] border inline-block shrink-0"
        style={{
          backgroundColor: item.color,
          borderColor: item.bandEdgeColor ?? item.color,
        }}
      />
    ) : (
      <span
        className={`w-2 h-2 inline-block shrink-0 ${item.kind === 'square' ? 'rounded-[2px]' : 'rounded-full'}`}
        style={{ backgroundColor: item.color }}
      />
    )}
    <span>{item.label}</span>
  </span>
);

/**
 * Compact non-scrolling legend at the top-left of normal-view chart cards.
 * Font 11px, symbol 8px, item gap 10px, no scroll.
 * When `secondaryItems` is provided (Build-up chart), reserves 2-row height (36px)
 * and renders in 1 row if it fits, or 2 fixed rows (primary row, secondary row) if not.
 */
export const CompactLegendRow: React.FC<CompactLegendRowProps> = ({
  items,
  secondaryItems,
  forceTwoRows = false,
  overflowCount = 0,
  onOpenSeries,
}) => {
  const hasSecondary = Boolean(secondaryItems && secondaryItems.length > 0);
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [fitsOneRow, setFitsOneRow] = useState(!forceTwoRows);

  useEffect(() => {
    if (!hasSecondary || forceTwoRows) {
      if (forceTwoRows) setFitsOneRow(false);
      return;
    }
    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure) return;

    const update = () => {
      const avail = container.clientWidth - (overflowCount > 0 ? 32 : 0);
      setFitsOneRow(measure.scrollWidth <= avail);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(container);
    return () => ro.disconnect();
  }, [hasSecondary, forceTwoRows, items, secondaryItems, overflowCount]);

  const allItems = hasSecondary ? [...items, ...(secondaryItems ?? [])] : items;

  return (
    <div
      ref={containerRef}
      className={`${hasSecondary ? 'h-9' : 'h-6'} shrink-0 relative flex items-center gap-[10px] min-w-0 text-[11px] leading-none text-text-secondary select-none overflow-hidden`}
    >
      {hasSecondary && !forceTwoRows && (
        <div
          ref={measureRef}
          aria-hidden="true"
          className="absolute invisible pointer-events-none whitespace-nowrap flex items-center gap-[10px]"
        >
          {allItems.map((item) => (
            <LegendItemView key={item.id} item={item} />
          ))}
        </div>
      )}

      <div className="flex flex-col justify-center gap-1.5 min-w-0 flex-1 overflow-hidden">
        {!hasSecondary || (!forceTwoRows && fitsOneRow) ? (
          <div className="flex items-center gap-[10px] min-w-0 whitespace-nowrap">
            {allItems.map((item) => (
              <LegendItemView key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-[10px] min-w-0 whitespace-nowrap">
              {items.map((item) => (
                <LegendItemView key={item.id} item={item} />
              ))}
            </div>
            <div className="flex items-center gap-[10px] min-w-0 whitespace-nowrap">
              {(secondaryItems ?? []).map((item) => (
                <LegendItemView key={item.id} item={item} />
              ))}
            </div>
          </>
        )}
      </div>

      {overflowCount > 0 && onOpenSeries && (
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={onOpenSeries}
          className="text-[11px] font-medium text-primary-700 hover:text-primary-900 hover:underline shrink-0 cursor-pointer whitespace-nowrap"
        >
          +{overflowCount}
        </button>
      )}
    </div>
  );
};
