import { ClipboardList, Package, Users, Scale, IndianRupee, LucideIcon } from 'lucide-react';
import { create } from 'zustand';
import { labels } from '../../constants/labels';

export type MasterDataSectionId = 'catalog' | 'packs' | 'customer' | 'uom' | 'list_price';

export interface MasterDataSection {
  id: MasterDataSectionId;
  label: string;
  short: string;
  icon: LucideIcon;
}

export const MASTER_DATA_SECTIONS: MasterDataSection[] = [
  {
    id: 'catalog',
    label: labels.masterData.sections.catalog.label,
    short: labels.masterData.sections.catalog.short,
    icon: ClipboardList,
  },
  {
    id: 'packs',
    label: labels.masterData.sections.packs.label,
    short: labels.masterData.sections.packs.short,
    icon: Package,
  },
  {
    id: 'customer',
    label: labels.masterData.sections.customer.label,
    short: labels.masterData.sections.customer.short,
    icon: Users,
  },
  {
    id: 'uom',
    label: labels.masterData.sections.uom.label,
    short: labels.masterData.sections.uom.short,
    icon: Scale,
  },
  {
    id: 'list_price',
    label: labels.masterData.sections.listPrice.label,
    short: labels.masterData.sections.listPrice.short,
    icon: IndianRupee,
  },
];

export const DEFAULT_MASTER_DATA_SECTION: MasterDataSectionId = 'catalog';

export const isValidMasterDataSection = (value: string | null | undefined): value is MasterDataSectionId =>
  Boolean(value && MASTER_DATA_SECTIONS.some((s) => s.id === value));

export const getMasterDataSectionFromSearch = (search?: string): MasterDataSectionId => {
  if (typeof window === 'undefined' && search === undefined) {
    return DEFAULT_MASTER_DATA_SECTION;
  }
  const params = new URLSearchParams(search ?? window.location.search);
  const section = params.get('section');
  return isValidMasterDataSection(section) ? section : DEFAULT_MASTER_DATA_SECTION;
};

interface MasterDataNavStore {
  activeSectionId: MasterDataSectionId;
  setActiveSectionId: (id: MasterDataSectionId) => void;
}

export const useMasterDataNavStore = create<MasterDataNavStore>((set) => ({
  activeSectionId: getMasterDataSectionFromSearch(),
  setActiveSectionId: (id) => set({ activeSectionId: id }),
}));

export const selectMasterDataSection = (sectionId: string) => {
  const validId: MasterDataSectionId = isValidMasterDataSection(sectionId)
    ? sectionId
    : DEFAULT_MASTER_DATA_SECTION;
  useMasterDataNavStore.getState().setActiveSectionId(validId);
  if (typeof window !== 'undefined') {
    const url = new URL(window.location.href);
    url.searchParams.set('section', validId);
    url.hash = '';
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
  }
};
