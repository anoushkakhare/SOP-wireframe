export type MasterDataTabId =
  | 'new_products'
  | 'transitions'
  | 'product_changes'
  | 'end_of_life'
  | 'customer_planning'
  | 'uom'
  | 'list_price';

export type MasterDataStatus = 'Draft' | 'Submitted' | 'Approved' | 'Applied';

export type ProductChangeType = 'pack_size' | 'flavour' | 'uom';

export type CustomerPlanningAction = 'add_customer' | 'move_apg';

export const MASTER_DATA_APG_OPTIONS = [
  'Modern trade',
  'General trade',
  'E-commerce',
  'Quick commerce',
] as const;

export const MASTER_DATA_UOM_OPTIONS = [
  'Units',
  'Cases',
  'Kg',
  'Ltr',
  'ml',
  'g',
  'Packs',
] as const;

export const MASTER_DATA_PRODUCT_CHANGE_TYPES: ProductChangeType[] = [
  'pack_size',
  'flavour',
  'uom',
];

export const MASTER_DATA_CUSTOMER_ACTIONS: CustomerPlanningAction[] = [
  'add_customer',
  'move_apg',
];

export const MASTER_DATA_STATUS_ORDER: MasterDataStatus[] = [
  'Draft',
  'Submitted',
  'Approved',
  'Applied',
];

export const MASTER_DATA_MIN_MONTH = '2025-01';
export const MASTER_DATA_MAX_MONTH = '2027-12';
export const MASTER_DATA_MIN_DATE = '2025-01-01';
export const MASTER_DATA_MAX_DATE = '2027-12-31';

export interface MasterDataHistoryEntry {
  id: string;
  action: string;
  status: MasterDataStatus;
  userName: string;
  timestamp: string;
  note?: string;
}

interface MasterDataBaseRecord {
  id: string;
  tab: MasterDataTabId;
  status: MasterDataStatus;
  history: MasterDataHistoryEntry[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface NewProductRecord extends MasterDataBaseRecord {
  tab: 'new_products';
  dummyCode: string;
  name: string;
  category: string;
  sopGroup: string;
  brand: string;
  likeItemSku: string;
  launchDate: string;
  upliftPct: number;
}

export interface TransitionLaunchRecord extends MasterDataBaseRecord {
  tab: 'transitions';
  oldSkuOrDummyCode: string;
  newSku: string;
  effectiveDate: string;
  historyTransferPct: number;
  notes?: string;
}

export interface ProductChangeRecord extends MasterDataBaseRecord {
  tab: 'product_changes';
  changeType: ProductChangeType;
  sku: string;
  skuCode: string;
  currentValue: string;
  newValue: string;
  description: string;
  effectiveDate: string;
}

export interface EndOfLifeRecord extends MasterDataBaseRecord {
  tab: 'end_of_life';
  sku: string;
  lastSaleMonth: string;
  replacementSku?: string;
  reason: string;
}

export interface CustomerPlanningRecord extends MasterDataBaseRecord {
  tab: 'customer_planning';
  actionType: CustomerPlanningAction;
  customer: string;
  fromApg?: string;
  toApg: string;
  effectiveDate: string;
  historyTransferPct: number;
}

export interface UomRecord extends MasterDataBaseRecord {
  tab: 'uom';
  sku: string;
  baseUom: string;
  unitsPerCase: number;
  kgOrLPerUnit: number;
  newBaseUom: string;
  newUnitsPerCase: number;
  newKgOrLPerUnit: number;
  effectiveDate: string;
}

export interface ListPriceRecord extends MasterDataBaseRecord {
  tab: 'list_price';
  sku: string;
  apg?: string;
  currentPricePerCase: number;
  newPricePerCase: number;
  pctChange: number;
  validFrom: string;
}

export type MasterDataRecord =
  | NewProductRecord
  | TransitionLaunchRecord
  | ProductChangeRecord
  | EndOfLifeRecord
  | CustomerPlanningRecord
  | UomRecord
  | ListPriceRecord;

export type MasterDataCreateInput =
  | Omit<NewProductRecord, 'id' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'>
  | Omit<TransitionLaunchRecord, 'id' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'>
  | Omit<ProductChangeRecord, 'id' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'>
  | Omit<EndOfLifeRecord, 'id' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'>
  | Omit<CustomerPlanningRecord, 'id' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'>
  | Omit<UomRecord, 'id' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'>
  | Omit<ListPriceRecord, 'id' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy' | 'pctChange'> & {
      pctChange?: number;
    };

export type MasterDataUpdateInput = Partial<
  Omit<NewProductRecord, 'id' | 'tab' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'> &
    Omit<TransitionLaunchRecord, 'id' | 'tab' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'> &
    Omit<ProductChangeRecord, 'id' | 'tab' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'> &
    Omit<EndOfLifeRecord, 'id' | 'tab' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'> &
    Omit<CustomerPlanningRecord, 'id' | 'tab' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'> &
    Omit<UomRecord, 'id' | 'tab' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'> &
    Omit<ListPriceRecord, 'id' | 'tab' | 'status' | 'history' | 'createdAt' | 'updatedAt' | 'createdBy'>
>;

export function calculatePriceChangePct(currentPrice: number, newPrice: number): number {
  if (!currentPrice || currentPrice <= 0 || Number.isNaN(currentPrice) || Number.isNaN(newPrice)) {
    return 0;
  }
  return Math.round(((newPrice - currentPrice) / currentPrice) * 10000) / 100;
}

export interface MasterDataValidationResult {
  valid: boolean;
  errors: string[];
}

export function getNextMasterDataStatus(current: MasterDataStatus): MasterDataStatus | null {
  const idx = MASTER_DATA_STATUS_ORDER.indexOf(current);
  if (idx === -1 || idx >= MASTER_DATA_STATUS_ORDER.length - 1) return null;
  return MASTER_DATA_STATUS_ORDER[idx + 1];
}

export function canEditMasterDataRecord(record: Pick<MasterDataRecord, 'status'>): boolean {
  return record.status === 'Draft';
}

export function canDeleteMasterDataRecord(record: Pick<MasterDataRecord, 'status'>): boolean {
  return record.status === 'Draft';
}

export function canSendBackToDraft(record: Pick<MasterDataRecord, 'status'>): boolean {
  return record.status === 'Submitted' || record.status === 'Approved';
}

export function generateNextDummyCode(records: MasterDataRecord[]): string {
  const existing = new Set(
    records
      .filter((r): r is NewProductRecord => r.tab === 'new_products')
      .map((r) => r.dummyCode.trim().toUpperCase())
  );
  let seq = existing.size + 1;
  let candidate = `NPD-2026-${String(seq).padStart(3, '0')}`;
  while (existing.has(candidate)) {
    seq += 1;
    candidate = `NPD-2026-${String(seq).padStart(3, '0')}`;
  }
  return candidate;
}

export function isDateInAllowedRange(value: string): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed) return false;
  if (/^\d{4}-\d{2}$/.test(trimmed)) {
    const [y, m] = trimmed.split('-').map(Number);
    if (m < 1 || m > 12) return false;
    return trimmed >= MASTER_DATA_MIN_MONTH && trimmed <= MASTER_DATA_MAX_MONTH;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (
      dt.getUTCFullYear() !== y ||
      dt.getUTCMonth() !== m - 1 ||
      dt.getUTCDate() !== d
    ) {
      return false;
    }
    return trimmed >= MASTER_DATA_MIN_DATE && trimmed <= MASTER_DATA_MAX_DATE;
  }
  return false;
}

