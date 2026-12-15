import { ClipboardList, Package, Users, Scale, IndianRupee, LucideIcon } from 'lucide-react';
import { create } from 'zustand';
import {
  DEFAULT_MASTER_DATA_LOCAL_FILTERS,
  MasterDataLocalFilters,
  MasterDataTabId,
} from '@shared/masterData';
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

export const getMasterDataFiltersFromSearch = (
  search?: string
): { categories: string[]; brands: string[] } => {
  if (typeof window === 'undefined' && search === undefined) {
    return { categories: [], brands: [] };
  }
  const params = new URLSearchParams(search ?? window.location.search);
  return {
    categories: params.getAll('category').filter(Boolean),
    brands: params.getAll('brand').filter(Boolean),
  };
};

const syncMasterDataUrlParams = (
  sectionId: MasterDataSectionId,
  categories: string[],
  brands: string[]
) => {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.set('section', sectionId);
  url.searchParams.delete('category');
  url.searchParams.delete('brand');
  for (const c of categories) url.searchParams.append('category', c);
  for (const b of brands) url.searchParams.append('brand', b);
  url.hash = '';
  window.history.replaceState(null, '', `${url.pathname}${url.search}`);
};

interface MasterDataNavStore {
  activeSectionId: MasterDataSectionId;
  activeCatalogTab: MasterDataTabId;
  categories: string[];
  brands: string[];
  localFilters: MasterDataLocalFilters;
  setActiveSectionId: (id: MasterDataSectionId) => void;
  setActiveCatalogTab: (tab: MasterDataTabId) => void;
  setLocalFilters: (filters: MasterDataLocalFilters) => void;
  setHeaderFiltersFromUrl: (categories: string[], brands: string[]) => void;
  applyHeaderFilters: (categories: string[], brands: string[]) => void;
  setCategories: (categories: string[], allowedBrands?: string[]) => void;
  setBrands: (brands: string[]) => void;
  clearHeaderFilters: () => void;
}

const initialFilters = getMasterDataFiltersFromSearch();

export const useMasterDataNavStore = create<MasterDataNavStore>((set, get) => ({
  activeSectionId: getMasterDataSectionFromSearch(),
  activeCatalogTab: 'new_products',
  categories: initialFilters.categories,
  brands: initialFilters.brands,
  localFilters: { ...DEFAULT_MASTER_DATA_LOCAL_FILTERS },
  setActiveSectionId: (id) =>
    set((state) =>
      state.activeSectionId === id
        ? state
        : { activeSectionId: id, localFilters: { ...DEFAULT_MASTER_DATA_LOCAL_FILTERS } }
    ),
  setActiveCatalogTab: (activeCatalogTab) => set({ activeCatalogTab }),
  setLocalFilters: (localFilters) => set({ localFilters }),
  setHeaderFiltersFromUrl: (categories, brands) => set({ categories, brands }),
  applyHeaderFilters: (categories, brands) => {
    const nextCategories = [...categories];
    const nextBrands = [...brands];
    set({ categories: nextCategories, brands: nextBrands });
    syncMasterDataUrlParams(get().activeSectionId, nextCategories, nextBrands);
  },
  setCategories: (categories, allowedBrands) => {
    const prevBrands = get().brands;
    const nextBrands = allowedBrands
      ? prevBrands.filter((b) => allowedBrands.includes(b))
      : prevBrands;
    set({ categories, brands: nextBrands });
    syncMasterDataUrlParams(get().activeSectionId, categories, nextBrands);
  },
  setBrands: (brands) => {
    set({ brands });
    syncMasterDataUrlParams(get().activeSectionId, get().categories, brands);
  },
  clearHeaderFilters: () => {
    set({ categories: [], brands: [] });
    syncMasterDataUrlParams(get().activeSectionId, [], []);
  },
}));

export const selectMasterDataSection = (sectionId: string) => {
  const validId: MasterDataSectionId = isValidMasterDataSection(sectionId)
    ? sectionId
    : DEFAULT_MASTER_DATA_SECTION;
  useMasterDataNavStore.getState().setActiveSectionId(validId);
  const { categories, brands } = useMasterDataNavStore.getState();
  syncMasterDataUrlParams(validId, categories, brands);
};
