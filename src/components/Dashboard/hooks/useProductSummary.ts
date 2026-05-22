import { useMemo } from 'react';
import { useLobSubLobMaster } from '../../../hooks/queries/useLobSubLobMaster';
import { useProductsList } from '../../../hooks/queries/useProductsList';
import { getUniqueLobs } from '../../../services/lobService';
import type { LobOption } from '../../../services/lobService';
import type { ProductMaster } from '../../../services/productService';

// Palette for Product colors
const PRODUCT_COLORS = [
  'bg-primary-600',
  'bg-secondary-600',
  'bg-violet-600',
];

export interface ProductSummaryItem {
  name: string;
  count: number;
  percentage: number;
  color: string;
}

/**
 * Hook to fetch and aggregate product summary data (Product Catalog Summary)
 * Returns the top 3 LOBs by product count with percentages
 */
export const useProductSummary = () => {
  const { data: lobSubLobData = [], isLoading: isLoadingLobs } = useLobSubLobMaster();
  const { data: productMaster = [], isLoading: isLoadingProducts } = useProductsList();

  const productSummaryData = useMemo<ProductSummaryItem[]>(() => {
    const totalProducts = productMaster.length;
    const lobOptions = getUniqueLobs(lobSubLobData);

    if (lobOptions.length === 0) return [];

    // Count products for each LOB code
    const counts: Record<string, number> = {};
    productMaster.forEach((product: ProductMaster) => {
      const lobCode = product.lob;
      if (lobCode) {
        counts[lobCode] = (counts[lobCode] || 0) + 1;
      }
    });

    // Map counts to LOB Master names and sort by count descending
    const sortedItems = lobOptions.map((lob: LobOption) => {
      const count = counts[lob.value] || 0;
      return {
        name: lob.label,
        count,
        percentage: totalProducts > 0 ? Math.round((count / totalProducts) * 100) : 0,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

    // Assign colors based on final rank (Top 3)
    return sortedItems.map((item, index) => ({
      ...item,
      color: PRODUCT_COLORS[index % PRODUCT_COLORS.length],
    }));
  }, [lobSubLobData, productMaster]);

  return {
    productSummaryData,
    totalCount: productMaster.length,
    isLoading: isLoadingLobs || isLoadingProducts,
  };
};
