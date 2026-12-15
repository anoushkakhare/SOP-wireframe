import {
  filterComboPacks,
  filterMasterDataRecords,
  MasterDataHeaderFilters,
  MasterDataLocalFilters,
  MasterDataRecord,
  MasterDataTabId,
  ProductHierarchyIndex,
} from '@shared/masterData';
import { labels } from '../constants/labels';
import type { MasterDataSectionId } from '../pages/masterData/sections';
import type { ComboPack } from '../types';
import { formatIsoDate, sanitizeFilePart } from './exportContext';

export type MasterDataExportScope = 'tab' | 'section' | 'all';

export interface MasterDataExportInput {
  scope: MasterDataExportScope;
  activeSectionId: MasterDataSectionId;
  activeCatalogTab: MasterDataTabId;
  records: MasterDataRecord[];
  combos: ComboPack[];
  isComboPacksChecked: boolean;
  headerFilters: MasterDataHeaderFilters;
  localFilters: MasterDataLocalFilters;
  hierarchyIndex: ProductHierarchyIndex;
  now?: Date;
}

export interface MasterDataExportCounts {
  currentTab: number;
  currentSection: number;
  all: number;
}

type CellValue = string | number | Date;

interface SheetSpec {
  sheetName: string;
  headers: string[];
  rows: CellValue[][];
  dateCols?: Array<{ col: number; format: string }>;
  numberCols?: Array<{ col: number; format: string }>;
}

const CATALOG_TABS: MasterDataTabId[] = [
  'new_products',
  'transitions',
  'product_changes',
  'end_of_life',
];

const ALL_RECORD_TABS: MasterDataTabId[] = [
  ...CATALOG_TABS,
  'customer_planning',
  'uom',
  'list_price',
];

function parseMasterDataDate(value?: string | null): Date | string {
  if (!value) return '';
  const fullMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (fullMatch) {
    return new Date(Number(fullMatch[1]), Number(fullMatch[2]) - 1, Number(fullMatch[3]));
  }
  const monthMatch = /^(\d{4})-(\d{2})$/.exec(value.trim());
  if (monthMatch) {
    return new Date(Number(monthMatch[1]), Number(monthMatch[2]) - 1, 1);
  }
  return value;
}

function getSectionTabs(sectionId: MasterDataSectionId): Array<MasterDataTabId | 'packs'> {
  switch (sectionId) {
    case 'catalog':
      return CATALOG_TABS;
    case 'packs':
      return ['packs'];
    case 'customer':
      return ['customer_planning'];
    case 'uom':
      return ['uom'];
    case 'list_price':
      return ['list_price'];
  }
}

function getActiveTabKey(
  activeSectionId: MasterDataSectionId,
  activeCatalogTab: MasterDataTabId
): MasterDataTabId | 'packs' {
  if (activeSectionId === 'catalog') return activeCatalogTab;
  return getSectionTabs(activeSectionId)[0];
}

function getFilteredRecordsForTab(
  tab: MasterDataTabId,
  input: Pick<
    MasterDataExportInput,
    'records' | 'headerFilters' | 'localFilters' | 'hierarchyIndex'
  >
): MasterDataRecord[] {
  const tabRecords = input.records.filter((r) => r.tab === tab);
  const effectiveApg =
    tab === 'customer_planning' || tab === 'list_price' ? input.localFilters.apg : 'all';
  return filterMasterDataRecords(
    tabRecords,
    input.headerFilters,
    { ...input.localFilters, apg: effectiveApg },
    input.hierarchyIndex,
    input.records
  );
}

function getFilteredCombos(
  input: Pick<
    MasterDataExportInput,
    'combos' | 'headerFilters' | 'localFilters' | 'hierarchyIndex'
  >
): ComboPack[] {
  return filterComboPacks(
    input.combos,
    input.headerFilters,
    input.localFilters.search,
    input.hierarchyIndex
  );
}

