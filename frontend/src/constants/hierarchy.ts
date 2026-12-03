// Single source of truth for 5-level product hierarchy
export interface HierarchyLevel {
  id: number;
  label: string;
  color: string;
}

export const LEVELS: HierarchyLevel[] = [
  { id: 1, label: 'Category',       color: '#0F0E9A' },
  { id: 2, label: 'S&OP group',     color: '#3F6FD8' },
  { id: 3, label: 'Brand',          color: '#1B8A7A' },
  { id: 4, label: 'Forecast group', color: '#B7791F' },
  { id: 5, label: 'Forecast unit',  color: '#8B5CB8' },
];

export const LEVEL_MAP: Record<number, HierarchyLevel> = Object.fromEntries(
  LEVELS.map((l) => [l.id, l])
);

export const APG_OPTIONS = [
  'Modern Trade',
  'General Trade',
  'E-commerce',
  'Quick Commerce',
] as const;

export type Apg = typeof APG_OPTIONS[number];

export const APG_DISPLAY_ORDER = [
  'Modern trade',
  'General trade',
  'E-commerce',
  'Quick commerce',
] as const;

export const APG_COLORS: Record<string, string> = {
  'Modern trade':   'var(--color-cg-1)',
  'General trade':  'var(--color-cg-2)',
  'E-commerce':     'var(--color-cg-3)',
  'Quick commerce': 'var(--color-cg-4)',
  'Modern Trade':   'var(--color-cg-1)',
  'General Trade':  'var(--color-cg-2)',
  'Quick Commerce': 'var(--color-cg-4)',
};

export const APG_COLOR_FALLBACK = 'var(--color-cg-5)';

export const APG_NORM_MAP: Record<string, string> = {
  'Modern Trade':   'Modern trade',
  'General Trade':  'General trade',
  'E-commerce':     'E-commerce',
  'Quick Commerce': 'Quick commerce',
  'Modern trade':   'Modern trade',
  'General trade':  'General trade',
  'Quick commerce': 'Quick commerce',
};

