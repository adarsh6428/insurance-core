import type { FinancialAccountBlock } from '@/types/financialInstruments.types';

export interface BlocksTableProps {
  blocks: FinancialAccountBlock[];
  accountType: string;
  accountNo: string;
  onRelease?: (blockNo: string) => void;
  onAdd?: () => void;
  isLoading?: boolean;
}

export interface BlockFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (blockData: Partial<FinancialAccountBlock>) => Promise<void>;
  accountType: 'ACD' | 'CCD' | 'FCD' | 'BG' | 'CL' | 'RECEIPT';
  accountNo: string;
  availableBalance?: number;
  isSubmitting?: boolean;
}

export interface BlockFilters {
  status?: 'BLKD' | 'RLSD' | 'UTIL';
  lob?: string;
  startDate?: string;
  endDate?: string;
}

export type SortField = 'startdate' | 'blockamount' | 'status';
export type SortDirection = 'asc' | 'desc';

export interface SortConfig {
  field: SortField;
  direction: SortDirection;
}
