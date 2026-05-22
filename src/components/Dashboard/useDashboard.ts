import { useAuthStore } from '@/store/authStore';
import {
  useProductSummary,
  useQuickActions,
  useDashboardStats,
  useRecentApplications,
} from './hooks';

// Re-export types for backward compatibility
export type { ProductSummaryItem } from './hooks';
export type { QuotationItem, DashboardStat } from './hooks';
export type { RecentApplication } from './hooks';

/**
 * Composed hook that aggregates all dashboard data
 * Uses focused hooks for better separation of concerns
 */
export const useDashboard = () => {
  const { user } = useAuthStore();
  const isUW = user?.role === 'UW';

  // Product catalog summary (top 3 LOBs by product count)
  const {
    productSummaryData,
    totalCount,
    isLoading: isLoadingProducts,
  } = useProductSummary();

  // Quick action cards (role-based)
  const quickActions = useQuickActions();

  // Dashboard statistics and quotations data
  const {
    dashboardStats,
    quotations,
    isLoading: isLoadingStats,
  } = useDashboardStats();

  // Recent applications list
  const recentApplications = useRecentApplications(quotations);

  return {
    productSummaryData,
    totalCount,
    quickActions,
    dashboardStats,
    recentApplications,
    isLoading: isLoadingProducts || isLoadingStats,
    isUW,
    user,
  };
};
