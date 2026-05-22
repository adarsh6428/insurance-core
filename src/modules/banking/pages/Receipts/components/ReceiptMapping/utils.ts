/**
 * ReceiptMapping utilities - shared helpers for allocation validation
 */
import type { AllocationEntry } from '@/types/receipt.types';

/** Check if reference type is a financial account (CD/BG/CL) */
export const isFinancialAccountType = (type: string): boolean => {
  const upperType = type.toUpperCase();
  return (
    upperType.includes('CASHDEPOSIT') || upperType === 'CHDP' ||
    upperType.includes('BANKGUARANTEE') || upperType === 'BKGT' ||
    upperType.includes('CREDITLINE') || upperType === 'CRLN'
  );
};

/** Get max allocatable amount based on reference type */
export const getMaxAllocatable = (alloc: AllocationEntry): number => {
  if (isFinancialAccountType(alloc.referencetype)) {
    // For CD/BG/CL: max is available capacity (limit - balance)
    // If limit is not defined, no restriction (can add any amount)
    if (alloc.limitamount === undefined || alloc.limitamount === null) {
      return Infinity;
    }
    const limit = alloc.limitamount;
    const balance = alloc.balanceamount ?? 0;
    return Math.max(0, limit - balance);
  }
  // For policies/proposals/endorsements: max is due amount
  return alloc.dueamount;
};
