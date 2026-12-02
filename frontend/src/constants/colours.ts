export interface CategoryPalette {
  tile: string;
  header: string;
  accent: string;
}

export const CATEGORY_COLOURS: Record<string, CategoryPalette> = {
  'Beauty & Wellbeing': {
    tile: '#EEE9F6',
    header: '#D4C8EA',
    accent: '#7B5EA7',
  },
  'Personal Care': {
    tile: '#E3F2F4',
    header: '#BFE0E4',
    accent: '#1F8A96',
  },
  'Home Care': {
    tile: '#FAF0DA',
    header: '#F0D9A8',
    accent: '#B8791A',
  },
  'Foods': {
    tile: '#EAF4E3',
    header: '#CBE3BE',
    accent: '#4C8C3A',
  },
};

export const CATEGORY_FALLBACK_COLOURS: CategoryPalette[] = [
  { tile: '#E8EFFB', header: '#C9DAF6', accent: '#3B6EC4' },
  { tile: '#FCEAEF', header: '#F5C7D4', accent: '#B84468' },
  { tile: '#EAE8F7', header: '#CCC7EC', accent: '#6256B1' },
  { tile: '#E4F3EC', header: '#BFE2D2', accent: '#2A7E5B' },
  { tile: '#FBF0E6', header: '#F2D6BE', accent: '#B4652A' },
  { tile: '#EEF1F6', header: '#D2DAE6', accent: '#4E5D78' },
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
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`.toUpperCase();
}

export function darkenHex(hex: string, amountPct = 6): string {
  if (!hex.startsWith('#')) return hex;
  const { h, s, l } = hexToHsl(hex);
  return hslToHex(h, s, Math.max(0, l - amountPct));
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function getCategoryPalette(categoryName?: string, fallbackIndex = 0): CategoryPalette {
  if (categoryName && CATEGORY_COLOURS[categoryName]) {
    return CATEGORY_COLOURS[categoryName];
  }
  const idx = categoryName
    ? hashString(categoryName) % CATEGORY_FALLBACK_COLOURS.length
    : Math.abs(fallbackIndex) % CATEGORY_FALLBACK_COLOURS.length;
  return CATEGORY_FALLBACK_COLOURS[idx];
}

export function getCategoryBaseColour(categoryName?: string, fallbackIndex = 0): string {
  return getCategoryPalette(categoryName, fallbackIndex).accent;
}

export function getCategoryHeaderColour(categoryName?: string, fallbackIndex = 0): string {
  return getCategoryPalette(categoryName, fallbackIndex).header;
}

export function getCategoryTileColour(categoryName?: string, fallbackIndex = 0): string {
  return getCategoryPalette(categoryName, fallbackIndex).tile;
}
