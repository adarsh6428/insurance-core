/**
 * LimitsManager Component Types
 * Shared types for limit management components
 */
import type { FinancialAccountLimit } from '@/types/financialInstruments.types';

// Component prop types
export interface LimitsTableProps {
  limits: FinancialAccountLimit[];
  accountType: string;
  accountNo: string;
  onEdit?: (limit: FinancialAccountLimit) => void;
  onDelete?: (limitNo: string) => void;
  onAdd?: () => void;
  isLoading?: boolean;
}


// Sort configuration
export type LimitSortField = 'limitamount' | 'limitutilisationtype' | 'startdate' | 'status';
export type SortDirection = 'asc' | 'desc';

export interface SortConfig {
  field: LimitSortField;
  direction: SortDirection;
}

// Filter configuration
export interface LimitFilters {
  type?: string;
  status?: string;
  lob?: string;
}
