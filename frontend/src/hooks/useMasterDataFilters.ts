import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  buildProductHierarchyIndex,
  DEFAULT_MASTER_DATA_HEADER_FILTERS,
  getBrandsForCategories,
  MasterDataHeaderFilters,
} from '@shared/masterData';
import { metaService } from '../services/metaService';
import { useMasterDataNavStore } from '../pages/masterData/sections';
import { HierarchyNode } from '../types';

export function useMasterDataHierarchyIndex() {
  const { data: productNodes = [] } = useQuery<HierarchyNode[]>({
    queryKey: ['hierarchy', 'product'],
    queryFn: () => metaService.getHierarchy(),
  });

  return useMemo(() => buildProductHierarchyIndex(productNodes), [productNodes]);
}

export function useMasterDataHeaderFilters() {
  const activeSectionId = useMasterDataNavStore((s) => s.activeSectionId);
  const categories = useMasterDataNavStore((s) => s.categories);
  const brands = useMasterDataNavStore((s) => s.brands);
  const setCategories = useMasterDataNavStore((s) => s.setCategories);
  const setBrands = useMasterDataNavStore((s) => s.setBrands);
  const clearHeaderFilters = useMasterDataNavStore((s) => s.clearHeaderFilters);

  const hierarchyIndex = useMasterDataHierarchyIndex();
  const isDisabled = activeSectionId === 'customer';

  const brandOptions = useMemo(
    () => getBrandsForCategories(hierarchyIndex, categories),
    [hierarchyIndex, categories]
  );

  const handleCategoriesChange = (nextCategories: string[]) => {
    const allowedBrands = getBrandsForCategories(hierarchyIndex, nextCategories);
    setCategories(nextCategories, allowedBrands);
  };

  const headerFilters: MasterDataHeaderFilters = useMemo(
    () => (isDisabled ? DEFAULT_MASTER_DATA_HEADER_FILTERS : { categories, brands }),
    [isDisabled, categories, brands]
  );

  return {
    activeSectionId,
    isDisabled,
    categories,
    brands,
    categoryOptions: hierarchyIndex.categories,
    brandOptions,
    headerFilters,
    hierarchyIndex,
    setCategories: handleCategoriesChange,
    setBrands,
    clearHeaderFilters,
  };
}