export function getMasterDataExportCounts(
  input: Omit<MasterDataExportInput, 'scope' | 'isComboPacksChecked' | 'now'>
): MasterDataExportCounts {
  const countForKey = (key: MasterDataTabId | 'packs') =>
    key === 'packs'
      ? getFilteredCombos(input).length
      : getFilteredRecordsForTab(key, input).length;

  const activeKey = getActiveTabKey(input.activeSectionId, input.activeCatalogTab);
  const currentTab = countForKey(activeKey);

  const sectionKeys = getSectionTabs(input.activeSectionId);
  const currentSection = sectionKeys.reduce((sum, key) => sum + countForKey(key), 0);

  const all =
    ALL_RECORD_TABS.reduce((sum, tab) => sum + countForKey(tab), 0) + countForKey('packs');

  return { currentTab, currentSection, all };
}

function buildRecordSheetSpec(
  tab: MasterDataTabId,
  rows: MasterDataRecord[]
): SheetSpec {
  const c = labels.masterData.columns;
  const s = labels.masterData.statuses;
  const sheetName = labels.masterData.tabs[tab];

  switch (tab) {
    case 'new_products':
      return {
        sheetName,
        headers: [c.recordId, c.dummyCode, c.name, c.hierarchy, c.likeItemSku, c.launchDate, c.status],
        dateCols: [{ col: 5, format: 'yyyy-mm-dd' }],
        rows: rows
          .filter((r): r is Extract<MasterDataRecord, { tab: 'new_products' }> => r.tab === 'new_products')
          .map((r) => [
            r.id,
            r.dummyCode,
            r.name,
            `${r.category} > ${r.brand}`,
            r.likeItemSku,
            parseMasterDataDate(r.launchDate),
            s[r.status],
          ]),
      };

    case 'transitions':
      return {
        sheetName,
        headers: [c.recordId, c.oldSkuOrDummy, c.newSku, c.effectiveDate, c.historyTransfer, c.status],
        dateCols: [{ col: 3, format: 'yyyy-mm-dd' }],
        numberCols: [{ col: 4, format: '0"%"' }],
        rows: rows
          .filter((r): r is Extract<MasterDataRecord, { tab: 'transitions' }> => r.tab === 'transitions')
          .map((r) => [
            r.id,
            r.oldSkuOrDummyCode,
            r.newSku,
            parseMasterDataDate(r.effectiveDate),
            r.historyTransferPct,
            s[r.status],
          ]),
      };

    case 'product_changes':
      return {
        sheetName,
        headers: [
          c.recordId,
          c.changeType,
          c.sku,
          c.skuCode,
          c.currentValue,
          c.newValue,
          c.description,
          c.effectiveDate,
          c.status,
        ],
        dateCols: [{ col: 7, format: 'yyyy-mm-dd' }],
        rows: rows
          .filter((r): r is Extract<MasterDataRecord, { tab: 'product_changes' }> => r.tab === 'product_changes')
          .map((r) => [
            r.id,
            labels.masterData.changeTypes[r.changeType],
            r.sku,
            r.skuCode,
            r.currentValue,
            r.newValue,
            r.description,
            parseMasterDataDate(r.effectiveDate),
            s[r.status],
          ]),
      };

    case 'end_of_life':
      return {
        sheetName,
        headers: [c.recordId, c.sku, c.lastSaleMonth, c.replacementSku, c.reason, c.status],
        dateCols: [{ col: 2, format: 'yyyy-mm' }],
        rows: rows
          .filter((r): r is Extract<MasterDataRecord, { tab: 'end_of_life' }> => r.tab === 'end_of_life')
          .map((r) => [
            r.id,
            r.sku,
            parseMasterDataDate(r.lastSaleMonth),
            r.replacementSku || '',
            r.reason,
            s[r.status],
          ]),
      };

    case 'customer_planning':
      return {
        sheetName,
        headers: [
          c.recordId,
          c.customerAction,
          c.customer,
          c.fromApg,
          c.toApg,
          c.effectiveDate,
          c.historyTransfer,
          c.status,
        ],
        dateCols: [{ col: 5, format: 'yyyy-mm-dd' }],
        numberCols: [{ col: 6, format: '0"%"' }],
        rows: rows
          .filter(
            (r): r is Extract<MasterDataRecord, { tab: 'customer_planning' }> =>
              r.tab === 'customer_planning'
          )
          .map((r) => [
            r.id,
            r.actionType === 'add_customer'
              ? labels.masterData.actions.addCustomer
              : labels.masterData.actions.moveApg,
            r.customer,
            r.fromApg || labels.masterData.drawer.newCustomerFromApg,
            r.toApg,
            parseMasterDataDate(r.effectiveDate),
            r.historyTransferPct,
            s[r.status],
          ]),
      };

    case 'uom':
      return {
        sheetName,
        headers: [
          c.recordId,
          c.sku,
          c.baseUom,
          c.newBaseUom,
          c.unitsPerCase,
          c.kgOrLPerUnit,
          c.effectiveDate,
          c.status,
        ],
        dateCols: [{ col: 6, format: 'yyyy-mm-dd' }],
        rows: rows
          .filter((r): r is Extract<MasterDataRecord, { tab: 'uom' }> => r.tab === 'uom')
          .map((r) => [
            r.id,
            r.sku,
            r.baseUom,
            r.newBaseUom,
            `${r.unitsPerCase} → ${r.newUnitsPerCase}`,
            `${r.kgOrLPerUnit} → ${r.newKgOrLPerUnit}`,
            parseMasterDataDate(r.effectiveDate),
            s[r.status],
          ]),
      };

    case 'list_price':
      return {
        sheetName,
        headers: [
          c.recordId,
          c.sku,
          c.apg,
          c.currentPrice,
          c.newPrice,
          c.pctChange,
          c.validFrom,
          c.status,
        ],
        dateCols: [{ col: 6, format: 'yyyy-mm-dd' }],
        numberCols: [
          { col: 3, format: '#,##0' },
          { col: 4, format: '#,##0' },
          { col: 5, format: '0.00"%"' },
        ],
        rows: rows
          .filter((r): r is Extract<MasterDataRecord, { tab: 'list_price' }> => r.tab === 'list_price')
          .map((r) => [
            r.id,
            r.sku,
            r.apg || labels.masterData.fields.allApgs,
            r.currentPricePerCase,
            r.newPricePerCase,
            r.pctChange,
            parseMasterDataDate(r.validFrom),
            s[r.status],
          ]),
      };
  }
}

