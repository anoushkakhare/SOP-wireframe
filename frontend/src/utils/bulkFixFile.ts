import { DataValidationData } from '../types';

export type ValidationTabKey = 'mapping' | 'nulls' | 'missing';

export interface BulkFixUpdateItem {
  id: string;
  correctedValue: string;
}

export interface BulkFixParseResult {
  valid: boolean;
  headerError?: string;
  updates: BulkFixUpdateItem[];
  skippedCount: number;
  errors: string[];
}

const TAB_COLUMNS: Record<ValidationTabKey, string[]> = {
  mapping: [
    'Transaction Code',
    'Description',
    'Period',
    'Value',
    'Suggested Master',
    'Corrected value',
  ],
  nulls: ['Column', 'Row / Feed Location', 'Expected Format', 'Corrected value'],
  missing: ['Feed', 'Description', 'Corrected value'],
};

const TAB_FILENAMES: Record<ValidationTabKey, string> = {
  mapping: 'mapping-gaps-template.csv',
  nulls: 'blank-null-values-template.csv',
  missing: 'missing-columns-rows-template.csv',
};

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function serializeCsv(headers: string[], rows: string[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  return lines.join('\r\n');
}

export function buildBulkFixTemplate(
  tab: ValidationTabKey,
  validation: DataValidationData
): { filename: string; csv: string; rowCount: number } {
  const headers = TAB_COLUMNS[tab];
  let rows: string[][] = [];

  if (tab === 'mapping') {
    rows = validation.mappingGaps.rows
      .filter((r) => !r.fixed)
      .map((r) => [
        r.transactionCode,
        r.description,
        r.period,
        String(r.value),
        r.suggestedMaster,
        '',
      ]);
  } else if (tab === 'nulls') {
    rows = validation.nullValues.rows
      .filter((r) => !r.fixed)
      .map((r) => [r.column, r.row, r.expected, '']);
  } else {
    rows = validation.missingItems.rows
      .filter((r) => !r.fixed)
      .map((r) => [r.feedName, r.description, '']);
  }

  return {
    filename: TAB_FILENAMES[tab],
    csv: serializeCsv(headers, rows),
    rowCount: rows.length,
  };
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseCsvText(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentCell);
        currentCell = '';
      } else if (ch === '\r') {
        if (text[i + 1] === '\n') i++;
        currentRow.push(currentCell);
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else if (ch === '\n') {
        currentRow.push(currentCell);
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function colRefToIndex(ref: string): number {
  const lettersMatch = /^([A-Za-z]+)/.exec(ref);
  if (!lettersMatch) return -1;
  const letters = lettersMatch[1].toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return col - 1;
}

async function decompressZipEntry(
  data: Uint8Array,
  method: number
): Promise<string> {
  if (method === 0) {
    return new TextDecoder('utf-8').decode(data);
  }
  if (method === 8) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('XLSX decompression is not supported in this browser');
    }
    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    const stream = new Blob([copy])
      .stream()
      .pipeThrough(new DecompressionStream('deflate-raw'));
    return await new Response(stream).text();
  }
  throw new Error(`Unsupported ZIP compression method: ${method}`);
}

function extractZipEntriesMeta(bytes: Uint8Array): Map<
  string,
  { compressionMethod: number; compressedSize: number; localHeaderOffset: number }
> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const minStart = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;

  for (let i = bytes.length - 22; i >= minStart; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid XLSX file (missing ZIP central directory)');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let pos = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');
  const entries = new Map<
    string,
    { compressionMethod: number; compressedSize: number; localHeaderOffset: number }
  >();

  for (let idx = 0; idx < totalEntries && pos + 46 <= bytes.length; idx++) {
    if (view.getUint32(pos, true) !== 0x02014b50) break;
    const compressionMethod = view.getUint16(pos + 10, true);
    const compressedSize = view.getUint32(pos + 20, true);
    const fileNameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);
    const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + fileNameLen));

    entries.set(name, { compressionMethod, compressedSize, localHeaderOffset });
    pos += 46 + fileNameLen + extraLen + commentLen;
  }

  return entries;
}

async function readZipEntryText(
  bytes: Uint8Array,
  meta: { compressionMethod: number; compressedSize: number; localHeaderOffset: number }
): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const offset = meta.localHeaderOffset;
  if (view.getUint32(offset, true) !== 0x04034b50) {
    throw new Error('Corrupted XLSX ZIP entry');
  }
  const fileNameLen = view.getUint16(offset + 26, true);
  const extraLen = view.getUint16(offset + 28, true);
  const dataStart = offset + 30 + fileNameLen + extraLen;
  const compressed = bytes.subarray(dataStart, dataStart + meta.compressedSize);
  return decompressZipEntry(compressed, meta.compressionMethod);
}

