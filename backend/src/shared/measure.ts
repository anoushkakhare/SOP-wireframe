/**
 * measure.ts – shared measure, unit-of-measure, and currency conversion helpers.
 * Used by both backend (aggregate, APIs) and frontend (static demo, formatting, overlays, exports).
 */

export type MeasureGroup = 'volume' | 'value';
export type VolumeUnit = 'cases' | 'units' | 'tons';
export type CurrencyCode = 'INR' | 'USD' | 'EUR';
export type MeasureKey = 'cases' | 'units' | 'tons' | 'value';

export const VOLUME_UNITS: readonly VolumeUnit[] = ['cases', 'units', 'tons'];
export const CURRENCY_CODES: readonly CurrencyCode[] = ['INR', 'USD', 'EUR'];

export const DEFAULT_MEASURE: MeasureKey = 'units';
export const DEFAULT_CURRENCY: CurrencyCode = 'INR';

/**
 * Fixed demo FX rates relative to INR (base currency).
 * TODO: Replace fixed DEMO_FX_RATES with a real rate-by-period table.
 */
export const DEMO_FX_RATES: Record<CurrencyCode, number> = {
  INR: 1,
  USD: 0.012,
  EUR: 0.011,
};

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
};

export const DEFAULT_UNITS_PER_CASE = 12;
export const DEFAULT_KG_PER_UNIT = 0.5;
export const DEFAULT_UNIT_PRICE = 100;

export function normalizeMeasure(measure?: string): MeasureKey {
  if (!measure) return DEFAULT_MEASURE;
  const m = measure.toLowerCase().trim();
  if (m === 'cases') return 'cases';
  if (m === 'tons' || m === 'tonnes' || m === 'mt') return 'tons';
  if (m === 'value' || m === 'revenue') return 'value';
  return 'units';
}

export function normalizeCurrency(currency?: string): CurrencyCode {
  if (!currency) return DEFAULT_CURRENCY;
  const c = currency.toUpperCase().trim();
  if (c === 'USD' || c === '$') return 'USD';
  if (c === 'EUR' || c === '€') return 'EUR';
  return 'INR';
}

export function getMeasureGroup(measure?: string): MeasureGroup {
  return normalizeMeasure(measure) === 'value' ? 'value' : 'volume';
}

export function getCurrencySymbol(currency?: string): string {
  return CURRENCY_SYMBOLS[normalizeCurrency(currency)];
}

export function getFxRate(currency?: string): number {
  return DEMO_FX_RATES[normalizeCurrency(currency)];
}

export interface MeasureConversionOpts {
  unitsPerCase?: number;
  kgPerUnit?: number;
  price?: number;
  currency?: string;
}

export function convertFromBaseUnits(
  baseUnits: number,
  measure?: string,
  opts: MeasureConversionOpts = {}
): number {
  const m = normalizeMeasure(measure);
  if (m === 'cases') {
    const upc = opts.unitsPerCase && opts.unitsPerCase > 0 ? opts.unitsPerCase : DEFAULT_UNITS_PER_CASE;
    return baseUnits / upc;
  }
  if (m === 'tons') {
    const kg = opts.kgPerUnit && opts.kgPerUnit > 0 ? opts.kgPerUnit : DEFAULT_KG_PER_UNIT;
    return (baseUnits * kg) / 1000;
  }
  if (m === 'value') {
    const price = opts.price && opts.price > 0 ? opts.price : DEFAULT_UNIT_PRICE;
    return baseUnits * price * getFxRate(opts.currency);
  }
  return baseUnits;
}

export function convertToBaseUnits(
  measureValue: number,
  measure?: string,
  opts: MeasureConversionOpts = {}
): number {
  const m = normalizeMeasure(measure);
  if (m === 'cases') {
    const upc = opts.unitsPerCase && opts.unitsPerCase > 0 ? opts.unitsPerCase : DEFAULT_UNITS_PER_CASE;
    return measureValue * upc;
  }
  if (m === 'tons') {
    const kg = opts.kgPerUnit && opts.kgPerUnit > 0 ? opts.kgPerUnit : DEFAULT_KG_PER_UNIT;
    return (measureValue * 1000) / kg;
  }
  if (m === 'value') {
    const price = opts.price && opts.price > 0 ? opts.price : DEFAULT_UNIT_PRICE;
    const rate = getFxRate(opts.currency);
    return measureValue / (price * rate);
  }
  return measureValue;
}

