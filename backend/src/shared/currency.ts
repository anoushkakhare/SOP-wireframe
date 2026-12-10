export const CURRENCY_SYMBOL = '₹';
export const CURRENCY_CODE = 'INR';

export interface FormatCurrencyOptions {
  compact?: boolean;
  isNeutral?: boolean;
  withSign?: boolean;
  decimals?: number;
}

/**
 * Formats a numeric value in INR (₹) using Indian digit grouping (en-IN),
 * or compact K / M / Cr notation when `compact: true` is passed.
 */
export function formatCurrency(
  value: number | null | undefined,
  options: FormatCurrencyOptions = {}
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '–';

  const { compact = false, isNeutral = true, withSign = !isNeutral, decimals } = options;

  if (value === 0) return `${CURRENCY_SYMBOL}0`;

  const sign = value > 0 ? (withSign && !isNeutral ? '+' : '') : '-';
  const abs = Math.abs(value);

  if (compact) {
    if (abs >= 10_000_000) {
      const num = abs / 10_000_000;
      const formatted =
        decimals !== undefined
          ? num.toFixed(decimals)
          : num % 1 === 0
            ? num.toFixed(0)
            : num.toFixed(2).replace(/0$/, '').replace(/\.0$/, '');
      return `${sign}${CURRENCY_SYMBOL}${formatted}Cr`;
    }
    if (abs >= 1_000_000) {
      const num = abs / 1_000_000;
      const formatted =
        decimals !== undefined
          ? num.toFixed(decimals)
          : num % 1 === 0
            ? num.toFixed(0)
            : num.toFixed(2).replace(/0$/, '').replace(/\.0$/, '');
      return `${sign}${CURRENCY_SYMBOL}${formatted}M`;
    }
    if (abs >= 1_000) {
      const num = abs / 1_000;
      const formatted =
        decimals !== undefined
          ? num.toFixed(decimals)
          : num % 1 === 0
            ? Math.round(num).toString()
            : num.toFixed(1).replace(/\.0$/, '');
      return `${sign}${CURRENCY_SYMBOL}${formatted}K`;
    }
  }

  const maxFractionDigits = decimals !== undefined ? decimals : 0;
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: decimals !== undefined ? decimals : 0,
    maximumFractionDigits: maxFractionDigits,
  });
  return `${sign}${CURRENCY_SYMBOL}${formatted}`;
}