export async function parseXlsxBuffer(buffer: ArrayBuffer): Promise<string[][]> {
  const bytes = new Uint8Array(buffer);
  const entries = extractZipEntriesMeta(bytes);
  const parser = new DOMParser();

  // 1. Shared strings (optional)
  const sharedStrings: string[] = [];
  const sstMeta = entries.get('xl/sharedStrings.xml');
  if (sstMeta) {
    const sstXml = await readZipEntryText(bytes, sstMeta);
    const sstDoc = parser.parseFromString(sstXml, 'application/xml');
    const siNodes = Array.from(sstDoc.getElementsByTagName('si'));
    for (const si of siNodes) {
      const tNodes = Array.from(si.getElementsByTagName('t'));
      sharedStrings.push(tNodes.map((t) => t.textContent || '').join(''));
    }
  }

  // 2. Resolve first worksheet path
  let sheetPath = 'xl/worksheets/sheet1.xml';
  const wbMeta = entries.get('xl/workbook.xml');
  const relsMeta = entries.get('xl/_rels/workbook.xml.rels');
  if (wbMeta && relsMeta) {
    const [wbXml, relsXml] = await Promise.all([
      readZipEntryText(bytes, wbMeta),
      readZipEntryText(bytes, relsMeta),
    ]);
    const wbDoc = parser.parseFromString(wbXml, 'application/xml');
    const relsDoc = parser.parseFromString(relsXml, 'application/xml');
    const firstSheet = wbDoc.getElementsByTagName('sheet')[0];
    const rId =
      firstSheet?.getAttribute('r:id') ||
      firstSheet?.getAttributeNS(
        'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
        'id'
      );
    if (rId) {
      const relNodes = Array.from(relsDoc.getElementsByTagName('Relationship'));
      const rel = relNodes.find((r) => r.getAttribute('Id') === rId);
      const target = rel?.getAttribute('Target');
      if (target) {
        sheetPath = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`;
      }
    }
  }

  let sheetMeta = entries.get(sheetPath);
  if (!sheetMeta) {
    const fallbackKey = Array.from(entries.keys()).find((k) =>
      /^xl\/worksheets\/sheet\d+\.xml$/i.test(k)
    );
    if (fallbackKey) sheetMeta = entries.get(fallbackKey);
  }
  if (!sheetMeta) {
    throw new Error('No worksheet found in XLSX file');
  }

  const sheetXml = await readZipEntryText(bytes, sheetMeta);
  const sheetDoc = parser.parseFromString(sheetXml, 'application/xml');
  const rowNodes = Array.from(sheetDoc.getElementsByTagName('row'));
  const matrix: string[][] = [];

  for (const rowNode of rowNodes) {
    const rowValues: string[] = [];
    const cellNodes = Array.from(rowNode.getElementsByTagName('c'));
    let seqCol = 0;

    for (const cell of cellNodes) {
      const ref = cell.getAttribute('r') || '';
      const parsedIdx = ref ? colRefToIndex(ref) : -1;
      const colIdx = parsedIdx >= 0 ? parsedIdx : seqCol;
      seqCol = colIdx + 1;

      while (rowValues.length <= colIdx) {
        rowValues.push('');
      }

      const cellType = cell.getAttribute('t');
      let value = '';
      if (cellType === 's') {
        const vNode = cell.getElementsByTagName('v')[0];
        const idx = Number(vNode?.textContent ?? -1);
        value = idx >= 0 && idx < sharedStrings.length ? sharedStrings[idx] : '';
      } else if (cellType === 'inlineStr') {
        const tNodes = Array.from(cell.getElementsByTagName('t'));
        value = tNodes.map((t) => t.textContent || '').join('');
      } else if (cellType === 'b') {
        const vNode = cell.getElementsByTagName('v')[0];
        value = vNode?.textContent === '1' ? 'TRUE' : 'FALSE';
      } else {
        const vNode = cell.getElementsByTagName('v')[0];
        value = vNode?.textContent ?? '';
      }

      rowValues[colIdx] = value;
    }

    if (rowValues.some((c) => c.trim() !== '')) {
      matrix.push(rowValues);
    }
  }

  return matrix;
}

export async function parseSpreadsheetFile(file: File): Promise<string[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv')) {
    const text = await file.text();
    return parseCsvText(text);
  }
  if (name.endsWith('.xlsx')) {
    const buffer = await file.arrayBuffer();
    return parseXlsxBuffer(buffer);
  }
  throw new Error('Unsupported file format. Please upload a .csv or .xlsx file.');
}

function validateNullReplacementValue(corrected: string, expected: string): string | null {
  const lower = corrected.toLowerCase();
  if (lower === 'zero' || lower === 'mean' || lower === 'median' || lower === 'mode') {
    return null;
  }

  const expLower = expected.toLowerCase();
  if (
    expLower.includes('numeric') ||
    expLower.includes('integer') ||
    expLower.includes('number')
  ) {
    const cleaned = corrected.replace(/[₹£$,\s]/g, '');
    const num = Number(cleaned);
    if (!cleaned || Number.isNaN(num)) {
      return `expected numeric value for "${expected}"`;
    }
    if (expLower.includes('> 0') && num <= 0) {
      return `value must be > 0 for "${expected}"`;
    }
    if (expLower.includes('integer') && !Number.isInteger(num)) {
      return `value must be an integer for "${expected}"`;
    }
    if (expLower.includes('non-negative') && num < 0) {
      return `value must be non-negative for "${expected}"`;
    }
  } else if (expLower.includes('iso-4217') || expLower.includes('3-letter')) {
    if (!/^[A-Za-z]{3}$/.test(corrected.trim())) {
      return `expected 3-letter ISO code for "${expected}"`;
    }
  }

  return null;
}

export function validateAndMatchBulkFixRows(
  tab: ValidationTabKey,
  matrix: string[][],
  validation: DataValidationData
): BulkFixParseResult {
  if (matrix.length === 0) {
    return {
      valid: false,
      headerError: 'The uploaded file is empty.',
      updates: [],
      skippedCount: 0,
      errors: [],
    };
  }

  const rawHeaders = matrix[0].map((h) => h.trim().toLowerCase());
  const expectedHeaders = TAB_COLUMNS[tab];
  const headerIndexMap = new Map<string, number>();

  for (const expectedCol of expectedHeaders) {
    const idx = rawHeaders.indexOf(expectedCol.toLowerCase());
    if (idx === -1) {
      const missing = expectedHeaders.filter(
        (col) => !rawHeaders.includes(col.toLowerCase())
      );
      return {
        valid: false,
        headerError: `Invalid columns. Missing: ${missing.join(', ')}`,
        updates: [],
        skippedCount: 0,
        errors: [],
      };
    }
    headerIndexMap.set(expectedCol, idx);
  }

  const correctedIdx = headerIndexMap.get('Corrected value')!;
  const updates: BulkFixUpdateItem[] = [];
  const errors: string[] = [];
  let skippedCount = 0;
  const seenRowIds = new Set<string>();

  for (let i = 1; i < matrix.length; i++) {
    const row = matrix[i];
    if (!row.some((cell) => cell.trim() !== '')) continue;

    const rowNum = i + 1; // 1-indexed spreadsheet row (header is Row 1)
    const correctedVal = (row[correctedIdx] ?? '').trim();

    if (tab === 'mapping') {
      const code = (row[headerIndexMap.get('Transaction Code')!] ?? '').trim();
      if (!code) {
        errors.push(`Row ${rowNum}: missing Transaction Code`);
        continue;
      }
      const match = validation.mappingGaps.rows.find(
        (r) => r.transactionCode.trim().toLowerCase() === code.toLowerCase()
      );
      if (!match) {
        errors.push(`Row ${rowNum}: unknown Transaction Code "${code}"`);
        continue;
      }
      if (seenRowIds.has(match.id)) {
        errors.push(`Row ${rowNum}: duplicate Transaction Code "${code}"`);
        continue;
      }
      seenRowIds.add(match.id);
      if (!correctedVal || match.fixed) {
        skippedCount++;
        continue;
      }
      updates.push({ id: match.id, correctedValue: correctedVal });
    } else if (tab === 'nulls') {
      const colName = (row[headerIndexMap.get('Column')!] ?? '').trim();
      const rowLoc = (row[headerIndexMap.get('Row / Feed Location')!] ?? '').trim();
      if (!colName || !rowLoc) {
        errors.push(`Row ${rowNum}: missing Column or Row / Feed Location`);
        continue;
      }
      const match = validation.nullValues.rows.find(
        (r) =>
          r.column.trim().toLowerCase() === colName.toLowerCase() &&
          r.row.trim().toLowerCase() === rowLoc.toLowerCase()
      );
      if (!match) {
        errors.push(`Row ${rowNum}: unknown record "${colName} / ${rowLoc}"`);
        continue;
      }
      if (seenRowIds.has(match.id)) {
        errors.push(`Row ${rowNum}: duplicate record "${colName}"`);
        continue;
      }
      seenRowIds.add(match.id);
      if (!correctedVal || match.fixed) {
        skippedCount++;
        continue;
      }
      const valError = validateNullReplacementValue(correctedVal, match.expected);
      if (valError) {
        errors.push(`Row ${rowNum}: ${valError}`);
        continue;
      }
      updates.push({ id: match.id, correctedValue: correctedVal });
    } else {
      const feedName = (row[headerIndexMap.get('Feed')!] ?? '').trim();
      const desc = (row[headerIndexMap.get('Description')!] ?? '').trim();
      if (!feedName || !desc) {
        errors.push(`Row ${rowNum}: missing Feed or Description`);
        continue;
      }
      const match = validation.missingItems.rows.find(
        (r) =>
          r.feedName.trim().toLowerCase() === feedName.toLowerCase() &&
          r.description.trim().toLowerCase() === desc.toLowerCase()
      );
      if (!match) {
        errors.push(`Row ${rowNum}: unknown exception for "${feedName}"`);
        continue;
      }
      if (seenRowIds.has(match.id)) {
        errors.push(`Row ${rowNum}: duplicate exception "${feedName}"`);
        continue;
      }
      seenRowIds.add(match.id);
      if (!correctedVal || match.fixed) {
        skippedCount++;
        continue;
      }
      updates.push({ id: match.id, correctedValue: correctedVal });
    }
  }

  return {
    valid: true,
    updates,
    skippedCount,
    errors,
  };
}