function buildPacksSheetSpec(combos: ComboPack[], isComboPacksChecked: boolean): SheetSpec {
  const c = labels.masterData.columns;
  const em = labels.masterData.exportMenu;
  const statusLabel = isComboPacksChecked ? em.reviewedStatus : em.reviewRequiredStatus;

  return {
    sheetName: labels.masterData.sections.packs.label,
    headers: [c.recordId, c.comboName, c.comboCode, c.componentCount, c.componentDetails, c.status],
    numberCols: [{ col: 3, format: '#,##0' }],
    rows: combos.map((combo) => [
      combo.id,
      combo.name,
      combo.code,
      combo.components.length,
      combo.components.map((comp) => `${comp.name} (${comp.quantity})`).join(', '),
      statusLabel,
    ]),
  };
}

function getSectionDisplayLabel(sectionId: MasterDataSectionId): string {
  switch (sectionId) {
    case 'catalog':
      return labels.masterData.sections.catalog.label;
    case 'packs':
      return labels.masterData.sections.packs.label;
    case 'customer':
      return labels.masterData.sections.customer.label;
    case 'uom':
      return labels.masterData.sections.uom.label;
    case 'list_price':
      return labels.masterData.sections.listPrice.label;
  }
}

function buildFiltersSheetSpec(input: MasterDataExportInput, now: Date): SheetSpec {
  const em = labels.masterData.exportMenu;
  const mf = labels.masterData.filters;
  const statusValue =
    input.localFilters.status === 'all'
      ? mf.allStatuses
      : labels.masterData.statuses[input.localFilters.status];

  return {
    sheetName: em.filtersSheet,
    headers: [em.filterCol, em.valueCol],
    rows: [
      [em.sectionLabel, getSectionDisplayLabel(input.activeSectionId)],
      [
        mf.category,
        input.headerFilters.categories.length > 0
          ? input.headerFilters.categories.join(', ')
          : mf.allCategories,
      ],
      [
        mf.brand,
        input.headerFilters.brands.length > 0
          ? input.headerFilters.brands.join(', ')
          : mf.allBrands,
      ],
      [mf.statusLabel, statusValue],
      [
        mf.apgLabel,
        input.localFilters.apg === 'all' ? mf.allApgsOption : input.localFilters.apg,
      ],
      [mf.searchPlaceholder.replace(/…$/, ''), input.localFilters.search.trim() || em.noneValue],
      [em.exportedOnLabel, now],
    ],
  };
}

