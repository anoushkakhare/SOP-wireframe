import React, { useEffect, useRef, useState } from 'react';

export interface CompactLegendItem {
  id: string;
  label: string;
  color: string;
  kind?: 'dot' | 'square' | 'line' | 'dashed-line' | 'band';
  bandEdgeColor?: string;
}

export interface CompactLegendTier {
  items: CompactLegendItem[];
  fontSizePx?: number;
  gapPx?: number;
}

interface CompactLegendRowProps {
  items?: CompactLegendItem[];
  tiers?: CompactLegendTier[];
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
 * Compact non-scrolling single-row legend at the top-left of normal-view chart cards.
 * Default font 11px, symbol 8px, item gap 10px, no scroll, no wrapping.
 * When `tiers` is provided, measures each tier against container width via ResizeObserver
 * and picks the first tier that fits.
 */
export const CompactLegendRow: React.FC<CompactLegendRowProps> = ({
  items,
  tiers,
  overflowCount = 0,
  onOpenSeries,
}) => {
  const activeTiers: CompactLegendTier[] =
    tiers && tiers.length > 0 ? tiers : [{ items: items ?? [] }];

  const containerRef = useRef<HTMLDivElement>(null);
  const measureRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [tierIndex, setTierIndex] = useState(0);

  useEffect(() => {
    if (activeTiers.length <= 1) {
      setTierIndex(0);
      return;
    }
    const container = containerRef.current;
    if (!container) return;

    const update = () => {
      const avail = container.clientWidth - (overflowCount > 0 ? 32 : 0);
      if (avail <= 0) return;
      let picked = activeTiers.length - 1;
      for (let i = 0; i < activeTiers.length; i++) {
        const el = measureRefs.current[i];
        if (el && el.scrollWidth <= avail) {
          picked = i;
          break;
        }
      }
      setTierIndex(picked);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(container);
    return () => ro.disconnect();
  }, [tiers, items, overflowCount, activeTiers.length]);

  const activeTier = activeTiers[Math.min(tierIndex, activeTiers.length - 1)] ?? { items: [] };
  const fontSizePx = activeTier.fontSizePx ?? 11;
  const gapPx = activeTier.gapPx ?? 10;

  return (
    <div
      ref={containerRef}
      className="h-6 shrink-0 relative flex items-center gap-[10px] min-w-0 leading-none text-text-secondary select-none overflow-hidden"
    >
      {activeTiers.length > 1 &&
        activeTiers.map((tier, idx) => (
          <div
            key={idx}
            ref={(el) => {
              measureRefs.current[idx] = el;
            }}
            aria-hidden="true"
            className="absolute invisible pointer-events-none whitespace-nowrap flex items-center"
            style={{
              fontSize: `${tier.fontSizePx ?? 11}px`,
              gap: `${tier.gapPx ?? 10}px`,
            }}
          >
            {tier.items.map((item) => (
              <LegendItemView key={item.id} item={item} />
            ))}
          </div>
        ))}

      <div
        className="flex items-center min-w-0 flex-1 whitespace-nowrap overflow-hidden"
        style={{ fontSize: `${fontSizePx}px`, gap: `${gapPx}px` }}
      >
        {activeTier.items.map((item) => (
          <LegendItemView key={item.id} item={item} />
        ))}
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