function normalizeCode(code: string | undefined): string {
  return (code || '').trim().toUpperCase();
}

function getEffectiveMonth(record: Pick<MasterDataRecord, 'tab'> & Record<string, any>): string {
  if (record.tab === 'new_products') return (record.launchDate || '').slice(0, 7);
  if (record.tab === 'transitions') return (record.effectiveDate || '').slice(0, 7);
  if (record.tab === 'product_changes') return (record.effectiveDate || '').slice(0, 7);
  if (record.tab === 'end_of_life') return (record.lastSaleMonth || '').slice(0, 7);
  return '';
}

function getAffectedSkus(record: Pick<MasterDataRecord, 'tab'> & Record<string, any>): string[] {
  if (record.tab === 'new_products') {
    return [normalizeCode(record.dummyCode)].filter(Boolean);
  }
  if (record.tab === 'transitions') {
    return [normalizeCode(record.oldSkuOrDummyCode), normalizeCode(record.newSku)].filter(Boolean);
  }
  if (record.tab === 'product_changes') {
    return [normalizeCode(record.skuCode || record.sku)].filter(Boolean);
  }
  if (record.tab === 'end_of_life') {
    return [normalizeCode(record.sku)].filter(Boolean);
  }
  return [];
}

function getCreatedCode(record: Pick<MasterDataRecord, 'tab'> & Record<string, any>): string {
  if (record.tab === 'new_products') return normalizeCode(record.dummyCode);
  if (record.tab === 'transitions') return normalizeCode(record.newSku);
  return '';
}

export interface MasterDataValidationOptions {
  knownSkus?: string[];
}

function buildKnownSkuSet(
  existingRecords: MasterDataRecord[],
  knownSkus?: string[]
): Set<string> | null {
  if (!knownSkus || knownSkus.length === 0) return null;
  const set = new Set<string>(knownSkus.map((s) => normalizeCode(s)).filter(Boolean));
  for (const r of existingRecords) {
    if (r.tab === 'new_products' && r.dummyCode) set.add(normalizeCode(r.dummyCode));
    if (r.tab === 'transitions' && r.newSku) set.add(normalizeCode(r.newSku));
  }
  return set;
}

