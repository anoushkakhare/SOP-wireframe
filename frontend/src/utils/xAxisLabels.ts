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

function truncateToWidth(text: string, maxWidth: number): string {
  if (measureLabelWidth(text) <= maxWidth) return text;
  const ellipsis = '…';
  if (measureLabelWidth(ellipsis) >= maxWidth) return ellipsis;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measureLabelWidth(text.slice(0, mid) + ellipsis) <= maxWidth) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return text.slice(0, lo).trimEnd() + ellipsis;
}

function hardBreakWord(word: string, maxWidth: number): string[] {
  let lo = 1;
  let hi = word.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measureLabelWidth(word.slice(0, mid)) <= maxWidth) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  const line1 = word.slice(0, lo);
  const rest = word.slice(lo);
  if (!rest) return [line1];
  return [line1, truncateToWidth(rest, maxWidth)];
}

export function wrapAndTruncateToTwoLines(label: string, maxWidth: number): string[] {
  const trimmed = label.trim();
  if (!trimmed) return [''];
  if (measureLabelWidth(trimmed) <= maxWidth) return [trimmed];

  const words = trimmed.split(/\s+/);
  if (words.length === 1 || measureLabelWidth(words[0]) > maxWidth) {
    const [line1, remainder] = hardBreakWord(trimmed, maxWidth);
    return remainder ? [line1, remainder] : [line1];
  }

  let idx = 1;
  let line1 = words[0];
  while (idx < words.length && measureLabelWidth(`${line1} ${words[idx]}`) <= maxWidth) {
    line1 = `${line1} ${words[idx]}`;
    idx++;
  }

  if (idx >= words.length) return [line1];
  const rest = words.slice(idx).join(' ');
  return [line1, truncateToWidth(rest, maxWidth)];
}

export function computeDashboardXAxisLayout(
  labels: string[],
  containerWidth: number,
  containerHeight: number,
  minCategoryWidth = 64
): XAxisLayout {
  const count = Math.max(1, labels.length);
  const needsScroll = containerWidth > 0
    ? labels.length * minCategoryWidth > containerWidth
    : labels.length > 20;
  const minPlotWidth = needsScroll ? labels.length * minCategoryWidth : 0;
  const effectiveWidth = Math.max(containerWidth || count * minCategoryWidth, minPlotWidth);
  const slotWidth = Math.max(1, effectiveWidth - 65) / count;
  const maxLineWidth = Math.max(16, slotWidth - 8);

  const wrappedMap = new Map<string, string[]>();
  for (const lbl of labels) {
    wrappedMap.set(lbl, wrapAndTruncateToTwoLines(lbl, maxLineWidth));
  }

  const bottomMargin = 4;
  const maxLabelArea = containerHeight > 0 ? Math.floor(containerHeight * 0.25) : 38;
  const xAxisHeight = Math.max(20, Math.min(34, maxLabelArea - bottomMargin));

  return {
    needsScroll,
    minPlotWidth,
    rotate: false,
    xAxisHeight,
    bottomMargin,
    wrappedMap,
  };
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