function appendSheetSpec(
  XLSX: typeof import('xlsx'),
  wb: import('xlsx').WorkBook,
  spec: SheetSpec
) {
  const ws = XLSX.utils.aoa_to_sheet([spec.headers, ...spec.rows], { cellDates: true });

  for (let c = 0; c < spec.headers.length; c++) {
    const addr = XLSX.utils.encode_cell({ r: 0, c });
    if (ws[addr]) {
      (ws[addr] as any).s = {
        fill: { fgColor: { rgb: '0F0E9A' } },
        font: { bold: true, color: { rgb: 'FFFFFF' } },
      };
    }
  }

  for (let r = 0; r < spec.rows.length; r++) {
    for (const { col, format } of spec.dateCols || []) {
      const addr = XLSX.utils.encode_cell({ r: r + 1, c: col });
      const cell = ws[addr];
      if (cell && spec.rows[r][col] instanceof Date) {
        cell.t = 'd';
        cell.z = format;
      }
    }
    for (const { col, format } of spec.numberCols || []) {
      const addr = XLSX.utils.encode_cell({ r: r + 1, c: col });
      const cell = ws[addr];
      if (cell && typeof spec.rows[r][col] === 'number') {
        cell.t = 'n';
        cell.z = format;
      }
    }
    for (let c = 0; c < spec.headers.length; c++) {
      if (spec.rows[r][c] instanceof Date && !(spec.dateCols || []).some((d) => d.col === c)) {
        const addr = XLSX.utils.encode_cell({ r: r + 1, c });
        const cell = ws[addr];
        if (cell) {
          cell.t = 'd';
          cell.z = 'yyyy-mm-dd hh:mm';
        }
      }
    }
  }

  ws['!cols'] = spec.headers.map((header, colIdx) => {
    const maxCell = spec.rows.reduce((max, row) => {
      const val = row[colIdx];
      const len = val instanceof Date ? 16 : String(val ?? '').length;
      return Math.max(max, len);
    }, header.length);
    return { wch: Math.min(48, Math.max(12, maxCell + 3)) };
  });

  const safeSheetName = spec.sheetName.replace(/[:\\/?*[\]]/g, ' ').slice(0, 31);
  XLSX.utils.book_append_sheet(wb, ws, safeSheetName);
}

export function buildMasterDataExportFileName(
  scope: MasterDataExportScope,
  activeSectionId: MasterDataSectionId,
  activeCatalogTab: MasterDataTabId,
  now: Date = new Date()
): string {
  const scopePart =
    scope === 'tab'
      ? sanitizeFilePart(getActiveTabKey(activeSectionId, activeCatalogTab))
      : scope === 'section'
        ? sanitizeFilePart(activeSectionId)
        : 'all';
  return `master-data_${scopePart}_${formatIsoDate(now)}.xlsx`;
}

export async function exportMasterDataExcel(input: MasterDataExportInput): Promise<string> {
  const XLSX = await import('xlsx');
  const now = input.now ?? new Date();
  const wb = XLSX.utils.book_new();

  const keysToExport: Array<MasterDataTabId | 'packs'> =
    input.scope === 'tab'
      ? [getActiveTabKey(input.activeSectionId, input.activeCatalogTab)]
      : input.scope === 'section'
        ? getSectionTabs(input.activeSectionId)
        : [...ALL_RECORD_TABS, 'packs'];

  for (const key of keysToExport) {
    const spec =
      key === 'packs'
        ? buildPacksSheetSpec(getFilteredCombos(input), input.isComboPacksChecked)
        : buildRecordSheetSpec(key, getFilteredRecordsForTab(key, input));
    appendSheetSpec(XLSX, wb, spec);
  }

  if (input.scope === 'all') {
    appendSheetSpec(XLSX, wb, buildFiltersSheetSpec(input, now));
  }

  const fileName = buildMasterDataExportFileName(
    input.scope,
    input.activeSectionId,
    input.activeCatalogTab,
    now
  );
  XLSX.writeFile(wb, fileName, { cellDates: true });
  return fileName;
}