export function validateMasterDataRecord(
  candidate: MasterDataCreateInput,
  existingRecords: MasterDataRecord[],
  excludeId?: string,
  options?: MasterDataValidationOptions
): MasterDataValidationResult {
  const errors: string[] = [];
  const others = existingRecords.filter((r) => r.id !== excludeId);
  const knownSkuSet = buildKnownSkuSet(others, options?.knownSkus);

  const checkKnownSku = (value: string | undefined, label: string) => {
    if (!knownSkuSet || !value?.trim()) return;
    if (!knownSkuSet.has(normalizeCode(value))) {
      errors.push(`Unknown SKU "${value.trim()}" in ${label}.`);
    }
  };

  if (candidate.tab === 'new_products') {
    if (!candidate.dummyCode?.trim()) errors.push('Dummy SKU code is required.');
    if (!candidate.name?.trim()) errors.push('Product name is required.');
    if (!candidate.category?.trim()) errors.push('Category is required.');
    if (!candidate.sopGroup?.trim()) errors.push('S&OP Group is required.');
    if (!candidate.brand?.trim()) errors.push('Brand is required.');
    if (!candidate.likeItemSku?.trim()) {
      errors.push('Like-item SKU is required.');
    } else {
      checkKnownSku(candidate.likeItemSku, 'Like-item SKU');
    }
    if (!candidate.launchDate?.trim()) {
      errors.push('Launch date is required.');
    } else if (!isDateInAllowedRange(candidate.launchDate)) {
      errors.push('Launch date must be between Jan 2025 and Dec 2027.');
    }
    if (candidate.upliftPct !== undefined && Number.isNaN(Number(candidate.upliftPct))) {
      errors.push('Uplift % must be a valid number.');
    }
  } else if (candidate.tab === 'transitions') {
    if (!candidate.oldSkuOrDummyCode?.trim()) {
      errors.push('Old SKU or dummy code is required.');
    } else {
      checkKnownSku(candidate.oldSkuOrDummyCode, 'Old SKU / dummy code');
    }
    if (!candidate.newSku?.trim()) errors.push('New SKU code is required.');
    if (
      candidate.oldSkuOrDummyCode?.trim() &&
      candidate.newSku?.trim() &&
      normalizeCode(candidate.oldSkuOrDummyCode) === normalizeCode(candidate.newSku)
    ) {
      errors.push('Old SKU / dummy code and New SKU must be different.');
    }
    if (!candidate.effectiveDate?.trim()) {
      errors.push('Effective date is required.');
    } else if (!isDateInAllowedRange(candidate.effectiveDate)) {
      errors.push('Effective date must be between Jan 2025 and Dec 2027.');
    }
    const pct = Number(candidate.historyTransferPct);
    if (Number.isNaN(pct) || pct < 0 || pct > 100) {
      errors.push('History transfer % must be between 0 and 100.');
    }
  } else if (candidate.tab === 'product_changes') {
    if (!candidate.changeType) {
      errors.push('Change type is required.');
    } else if (!MASTER_DATA_PRODUCT_CHANGE_TYPES.includes(candidate.changeType)) {
      errors.push(`Invalid change type "${candidate.changeType}".`);
    }
    if (!candidate.sku?.trim()) {
      errors.push('SKU is required.');
    } else if (
      knownSkuSet &&
      !knownSkuSet.has(normalizeCode(candidate.sku)) &&
      (!candidate.skuCode?.trim() || !knownSkuSet.has(normalizeCode(candidate.skuCode)))
    ) {
      errors.push(`Unknown SKU "${candidate.sku.trim()}".`);
    }
    if (!candidate.skuCode?.trim()) errors.push('SKU code is required.');
    if (!candidate.currentValue?.trim()) errors.push('Current value is required.');
    if (!candidate.newValue?.trim()) errors.push('New value is required.');
    if (
      candidate.currentValue?.trim() &&
      candidate.newValue?.trim() &&
      candidate.currentValue.trim().toLowerCase() === candidate.newValue.trim().toLowerCase()
    ) {
      errors.push('New value must differ from the current value.');
    }
    if (!candidate.description?.trim()) errors.push('Description is required.');
    if (!candidate.effectiveDate?.trim()) {
      errors.push('Effective date is required.');
    } else if (!isDateInAllowedRange(candidate.effectiveDate)) {
      errors.push('Effective date must be between Jan 2025 and Dec 2027.');
    }
  } else if (candidate.tab === 'end_of_life') {
    if (!candidate.sku?.trim()) {
      errors.push('SKU is required.');
    } else {
      checkKnownSku(candidate.sku, 'SKU');
    }
    if (!candidate.lastSaleMonth?.trim()) {
      errors.push('Last sale month is required.');
    } else if (!isDateInAllowedRange(candidate.lastSaleMonth)) {
      errors.push('Last sale month must be between Jan 2025 and Dec 2027.');
    }
    if (candidate.replacementSku?.trim()) {
      checkKnownSku(candidate.replacementSku, 'Replacement SKU');
      if (normalizeCode(candidate.replacementSku) === normalizeCode(candidate.sku)) {
        errors.push('Replacement SKU must differ from the retiring SKU.');
      }
    }
    if (!candidate.reason?.trim()) errors.push('Reason is required.');
  } else if (candidate.tab === 'customer_planning') {
    if (!MASTER_DATA_CUSTOMER_ACTIONS.includes(candidate.actionType)) {
      errors.push('Action type must be add_customer or move_apg.');
    }
    if (!candidate.customer?.trim()) errors.push('Customer is required.');
    if (!candidate.toApg?.trim()) {
      errors.push('To APG is required.');
    } else if (
      !MASTER_DATA_APG_OPTIONS.some(
        (a) => a.toLowerCase() === candidate.toApg.trim().toLowerCase()
      )
    ) {
      errors.push(`Invalid To APG "${candidate.toApg.trim()}".`);
    }
    if (candidate.actionType === 'move_apg') {
      if (!candidate.fromApg?.trim()) {
        errors.push('From APG is required when moving a customer.');
      } else if (
        !MASTER_DATA_APG_OPTIONS.some(
          (a) => a.toLowerCase() === candidate.fromApg!.trim().toLowerCase()
        )
      ) {
        errors.push(`Invalid From APG "${candidate.fromApg.trim()}".`);
      }
      if (
        candidate.fromApg?.trim() &&
        candidate.toApg?.trim() &&
        candidate.fromApg.trim().toLowerCase() === candidate.toApg.trim().toLowerCase()
      ) {
        errors.push('From APG and To APG must be different.');
      }
    }
    if (!candidate.effectiveDate?.trim()) {
      errors.push('Effective date is required.');
    } else if (!isDateInAllowedRange(candidate.effectiveDate)) {
      errors.push('Effective date must be between Jan 2025 and Dec 2027.');
    } else if (candidate.customer?.trim()) {
      const custNorm = candidate.customer.trim().toLowerCase();
      const overlap = others.find(
        (r) =>
          r.tab === 'customer_planning' &&
          r.customer.trim().toLowerCase() === custNorm &&
          r.effectiveDate === candidate.effectiveDate
      );
      if (overlap) {
        errors.push(
          `Customer "${candidate.customer.trim()}" already has a planning change on ${candidate.effectiveDate}.`
        );
      }
    }
    const pct = Number(candidate.historyTransferPct);
    if (Number.isNaN(pct) || pct < 0 || pct > 100) {
      errors.push('History transfer % must be between 0 and 100.');
    }
  } else if (candidate.tab === 'uom') {
    if (!candidate.sku?.trim()) {
      errors.push('SKU is required.');
    } else {
      checkKnownSku(candidate.sku, 'SKU');
    }
    if (!candidate.baseUom?.trim()) {
      errors.push('Current base UoM is required.');
    } else if (
      !MASTER_DATA_UOM_OPTIONS.some(
        (u) => u.toLowerCase() === candidate.baseUom.trim().toLowerCase()
      )
    ) {
      errors.push(`Invalid current base UoM "${candidate.baseUom.trim()}".`);
    }
    if (!candidate.newBaseUom?.trim()) {
      errors.push('New base UoM is required.');
    } else if (
      !MASTER_DATA_UOM_OPTIONS.some(
        (u) => u.toLowerCase() === candidate.newBaseUom.trim().toLowerCase()
      )
    ) {
      errors.push(`Invalid new base UoM "${candidate.newBaseUom.trim()}".`);
    }
    const uomNums = [
      { val: Number(candidate.unitsPerCase), label: 'Current units per case' },
      { val: Number(candidate.kgOrLPerUnit), label: 'Current kg/L per unit' },
      { val: Number(candidate.newUnitsPerCase), label: 'New units per case' },
      { val: Number(candidate.newKgOrLPerUnit), label: 'New kg/L per unit' },
    ];
    for (const item of uomNums) {
      if (Number.isNaN(item.val) || item.val <= 0) {
        errors.push(`${item.label} must be greater than 0.`);
      }
    }
    if (!candidate.effectiveDate?.trim()) {
      errors.push('Effective date is required.');
    } else if (!isDateInAllowedRange(candidate.effectiveDate)) {
      errors.push('Effective date must be between Jan 2025 and Dec 2027.');
    } else if (candidate.sku?.trim()) {
      const skuNorm = normalizeCode(candidate.sku);
      const overlap = others.find(
        (r) =>
          r.tab === 'uom' &&
          normalizeCode(r.sku) === skuNorm &&
          r.effectiveDate === candidate.effectiveDate
      );
      if (overlap) {
        errors.push(
          `Overlapping UoM change for SKU "${skuNorm}" on ${candidate.effectiveDate}.`
        );
      }
    }
  } else if (candidate.tab === 'list_price') {
    if (!candidate.sku?.trim()) {
      errors.push('SKU is required.');
    } else {
      checkKnownSku(candidate.sku, 'SKU');
    }
    if (
      candidate.apg?.trim() &&
      candidate.apg.trim().toLowerCase() !== 'all apgs' &&
      !MASTER_DATA_APG_OPTIONS.some(
        (a) => a.toLowerCase() === candidate.apg!.trim().toLowerCase()
      )
    ) {
      errors.push(`Invalid APG "${candidate.apg.trim()}".`);
    }
    const curr = Number(candidate.currentPricePerCase);
    const next = Number(candidate.newPricePerCase);
    if (Number.isNaN(curr) || curr <= 0) {
      errors.push('Current ₹ per case must be greater than 0.');
    }
    if (Number.isNaN(next) || next <= 0) {
      errors.push('New ₹ per case must be greater than 0.');
    }
    if (!candidate.validFrom?.trim()) {
      errors.push('Valid from date is required.');
    } else if (!isDateInAllowedRange(candidate.validFrom)) {
      errors.push('Valid from date must be between Jan 2025 and Dec 2027.');
    } else if (candidate.sku?.trim()) {
      const skuNorm = normalizeCode(candidate.sku);
      const candApg = (candidate.apg || '').trim().toLowerCase();
      const overlap = others.find((r) => {
        if (r.tab !== 'list_price') return false;
        if (normalizeCode(r.sku) !== skuNorm) return false;
        if (r.validFrom !== candidate.validFrom) return false;
        const otherApg = (r.apg || '').trim().toLowerCase();
        return !candApg || !otherApg || candApg === otherApg;
      });
      if (overlap) {
        errors.push(
          `Overlapping list price date for SKU "${skuNorm}" (${candidate.apg || 'All APGs'}) on ${candidate.validFrom}.`
        );
      }
    }
  }

  // Duplicate SKU code checks
  const createdCode = getCreatedCode(candidate);
  if (createdCode) {
    const dup = others.find((r) => getCreatedCode(r) === createdCode);
    if (dup) {
      errors.push(`Duplicate SKU code "${createdCode}" already exists in master data changes.`);
    }
  }
  if (candidate.tab === 'end_of_life' && candidate.sku?.trim()) {
    const eolSku = normalizeCode(candidate.sku);
    const dupEol = others.find(
      (r) => r.tab === 'end_of_life' && normalizeCode(r.sku) === eolSku
    );
    if (dupEol) {
      errors.push(`End of life record for SKU "${eolSku}" already exists.`);
    }
  }

  // Overlapping changes on one SKU
  const candidateMonth = getEffectiveMonth(candidate);
  const candidateSkus = getAffectedSkus(candidate);
  if (candidateMonth && candidateSkus.length > 0) {
    for (const other of others) {
      const otherMonth = getEffectiveMonth(other);
      const otherSkus = getAffectedSkus(other);
      const sharedSku = candidateSkus.find((s) => otherSkus.includes(s));
      if (!sharedSku) continue;

      if (otherMonth && otherMonth === candidateMonth) {
        errors.push(
          `Overlapping change on SKU "${sharedSku}" in ${candidateMonth}.`
        );
        break;
      }

      if (
        other.tab === 'end_of_life' &&
        normalizeCode(other.sku) === sharedSku &&
        candidateMonth > otherMonth
      ) {
        errors.push(
          `SKU "${sharedSku}" is scheduled for End of life in ${otherMonth}; cannot schedule a change in ${candidateMonth}.`
        );
        break;
      }

      if (
        candidate.tab === 'end_of_life' &&
        normalizeCode(candidate.sku) === sharedSku &&
        otherMonth > candidateMonth
      ) {
        errors.push(
          `SKU "${sharedSku}" has a planned change in ${otherMonth}; End of life cannot precede it (${candidateMonth}).`
        );
        break;
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

function buildMasterDataRecord(
  input: MasterDataCreateInput,
  userName: string,
  historyAction: string,
  seq = 0
): MasterDataRecord {
  const now = new Date().toISOString();
  const base: MasterDataBaseRecord = {
    id: `md-${Date.now()}-${seq}-${Math.random().toString(36).slice(2, 6)}`,
    tab: input.tab,
    status: 'Draft',
    createdAt: now,
    updatedAt: now,
    createdBy: userName,
    history: [
      {
        id: `hist-${Date.now()}-${seq}`,
        action: historyAction,
        status: 'Draft',
        userName,
        timestamp: now,
      },
    ],
  };

  if (input.tab === 'new_products') {
    return {
      ...base,
      tab: 'new_products',
      dummyCode: input.dummyCode.trim(),
      name: input.name.trim(),
      category: input.category,
      sopGroup: input.sopGroup,
      brand: input.brand,
      likeItemSku: input.likeItemSku.trim(),
      launchDate: input.launchDate,
      upliftPct: Number(input.upliftPct) || 0,
    };
  }
  if (input.tab === 'transitions') {
    return {
      ...base,
      tab: 'transitions',
      oldSkuOrDummyCode: input.oldSkuOrDummyCode.trim(),
      newSku: input.newSku.trim(),
      effectiveDate: input.effectiveDate,
      historyTransferPct:
        input.historyTransferPct === undefined ? 100 : Number(input.historyTransferPct),
      notes: input.notes?.trim() || undefined,
    };
  }
  if (input.tab === 'product_changes') {
    return {
      ...base,
      tab: 'product_changes',
      changeType: input.changeType,
      sku: input.sku.trim(),
      skuCode: input.skuCode.trim(),
      currentValue: input.currentValue.trim(),
      newValue: input.newValue.trim(),
      description: input.description.trim(),
      effectiveDate: input.effectiveDate,
    };
  }
  if (input.tab === 'end_of_life') {
    return {
      ...base,
      tab: 'end_of_life',
      sku: input.sku.trim(),
      lastSaleMonth: input.lastSaleMonth,
      replacementSku: input.replacementSku?.trim() || undefined,
      reason: input.reason.trim(),
    };
  }
  if (input.tab === 'customer_planning') {
    return {
      ...base,
      tab: 'customer_planning',
      actionType: input.actionType,
      customer: input.customer.trim(),
      fromApg: input.actionType === 'move_apg' ? input.fromApg?.trim() : undefined,
      toApg: input.toApg.trim(),
      effectiveDate: input.effectiveDate,
      historyTransferPct:
        input.historyTransferPct === undefined ? 100 : Number(input.historyTransferPct),
    };
  }
  if (input.tab === 'uom') {
    return {
      ...base,
      tab: 'uom',
      sku: input.sku.trim(),
      baseUom: input.baseUom.trim(),
      unitsPerCase: Number(input.unitsPerCase),
      kgOrLPerUnit: Number(input.kgOrLPerUnit),
      newBaseUom: input.newBaseUom.trim(),
      newUnitsPerCase: Number(input.newUnitsPerCase),
      newKgOrLPerUnit: Number(input.newKgOrLPerUnit),
      effectiveDate: input.effectiveDate,
    };
  }
  const curr = Number(input.currentPricePerCase);
  const next = Number(input.newPricePerCase);
  return {
    ...base,
    tab: 'list_price',
    sku: input.sku.trim(),
    apg: input.apg?.trim() && input.apg.trim().toLowerCase() !== 'all apgs' ? input.apg.trim() : undefined,
    currentPricePerCase: curr,
    newPricePerCase: next,
    pctChange: calculatePriceChangePct(curr, next),
    validFrom: input.validFrom,
  };
}

export function createMasterDataRecord(
  records: MasterDataRecord[],
  input: MasterDataCreateInput,
  userName: string
): { record: MasterDataRecord; records: MasterDataRecord[] } {
  const validation = validateMasterDataRecord(input, records);
  if (!validation.valid) {
    throw new Error(validation.errors[0]);
  }
  const record = buildMasterDataRecord(input, userName, 'Created');
  return { record, records: [record, ...records] };
}

export interface BulkValidationRowInput<T = MasterDataCreateInput> {
  rowNumber: number;
  input: T;
  statusInput?: string;
  rawRow?: string[];
}

export interface BulkValidatedRow<T = MasterDataCreateInput> {
  rowNumber: number;
  input: T;
  rawRow?: string[];
}

export interface BulkErrorRow<T = MasterDataCreateInput> {
  rowNumber: number;
  input: T;
  errors: string[];
  rawRow?: string[];
}

export interface BulkValidationSummary<T = MasterDataCreateInput> {
  validRows: BulkValidatedRow<T>[];
  errorRows: BulkErrorRow<T>[];
}

export function validateBulkMasterDataRows(
  rows: BulkValidationRowInput<MasterDataCreateInput>[],
  existingRecords: MasterDataRecord[],
  options?: MasterDataValidationOptions
): BulkValidationSummary<MasterDataCreateInput> {
  const validRows: BulkValidatedRow<MasterDataCreateInput>[] = [];
  const errorRows: BulkErrorRow<MasterDataCreateInput>[] = [];
  const accumulated = [...existingRecords];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowErrors: string[] = [];
    const statusTrimmed = (row.statusInput || '').trim();
    if (statusTrimmed && statusTrimmed.toLowerCase() !== 'draft') {
      rowErrors.push('Bulk upload only creates Draft records (status must be Draft).');
    }

    const res = validateMasterDataRecord(row.input, accumulated, undefined, options);
    rowErrors.push(...res.errors);

    if (rowErrors.length > 0) {
      errorRows.push({
        rowNumber: row.rowNumber,
        input: row.input,
        errors: rowErrors,
        rawRow: row.rawRow,
      });
    } else {
      validRows.push({
        rowNumber: row.rowNumber,
        input: row.input,
        rawRow: row.rawRow,
      });
      accumulated.push(buildMasterDataRecord(row.input, 'validation', 'Bulk upload', i));
    }
  }

  return { validRows, errorRows };
}

export function bulkCreateMasterDataRecords(
  records: MasterDataRecord[],
  inputs: MasterDataCreateInput[],
  userName: string,
  options?: MasterDataValidationOptions
): {
  created: MasterDataRecord[];
  records: MasterDataRecord[];
  errors: Array<{ index: number; errors: string[] }>;
} {
  const accumulated = [...records];
  const created: MasterDataRecord[] = [];
  const errors: Array<{ index: number; errors: string[] }> = [];

  for (let i = 0; i < inputs.length; i++) {
    const input = inputs[i];
    const res = validateMasterDataRecord(input, accumulated, undefined, options);
    if (!res.valid) {
      errors.push({ index: i, errors: res.errors });
      continue;
    }
    const record = buildMasterDataRecord(input, userName, 'Bulk upload', i);
    created.push(record);
    accumulated.unshift(record);
  }

  return {
    created,
    records: [...[...created].reverse(), ...records],
    errors,
  };
}

export interface ComboPackBulkInput {
  name: string;
  code: string;
  componentName: string;
  componentCode: string;
  quantity: number;
}

export function validateBulkComboPackRows(
  rows: BulkValidationRowInput<ComboPackBulkInput>[],
  existingCombos: ComboPackLike[],
  options?: MasterDataValidationOptions
): BulkValidationSummary<ComboPackBulkInput> {
  const validRows: BulkValidatedRow<ComboPackBulkInput>[] = [];
  const errorRows: BulkErrorRow<ComboPackBulkInput>[] = [];
  const knownCodes = new Set(existingCombos.map((c) => normalizeCode(c.code)).filter(Boolean));
  const knownSkuSet =
    options?.knownSkus && options.knownSkus.length > 0
      ? new Set(options.knownSkus.map((s) => normalizeCode(s)).filter(Boolean))
      : null;

  for (const row of rows) {
    const errs: string[] = [];
    const { name, code, componentName, componentCode, quantity } = row.input;
    const statusTrimmed = (row.statusInput || '').trim();
    if (statusTrimmed && statusTrimmed.toLowerCase() !== 'draft') {
      errs.push('Bulk upload only creates Draft records (status must be Draft).');
    }
    if (!name?.trim()) errs.push('Combo pack name is required.');
    if (!code?.trim()) {
      errs.push('Combo SKU code is required.');
    } else if (knownCodes.has(normalizeCode(code))) {
      errs.push(`Duplicate combo SKU code "${normalizeCode(code)}".`);
    }
    if (!componentName?.trim()) {
      errs.push('Component SKU is required.');
    } else if (
      knownSkuSet &&
      !knownSkuSet.has(normalizeCode(componentName)) &&
      (!componentCode?.trim() || !knownSkuSet.has(normalizeCode(componentCode)))
    ) {
      errs.push(`Unknown SKU "${componentName.trim()}".`);
    }
    if (!componentCode?.trim()) errs.push('Component code is required.');
    const qty = Number(quantity);
    if (Number.isNaN(qty) || qty <= 0) {
      errs.push('Component quantity must be greater than 0.');
    }

    if (errs.length > 0) {
      errorRows.push({
        rowNumber: row.rowNumber,
        input: row.input,
        errors: errs,
        rawRow: row.rawRow,
      });
    } else {
      knownCodes.add(normalizeCode(code));
      validRows.push({
        rowNumber: row.rowNumber,
        input: row.input,
        rawRow: row.rawRow,
      });
    }
  }

  return { validRows, errorRows };
}

export function updateMasterDataRecord(
  records: MasterDataRecord[],
  id: string,
  patch: MasterDataUpdateInput,
  userName: string
): { record: MasterDataRecord; records: MasterDataRecord[] } {
  const existing = records.find((r) => r.id === id);
  if (!existing) {
    throw new Error('Master data record not found.');
  }
  if (!canEditMasterDataRecord(existing)) {
    throw new Error(`Cannot edit record in "${existing.status}" status. Only Draft records can be edited.`);
  }

  const merged = { ...existing, ...patch, tab: existing.tab } as MasterDataCreateInput;
  const validation = validateMasterDataRecord(merged, records, id);
  if (!validation.valid) {
    throw new Error(validation.errors[0]);
  }

  const now = new Date().toISOString();
  const extraPatch: Record<string, any> = {};
  if (existing.tab === 'list_price') {
    const curr = Number((merged as any).currentPricePerCase);
    const next = Number((merged as any).newPricePerCase);
    extraPatch.pctChange = calculatePriceChangePct(curr, next);
  } else if (existing.tab === 'customer_planning' && (merged as any).actionType === 'add_customer') {
    extraPatch.fromApg = undefined;
  }

  const updated: MasterDataRecord = {
    ...existing,
    ...patch,
    ...extraPatch,
    id: existing.id,
    tab: existing.tab,
    updatedAt: now,
    history: [
      ...existing.history,
      {
        id: `hist-${Date.now()}`,
        action: 'Updated',
        status: existing.status,
        userName,
        timestamp: now,
      },
    ],
  } as MasterDataRecord;

  return {
    record: updated,
    records: records.map((r) => (r.id === id ? updated : r)),
  };
}

export function advanceMasterDataRecordStatus(
  records: MasterDataRecord[],
  id: string,
  userName: string,
  note?: string
): { record: MasterDataRecord; records: MasterDataRecord[] } {
  const existing = records.find((r) => r.id === id);
  if (!existing) {
    throw new Error('Master data record not found.');
  }

  const nextStatus = getNextMasterDataStatus(existing.status);
  if (!nextStatus) {
    throw new Error(`Record is already in final status "${existing.status}".`);
  }

  const now = new Date().toISOString();
  const updated: MasterDataRecord = {
    ...existing,
    status: nextStatus,
    updatedAt: now,
    history: [
      ...existing.history,
      {
        id: `hist-${Date.now()}`,
        action: `Moved to ${nextStatus}`,
        status: nextStatus,
        userName,
        timestamp: now,
        note: note?.trim() || undefined,
      },
    ],
  };

  return {
    record: updated,
    records: records.map((r) => (r.id === id ? updated : r)),
  };
}

export function sendBackToDraftMasterDataRecord(
  records: MasterDataRecord[],
  id: string,
  userName: string,
  note?: string
): { record: MasterDataRecord; records: MasterDataRecord[] } {
  const existing = records.find((r) => r.id === id);
  if (!existing) {
    throw new Error('Master data record not found.');
  }
  if (!canSendBackToDraft(existing)) {
    throw new Error(
      `Cannot send record in "${existing.status}" status back to Draft. Only Submitted or Approved records can be sent back.`
    );
  }

  const now = new Date().toISOString();
  const updated: MasterDataRecord = {
    ...existing,
    status: 'Draft',
    updatedAt: now,
    history: [
      ...existing.history,
      {
        id: `hist-${Date.now()}`,
        action: 'Sent back to Draft',
        status: 'Draft',
        userName,
        timestamp: now,
        note: note?.trim() || undefined,
      },
    ],
  };

  return {
    record: updated,
    records: records.map((r) => (r.id === id ? updated : r)),
  };
}

export function deleteMasterDataRecord(
  records: MasterDataRecord[],
  id: string
): MasterDataRecord[] {
  const existing = records.find((r) => r.id === id);
  if (existing && !canDeleteMasterDataRecord(existing)) {
    throw new Error(
      `Cannot delete record in "${existing.status}" status. Only Draft records can be deleted.`
    );
  }
  return records.filter((r) => r.id !== id);
}

export function getInitialMasterDataSeed(): MasterDataRecord[] {
  return [
    {
      id: 'md-seed-npd-1',
      tab: 'new_products',
      dummyCode: 'NPD-2026-001',
      name: 'Dove Scalp Detox Serum 150ml',
      category: 'Personal Care',
      sopGroup: 'Hair Care',
      brand: 'Dove',
      likeItemSku: 'Dove Nourishing Shampoo',
      launchDate: '2026-03-01',
      upliftPct: 12,
      status: 'Approved',
      createdAt: '2026-11-10T09:15:00.000Z',
      updatedAt: '2026-11-14T14:20:00.000Z',
      createdBy: 'Nishtha Agarwal',
      history: [
        {
          id: 'h-1',
          action: 'Created',
          status: 'Draft',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-10T09:15:00.000Z',
        },
        {
          id: 'h-2',
          action: 'Moved to Submitted',
          status: 'Submitted',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-12T11:00:00.000Z',
        },
        {
          id: 'h-3',
          action: 'Moved to Approved',
          status: 'Approved',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-14T14:20:00.000Z',
        },
      ],
    },
    {
      id: 'md-seed-tr-1',
      tab: 'transitions',
      oldSkuOrDummyCode: 'NPD-2026-002',
      newSku: 'SKU-DOVE-450ML-R2',
      effectiveDate: '2026-06-01',
      historyTransferPct: 100,
      notes: 'Dummy NPD code transition to SAP material code',
      status: 'Submitted',
      createdAt: '2026-11-15T10:30:00.000Z',
      updatedAt: '2026-11-16T08:45:00.000Z',
      createdBy: 'Nishtha Agarwal',
      history: [
        {
          id: 'h-4',
          action: 'Created',
          status: 'Draft',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-15T10:30:00.000Z',
        },
        {
          id: 'h-5',
          action: 'Moved to Submitted',
          status: 'Submitted',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-16T08:45:00.000Z',
        },
      ],
    },
    {
      id: 'md-seed-pc-1',
      tab: 'product_changes',
      changeType: 'pack_size',
      sku: 'Dove Nourishing Shampoo 200ml',
      skuCode: 'fu_dove_sh_200',
      currentValue: '200ml',
      newValue: '180ml',
      description: 'Dove Nourishing Shampoo 200ml — Pack size change from 200ml to 180ml',
      effectiveDate: '2026-08-01',
      status: 'Draft',
      createdAt: '2026-11-16T11:00:00.000Z',
      updatedAt: '2026-11-16T11:00:00.000Z',
      createdBy: 'Nishtha Agarwal',
      history: [
        {
          id: 'h-6',
          action: 'Created',
          status: 'Draft',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-16T11:00:00.000Z',
        },
      ],
    },
    {
      id: 'md-seed-eol-1',
      tab: 'end_of_life',
      sku: 'SKU-KNORR-SOUP-LEGACY',
      lastSaleMonth: '2026-12',
      replacementSku: 'SKU-KNORR-SOUP-V2',
      reason: 'Formula & packaging consolidation',
      status: 'Draft',
      createdAt: '2026-11-17T09:00:00.000Z',
      updatedAt: '2026-11-17T09:00:00.000Z',
      createdBy: 'Nishtha Agarwal',
      history: [
        {
          id: 'h-7',
          action: 'Created',
          status: 'Draft',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-17T09:00:00.000Z',
        },
      ],
    },
    {
      id: 'md-seed-cust-1',
      tab: 'customer_planning',
      actionType: 'move_apg',
      customer: 'Blinkit',
      fromApg: 'E-commerce',
      toApg: 'Quick commerce',
      effectiveDate: '2026-04-01',
      historyTransferPct: 100,
      status: 'Submitted',
      createdAt: '2026-11-18T09:00:00.000Z',
      updatedAt: '2026-11-18T10:15:00.000Z',
      createdBy: 'Nishtha Agarwal',
      history: [
        {
          id: 'h-8',
          action: 'Created',
          status: 'Draft',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-18T09:00:00.000Z',
        },
        {
          id: 'h-9',
          action: 'Moved to Submitted',
          status: 'Submitted',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-18T10:15:00.000Z',
        },
      ],
    },
    {
      id: 'md-seed-uom-1',
      tab: 'uom',
      sku: 'Dove Nourishing Shampoo',
      baseUom: 'Units',
      unitsPerCase: 12,
      kgOrLPerUnit: 0.25,
      newBaseUom: 'Units',
      newUnitsPerCase: 16,
      newKgOrLPerUnit: 0.25,
      effectiveDate: '2026-05-01',
      status: 'Draft',
      createdAt: '2026-11-19T09:00:00.000Z',
      updatedAt: '2026-11-19T09:00:00.000Z',
      createdBy: 'Nishtha Agarwal',
      history: [
        {
          id: 'h-10',
          action: 'Created',
          status: 'Draft',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-19T09:00:00.000Z',
        },
      ],
    },
    {
      id: 'md-seed-lp-1',
      tab: 'list_price',
      sku: 'Surf Excel Matic Liquid 1L',
      apg: 'Modern trade',
      currentPricePerCase: 2400,
      newPricePerCase: 2592,
      pctChange: 8,
      validFrom: '2026-06-01',
      status: 'Approved',
      createdAt: '2026-11-20T09:00:00.000Z',
      updatedAt: '2026-11-21T11:30:00.000Z',
      createdBy: 'Nishtha Agarwal',
      history: [
        {
          id: 'h-11',
          action: 'Created',
          status: 'Draft',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-20T09:00:00.000Z',
        },
        {
          id: 'h-12',
          action: 'Moved to Submitted',
          status: 'Submitted',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-20T14:00:00.000Z',
        },
        {
          id: 'h-13',
          action: 'Moved to Approved',
          status: 'Approved',
          userName: 'Nishtha Agarwal',
          timestamp: '2026-11-21T11:30:00.000Z',
        },
      ],
    },
  ];
}

export interface HierarchyNodeLike {
  id: string;
  name: string;
  level: number;
  parentId: string | null;
}

export interface ComboPackLike {
  id: string;
  name: string;
  code: string;
  components: Array<{ name: string; code: string }>;
}

export interface MasterDataHeaderFilters {
  categories: string[];
  brands: string[];
}

export interface MasterDataLocalFilters {
  search: string;
  status: MasterDataStatus | 'all';
  apg: string;
}

export const MASTER_DATA_UNSCOPED_APG_VALUE = '__all_apgs__';

export const DEFAULT_MASTER_DATA_HEADER_FILTERS: MasterDataHeaderFilters = {
  categories: [],
  brands: [],
};

export const DEFAULT_MASTER_DATA_LOCAL_FILTERS: MasterDataLocalFilters = {
  search: '',
  status: 'all',
  apg: 'all',
};

export interface ProductHierarchyIndex {
  categories: string[];
  allBrands: string[];
  brandsByCategory: Record<string, string[]>;
  brandToCategory: Record<string, string>;
  skuLookup: Array<{ key: string; category?: string; brand?: string }>;
  exactSkuMap: Map<string, { category?: string; brand?: string }>;
}

export function buildProductHierarchyIndex(nodes: HierarchyNodeLike[]): ProductHierarchyIndex {
  const byId = new Map<string, HierarchyNodeLike>();
  for (const node of nodes) {
    byId.set(node.id, node);
  }

  const findAncestor = (node: HierarchyNodeLike, targetLevel: number): HierarchyNodeLike | undefined => {
    let curr: HierarchyNodeLike | undefined = node;
    while (curr) {
      if (curr.level === targetLevel) return curr;
      curr = curr.parentId ? byId.get(curr.parentId) : undefined;
    }
    return undefined;
  };

  const categories: string[] = [];
  const allBrands: string[] = [];
  const brandsByCategory: Record<string, string[]> = {};
  const brandToCategory: Record<string, string> = {};
  const exactSkuMap = new Map<string, { category?: string; brand?: string }>();
  const skuLookup: Array<{ key: string; category?: string; brand?: string }> = [];

  for (const node of nodes) {
    if (node.level === 1 && !categories.includes(node.name)) {
      categories.push(node.name);
      brandsByCategory[node.name] = [];
    }
  }

  for (const node of nodes) {
    if (node.level === 3) {
      if (!allBrands.includes(node.name)) {
        allBrands.push(node.name);
      }
      const cat = findAncestor(node, 1);
      if (cat) {
        brandToCategory[node.name.toLowerCase()] = cat.name;
        if (!brandsByCategory[cat.name]) brandsByCategory[cat.name] = [];
        if (!brandsByCategory[cat.name].includes(node.name)) {
          brandsByCategory[cat.name].push(node.name);
        }
      }
    }
  }

  for (const node of nodes) {
    if (node.level >= 3) {
      const cat = findAncestor(node, 1)?.name;
      const brand = findAncestor(node, 3)?.name;
      const info = { category: cat, brand };
      const nameKey = node.name.trim().toLowerCase();
      const idKey = node.id.trim().toLowerCase();
      if (nameKey && !exactSkuMap.has(nameKey)) exactSkuMap.set(nameKey, info);
      if (idKey && !exactSkuMap.has(idKey)) exactSkuMap.set(idKey, info);
      if (node.level >= 4 && nameKey) {
        skuLookup.push({ key: nameKey, ...info });
      }
    }
  }

  return {
    categories,
    allBrands,
    brandsByCategory,
    brandToCategory,
    skuLookup,
    exactSkuMap,
  };
}

export function getBrandsForCategories(
  index: ProductHierarchyIndex,
  selectedCategories: string[]
): string[] {
  if (selectedCategories.length === 0) return index.allBrands;
  const set = new Set<string>();
  for (const cat of selectedCategories) {
    const list = index.brandsByCategory[cat] || [];
    for (const b of list) set.add(b);
  }
  return index.allBrands.filter((b) => set.has(b));
}

function resolveProductFromText(
  rawText: string | undefined,
  index: ProductHierarchyIndex
): { category?: string; brand?: string } {
  const text = (rawText || '').trim().toLowerCase();
  if (!text) return {};

  const exact = index.exactSkuMap.get(text);
  if (exact) return exact;

  for (const entry of index.skuLookup) {
    if (entry.key.includes(text) || text.includes(entry.key)) {
      return { category: entry.category, brand: entry.brand };
    }
  }

  for (const brand of index.allBrands) {
    const brandLower = brand.toLowerCase();
    if (text.includes(brandLower)) {
      return {
        category: index.brandToCategory[brandLower],
        brand,
      };
    }
  }

  return {};
}

export function resolveRecordProduct(
  record: MasterDataRecord,
  index: ProductHierarchyIndex,
  newProductByDummyCode?: Map<string, { category: string; brand: string }>
): { category?: string; brand?: string } {
  if (record.tab === 'new_products') {
    return { category: record.category, brand: record.brand };
  }
  if (record.tab === 'customer_planning') {
    return {};
  }
  if (record.tab === 'transitions') {
    const dummyMatch = newProductByDummyCode?.get(record.oldSkuOrDummyCode.trim().toUpperCase());
    if (dummyMatch) return dummyMatch;
    const fromNew = resolveProductFromText(record.newSku, index);
    if (fromNew.category || fromNew.brand) return fromNew;
    return resolveProductFromText(record.oldSkuOrDummyCode, index);
  }
  if (record.tab === 'product_changes') {
    const byCode = resolveProductFromText(record.skuCode, index);
    if (byCode.category || byCode.brand) return byCode;
    return resolveProductFromText(record.sku, index);
  }
  if (record.tab === 'end_of_life') {
    const bySku = resolveProductFromText(record.sku, index);
    if (bySku.category || bySku.brand) return bySku;
    return resolveProductFromText(record.replacementSku, index);
  }
  if (record.tab === 'uom') {
    return resolveProductFromText(record.sku, index);
  }
  if (record.tab === 'list_price') {
    return resolveProductFromText(record.sku, index);
  }
  return {};
}

function buildDummyCodeMap(
  records: MasterDataRecord[]
): Map<string, { category: string; brand: string }> {
  const map = new Map<string, { category: string; brand: string }>();
  for (const r of records) {
    if (r.tab === 'new_products' && r.dummyCode) {
      map.set(r.dummyCode.trim().toUpperCase(), {
        category: r.category,
        brand: r.brand,
      });
    }
  }
  return map;
}

export function matchesMasterDataHeaderFilters(
  record: MasterDataRecord,
  header: MasterDataHeaderFilters,
  index: ProductHierarchyIndex,
  newProductByDummyCode?: Map<string, { category: string; brand: string }>
): boolean {
  if (header.categories.length === 0 && header.brands.length === 0) return true;
  if (record.tab === 'customer_planning') return true;

  const { category, brand } = resolveRecordProduct(record, index, newProductByDummyCode);
  if (header.categories.length > 0) {
    if (!category || !header.categories.some((c) => c.toLowerCase() === category.toLowerCase())) {
      return false;
    }
  }
  if (header.brands.length > 0) {
    if (!brand || !header.brands.some((b) => b.toLowerCase() === brand.toLowerCase())) {
      return false;
    }
  }
  return true;
}

function getRecordSearchText(record: MasterDataRecord): string {
  const base = [record.status, record.createdBy];
  switch (record.tab) {
    case 'new_products':
      return [...base, record.dummyCode, record.name, record.category, record.sopGroup, record.brand, record.likeItemSku, record.launchDate].join(' ');
    case 'transitions':
      return [...base, record.oldSkuOrDummyCode, record.newSku, record.effectiveDate, record.notes || ''].join(' ');
    case 'product_changes':
      return [...base, record.changeType, record.sku, record.skuCode, record.currentValue, record.newValue, record.description, record.effectiveDate].join(' ');
    case 'end_of_life':
      return [...base, record.sku, record.lastSaleMonth, record.replacementSku || '', record.reason].join(' ');
    case 'customer_planning':
      return [...base, record.actionType, record.customer, record.fromApg || '', record.toApg, record.effectiveDate].join(' ');
    case 'uom':
      return [...base, record.sku, record.baseUom, record.newBaseUom, record.effectiveDate].join(' ');
    case 'list_price':
      return [...base, record.sku, record.apg || 'All APGs', record.validFrom].join(' ');
  }
}

export function filterMasterDataRecords(
  records: MasterDataRecord[],
  header: MasterDataHeaderFilters,
  local: MasterDataLocalFilters,
  index: ProductHierarchyIndex,
  allRecordsForLookup?: MasterDataRecord[]
): MasterDataRecord[] {
  const dummyMap = buildDummyCodeMap(allRecordsForLookup ?? records);
  const query = local.search.trim().toLowerCase();

  return records.filter((record) => {
    if (!matchesMasterDataHeaderFilters(record, header, index, dummyMap)) {
      return false;
    }
    if (local.status !== 'all' && record.status !== local.status) {
      return false;
    }
    if (local.apg !== 'all') {
      if (record.tab === 'customer_planning') {
        if (record.fromApg !== local.apg && record.toApg !== local.apg) {
          return false;
        }
      } else if (record.tab === 'list_price') {
        if (local.apg === MASTER_DATA_UNSCOPED_APG_VALUE) {
          if (record.apg) return false;
        } else if (record.apg !== local.apg) {
          return false;
        }
      }
    }
    if (query && !getRecordSearchText(record).toLowerCase().includes(query)) {
      return false;
    }
    return true;
  });
}

export function filterComboPacks<T extends ComboPackLike>(
  combos: T[],
  header: MasterDataHeaderFilters,
  search: string,
  index: ProductHierarchyIndex
): T[] {
  const query = search.trim().toLowerCase();
  const hasHeader = header.categories.length > 0 || header.brands.length > 0;

  return combos.filter((combo) => {
    if (hasHeader) {
      const candidates = [
        combo.name,
        combo.code,
        ...combo.components.flatMap((c) => [c.name, c.code]),
      ];
      const matched = candidates.some((text) => {
        const { category, brand } = resolveProductFromText(text, index);
        const catOk =
          header.categories.length === 0 ||
          (!!category && header.categories.some((c) => c.toLowerCase() === category.toLowerCase()));
        const brandOk =
          header.brands.length === 0 ||
          (!!brand && header.brands.some((b) => b.toLowerCase() === brand.toLowerCase()));
        return catOk && brandOk;
      });
      if (!matched) return false;
    }

    if (query) {
      const haystack = [
        combo.name,
        combo.code,
        ...combo.components.flatMap((c) => [c.name, c.code]),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}
