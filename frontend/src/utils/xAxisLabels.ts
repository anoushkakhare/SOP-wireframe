let cachedCtx: CanvasRenderingContext2D | null | undefined;

const TICK_FONT = '500 11px Inter, system-ui, sans-serif';

export function measureLabelWidth(text: string, font: string = TICK_FONT): number {
  if (typeof document === 'undefined') return text.length * 6.5;
  if (cachedCtx === undefined) {
    cachedCtx = document.createElement('canvas').getContext('2d');
  }
  if (!cachedCtx) return text.length * 6.5;
  cachedCtx.font = font;
  return cachedCtx.measureText(text).width;
}

export function wrapLabelToTwoLines(label: string, maxWidth: number): string[] | null {
  if (measureLabelWidth(label) <= maxWidth) return [label];

  const words = label.trim().split(/\s+/);
  if (words.length < 2) return null;

  let bestLines: [string, string] | null = null;
  let bestMaxWidth = Infinity;

  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ');
    const l2 = words.slice(i).join(' ');
    const w = Math.max(measureLabelWidth(l1), measureLabelWidth(l2));
    if (w < bestMaxWidth) {
      bestMaxWidth = w;
      bestLines = [l1, l2];
    }
  }

  return bestLines && bestMaxWidth <= maxWidth ? bestLines : null;
}

export interface XAxisLayout {
  needsScroll: boolean;
  minPlotWidth: number;
  rotate: boolean;
  xAxisHeight: number;
  bottomMargin: number;
  wrappedMap: Map<string, string[]>;
}

export function computeXAxisLayout(
  labels: string[],
  containerWidth: number,
  minCategoryWidth = 64
): XAxisLayout {
  const count = Math.max(1, labels.length);
  const needsScroll = labels.length > 20;
  const minPlotWidth = needsScroll ? labels.length * minCategoryWidth : 0;
  const effectiveWidth = Math.max(containerWidth || count * minCategoryWidth, minPlotWidth);
  const slotWidth = Math.max(1, effectiveWidth - 65) / count;
  const maxLineWidth = Math.max(16, slotWidth - 8);

  const wrappedMap = new Map<string, string[]>();
  let rotate = false;
  let hasTwoLines = false;

  for (const lbl of labels) {
    const wrapped = wrapLabelToTwoLines(lbl, maxLineWidth);
    if (!wrapped) {
      rotate = true;
      break;
    }
    if (wrapped.length === 2) hasTwoLines = true;
    wrappedMap.set(lbl, wrapped);
  }

  if (rotate) {
    const longestWidth = labels.reduce((max, l) => Math.max(max, measureLabelWidth(l)), 0);
    const rad = (35 * Math.PI) / 180;
    const rotatedHeight = Math.ceil(longestWidth * Math.sin(rad) + 13 * Math.cos(rad)) + 6;
    return {
      needsScroll,
      minPlotWidth,
      rotate: true,
      xAxisHeight: Math.max(36, rotatedHeight),
      bottomMargin: Math.max(10, Math.ceil(rotatedHeight * 0.2)),
      wrappedMap,
    };
  }

  return {
    needsScroll,
    minPlotWidth,
    rotate: false,
    xAxisHeight: hasTwoLines ? 36 : 24,
    bottomMargin: 8,
    wrappedMap,
  };
}
