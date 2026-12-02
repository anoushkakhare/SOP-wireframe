export const CATEGORY_COLOURS: Record<string, string> = {
  'Beauty & Wellbeing': '#8E44AD',
  'Personal Care': '#0E7C86',
  'Home Care': '#C27C0E',
  'Foods': '#4C9F38',
};

export const CATEGORY_FALLBACK_COLOURS: string[] = [
  '#2563EB',
  '#D97706',
  '#DB2777',
  '#059669',
  '#7C3AED',
  '#DC2626',
];

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h, s: s * 100, l: l * 100 };
}

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) => lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function getCategoryBaseColour(categoryName?: string, fallbackIndex = 0): string {
  if (categoryName && CATEGORY_COLOURS[categoryName]) {
    return CATEGORY_COLOURS[categoryName];
  }
  const idx = categoryName
    ? hashString(categoryName) % CATEGORY_FALLBACK_COLOURS.length
    : Math.abs(fallbackIndex) % CATEGORY_FALLBACK_COLOURS.length;
  return CATEGORY_FALLBACK_COLOURS[idx];
}

export function getCategoryHeaderColour(categoryName?: string, fallbackIndex = 0): string {
  const baseHex = getCategoryBaseColour(categoryName, fallbackIndex);
  const { h, s } = hexToHsl(baseHex);
  return hslToHex(h, s, 20);
}

export function getCategoryTileSteps(categoryName?: string, fallbackIndex = 0): [string, string, string] {
  const baseHex = getCategoryBaseColour(categoryName, fallbackIndex);
  const { h, s } = hexToHsl(baseHex);
  return [
    hslToHex(h, s, 26),
    hslToHex(h, s, 74),
    hslToHex(h, s, 86),
  ];
}
