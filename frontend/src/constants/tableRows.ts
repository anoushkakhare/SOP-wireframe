export type RowDefId =
  | 'opportunity'
  | 'selected'
  | 'risk'
  | 'totalAssumptions'
  | 'totalAhead'
  | 'specialPack'
  | 'mixedBrand'
  | 'af'
  | 'actualsPY2'
  | 'actualsPY1'
  | 'growthCur'
  | 'growthPY';

export interface RowDef {
  id: RowDefId;
  defaultLabel: string;
  editable: boolean;
  bold: boolean;
  format: 'signed' | 'number' | 'percent';
  forecastOnly?: boolean;
  indented?: boolean;
}

export const ROW_DEFS: readonly RowDef[] = [
  { id: 'opportunity', defaultLabel: 'Opportunity', editable: true, bold: false, format: 'signed', forecastOnly: true },
  { id: 'selected', defaultLabel: 'Selected forecast', editable: true, bold: false, format: 'number', forecastOnly: true },
  { id: 'risk', defaultLabel: 'Risk', editable: true, bold: false, format: 'signed', forecastOnly: true },
  { id: 'totalAssumptions', defaultLabel: 'Total assumptions', editable: false, bold: false, format: 'number', forecastOnly: true },
  { id: 'totalAhead', defaultLabel: 'Total header forecast', editable: false, bold: false, format: 'number', forecastOnly: true },
  { id: 'specialPack', defaultLabel: 'Special pack', editable: false, bold: false, format: 'number', forecastOnly: true },
  { id: 'mixedBrand', defaultLabel: 'Mixed brand', editable: false, bold: false, format: 'number', forecastOnly: true },
  { id: 'af', defaultLabel: 'Actuals + forecast', editable: false, bold: true, format: 'number' },
  { id: 'actualsPY2', defaultLabel: 'Actuals, 2 years prior', editable: false, bold: false, format: 'number', indented: true },
  { id: 'actualsPY1', defaultLabel: 'Actuals, prior year', editable: false, bold: false, format: 'number', indented: true },
  { id: 'growthCur', defaultLabel: 'A+F growth vs prior year', editable: false, bold: false, format: 'percent', indented: true },
  { id: 'growthPY', defaultLabel: 'Prior-year A+F growth vs 2 years prior', editable: false, bold: false, format: 'percent', indented: true },
];
