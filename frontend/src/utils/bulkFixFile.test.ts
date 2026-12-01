import { describe, it, expect } from 'vitest';
import {
  buildBulkFixTemplate,
  parseCsvText,
  serializeCsv,
  validateAndMatchBulkFixRows,
} from './bulkFixFile';
import { DataValidationData } from '../types';

const sampleValidation: DataValidationData = {
  mappingGaps: {
    count: 25,
    rows: [
      {
        id: 'mg-1',
        transactionCode: 'TX-SKU-99210',
        description: 'Dove Deep Moisture Body Wash 250ml Promo',
        period: '2026-10',
        value: 182500,
        suggestedMaster: 'SKU-DOVE-001 (Dove Deep Moisture 250ml)',
        fixed: false,
      },
      {
        id: 'mg-2',
        transactionCode: 'TX-SKU-99412',
        description: 'Sunsilk Black Shine Shampoo 350ml Bundle',
        period: '2026-10',
        value: 94200,
        suggestedMaster: 'SKU-SUN-004 (Sunsilk Black Shine 350ml)',
        fixed: true,
      },
    ],
  },
  nullValues: {
    count: 5,
    rows: [
      {
        id: 'nv-1',
        column: 'Base Unit Price',
        row: 'Row #1,042 (SAP/BW Actuals)',
        expected: 'Numeric currency > 0',
        fixed: false,
      },
      {
        id: 'nv-2',
        column: 'Currency Code',
        row: 'Row #5,920 (Price Master)',
        expected: 'ISO-4217 3-letter code',
        fixed: false,
      },
    ],
  },
  missingItems: {
    count: 2,
    rows: [
      {
        id: 'mi-1',
        feedId: '4',
        feedName: 'Actuals (SAP/BW)',
        description: 'Missing column: channel_discount_pct in October ingestion feed',
        fixed: false,
      },
      {
        id: 'mi-2',
        feedId: '5',
        feedName: 'Forecast & Planning',
        description: "Missing rows: 4,200 forecast units for APG 'Quick Commerce'",
        fixed: false,
      },
    ],
  },
};

describe('Bulk Fix CSV & Validation Helpers', () => {
  it('builds CSV templates with existing columns plus blank Corrected value for each tab', () => {
    const mg = buildBulkFixTemplate('mapping', sampleValidation);
    expect(mg.rowCount).toBe(1);
    const mgRows = parseCsvText(mg.csv);
    expect(mgRows[0]).toEqual([
      'Transaction Code',
      'Description',
      'Period',
      'Value',
      'Suggested Master',
      'Corrected value',
    ]);
    expect(mgRows[1][0]).toBe('TX-SKU-99210');
    expect(mgRows[1][5]).toBe('');

    const nv = buildBulkFixTemplate('nulls', sampleValidation);
    expect(nv.rowCount).toBe(2);
    const nvRows = parseCsvText(nv.csv);
    expect(nvRows[0]).toEqual([
      'Column',
      'Row / Feed Location',
      'Expected Format',
      'Corrected value',
    ]);
    expect(nvRows[1][1]).toBe('Row #1,042 (SAP/BW Actuals)');

    const mi = buildBulkFixTemplate('missing', sampleValidation);
    expect(mi.rowCount).toBe(2);
    const miRows = parseCsvText(mi.csv);
    expect(miRows[0]).toEqual(['Feed', 'Description', 'Corrected value']);
    expect(miRows[2][0]).toBe('Forecast & Planning');
  });

  it('rejects files with missing template columns', () => {
    const csv = serializeCsv(['Transaction Code', 'Description'], [['TX-SKU-99210', 'Test']]);
    const res = validateAndMatchBulkFixRows('mapping', parseCsvText(csv), sampleValidation);
    expect(res.valid).toBe(false);
    expect(res.headerError).toContain('Missing:');
  });

  it('validates mapping gaps rows, counts fixed/skipped/errors with row numbers', () => {
    const csv = serializeCsv(
      ['Transaction Code', 'Description', 'Period', 'Value', 'Suggested Master', 'Corrected value'],
      [
        ['TX-SKU-99210', 'Dove', '2026-10', '182500', 'SKU-DOVE-001', 'SKU-DOVE-001'],
        ['TX-SKU-99412', 'Sunsilk', '2026-10', '94200', 'SKU-SUN-004', 'SKU-SUN-004'], // already fixed -> skipped
        ['TX-UNKNOWN', 'Bad', '2026-10', '100', 'None', 'SKU-X'], // Row 4 error
      ]
    );
    const res = validateAndMatchBulkFixRows('mapping', parseCsvText(csv), sampleValidation);
    expect(res.valid).toBe(true);
    expect(res.updates).toEqual([{ id: 'mg-1', correctedValue: 'SKU-DOVE-001' }]);
    expect(res.skippedCount).toBe(1);
    expect(res.errors.length).toBe(1);
    expect(res.errors[0]).toContain('Row 4');
  });

  it('validates null values format constraints and missing items', () => {
    const nvCsv = serializeCsv(
      ['Column', 'Row / Feed Location', 'Expected Format', 'Corrected value'],
      [
        ['Base Unit Price', 'Row #1,042 (SAP/BW Actuals)', 'Numeric currency > 0', '-10'], // Row 2 error
        ['Currency Code', 'Row #5,920 (Price Master)', 'ISO-4217 3-letter code', 'GBP'],
      ]
    );
    const nvRes = validateAndMatchBulkFixRows('nulls', parseCsvText(nvCsv), sampleValidation);
    expect(nvRes.valid).toBe(true);
    expect(nvRes.updates).toEqual([{ id: 'nv-2', correctedValue: 'GBP' }]);
    expect(nvRes.errors.length).toBe(1);
    expect(nvRes.errors[0]).toContain('Row 2');

    const miCsv = serializeCsv(
      ['Feed', 'Description', 'Corrected value'],
      [
        ['Actuals (SAP/BW)', 'Missing column: channel_discount_pct in October ingestion feed', ''], // skipped
        ['Forecast & Planning', "Missing rows: 4,200 forecast units for APG 'Quick Commerce'", 'Backfilled'],
      ]
    );
    const miRes = validateAndMatchBulkFixRows('missing', parseCsvText(miCsv), sampleValidation);
    expect(miRes.valid).toBe(true);
    expect(miRes.skippedCount).toBe(1);
    expect(miRes.updates).toEqual([{ id: 'mi-2', correctedValue: 'Backfilled' }]);
    expect(miRes.errors).toEqual([]);
  });
});
