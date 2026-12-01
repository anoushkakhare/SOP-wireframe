export type ForecastLineSeriesId =
  | 'actualsPY2'
  | 'actualsPY1'
  | 'af'
  | 'selected'
  | 'cd'
  | 'totalAhead';

export type BuildupBarId =
  | 'selected'
  | 'totalAssumptions'
  | 'mixedBrand'
  | 'specialPack';

export type TableLineKey =
  | 'selected'
  | 'totalAssumptions'
  | 'totalAhead'
  | 'specialPack'
  | 'mixedBrand'
  | 'af'
  | 'actualsPY1'
  | 'actualsPY2'
  | 'growthCur'
  | 'growthPY';

export interface ForecastLineSeriesDef {
  id: ForecastLineSeriesId;
  label: string;
  kind: 'actual' | 'forecast';
  defaultVisible: boolean;
}

export interface BuildupBarDef {
  id: BuildupBarId;
  label: string;
}

export interface TableLineDef {
  id: TableLineKey;
  label: string;
  kind: 'actual' | 'forecast' | 'growth';
}

export const FORECAST_LINE_SERIES_CONFIG: readonly ForecastLineSeriesDef[] = [
  { id: 'actualsPY2', label: 'Actuals, 2 years prior', kind: 'actual', defaultVisible: false },
  { id: 'actualsPY1', label: 'Actuals, prior year', kind: 'actual', defaultVisible: true },
  { id: 'af', label: 'Actuals + forecast', kind: 'actual', defaultVisible: true },
  { id: 'selected', label: 'Selected forecast', kind: 'forecast', defaultVisible: true },
  { id: 'cd', label: 'CD forecast / actuals', kind: 'forecast', defaultVisible: false },
  { id: 'totalAhead', label: 'Total ahead forecast', kind: 'forecast', defaultVisible: true },
];

export const BUILDUP_BAR_CONFIG: readonly BuildupBarDef[] = [
  { id: 'selected', label: 'Selected forecast' },
  { id: 'totalAssumptions', label: 'Total assumptions' },
  { id: 'mixedBrand', label: 'Mixed brand' },
  { id: 'specialPack', label: 'Special pack' },
];

export const TABLE_LINE_ROWS_CONFIG: readonly TableLineDef[] = [
  { id: 'selected', label: 'Selected forecast', kind: 'forecast' },
  { id: 'totalAssumptions', label: 'Total assumptions', kind: 'forecast' },
  { id: 'totalAhead', label: 'Total ahead forecast', kind: 'forecast' },
  { id: 'specialPack', label: 'Special pack', kind: 'forecast' },
  { id: 'mixedBrand', label: 'Mixed brand', kind: 'forecast' },
  { id: 'af', label: 'Actuals + forecast', kind: 'actual' },
  { id: 'actualsPY1', label: 'Actuals, prior year', kind: 'actual' },
  { id: 'actualsPY2', label: 'Actuals, 2 years prior', kind: 'actual' },
  { id: 'growthCur', label: 'Growth (Cur vs PY)', kind: 'growth' },
  { id: 'growthPY', label: 'Growth (PY vs PY2)', kind: 'growth' },
];
