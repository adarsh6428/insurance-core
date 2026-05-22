import React, { lazy, Suspense, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/utils/apiClient';
import { API_ENDPOINTS } from '@/constants/api';
import { SectionLoader } from '@/components/ui';
import { GenericInputEditor } from './GenericInputEditor';
import type { IReviewModeProps } from './types';

interface ReviewFormResolverProps {
  transactionCode: string;
  reviewData: Record<string, unknown>;
  onSave: (data: Record<string, unknown>) => Promise<void>;
  onCancel: () => void;
  isSaving: boolean;
  transactionLabel: string;
  /** When true, renders form in read-only view mode */
  readOnly?: boolean;
}

// Each entry maps keyword patterns (matched against normalized transactionname with spaces removed)
// to its lazy form component. Multiple keywords allow matching variations like
// "Receipt Collection", "Save Receipt", "Update Receipt" etc.
const ENTITY_FORM_ENTRIES: Array<{
  keywords: string[];
  component: React.LazyExoticComponent<React.ComponentType<IReviewModeProps>>;
}> = [
  {
    keywords: ['savereceipt', 'updatereceipt', 'receiptcollection'],
    component: lazy(() => import('@/modules/banking/pages/Receipts/SaveReceipt').then(m => ({ default: m.SaveReceipt as unknown as React.ComponentType<IReviewModeProps> }))),
  },
  {
    keywords: ['savecashdeposit', 'updatecashdeposit'],
    component: lazy(() => import('@/modules/banking/pages/CashDeposits/SaveCashDeposit').then(m => ({ default: m.SaveCashDeposit as unknown as React.ComponentType<IReviewModeProps> }))),
  },
  {
    keywords: ['payoutposting', 'savepayout'],
    component: lazy(() => import('@/modules/banking/pages/Payouts/SavePayout').then(m => ({ default: m.default as unknown as React.ComponentType<IReviewModeProps> }))),
  },
  {
    keywords: ['refundpayable', 'saverefund'],
    component: lazy(() => import('@/modules/banking/pages/Refunds/SaveRefund/index').then(m => ({ default: m.SaveRefund as unknown as React.ComponentType<IReviewModeProps> }))),
  },
  {
    keywords: ['savebankguarantee', 'updatebankguarantee'],
    component: lazy(() => import('@/modules/banking/pages/BankGuarantees/SaveBankGuarantee').then(m => ({ default: m.SaveBankGuarantee as unknown as React.ComponentType<IReviewModeProps> }))),
  },
  {
    keywords: ['savecreditline', 'updatecreditline', 'enhancecreditline'],
    component: lazy(() => import('@/modules/banking/pages/CreditLines/SaveCreditLine').then(m => ({ default: m.SaveCreditLine as unknown as React.ComponentType<IReviewModeProps> }))),
  },
  {
    keywords: ['savestampduty', 'updatestamp', 'deletestampduty'],
    component: lazy(() => import('@/modules/banking/pages/StampDuty/SaveStampDuty/index').then(m => ({ default: m.SaveStampDuty as unknown as React.ComponentType<IReviewModeProps> }))),
  },
];

interface TransactionInfo {
  transactioncode: string;
  transactionname: string;
}

/**
 * Resolves a transactioncode to the appropriate entity form component.
 * Rendered inside the edit modal — form is always in edit mode.
 * Falls back to GenericInputEditor for unrecognized transaction codes.
 */
export const ReviewFormResolver: React.FC<ReviewFormResolverProps> = ({
  transactionCode,
  reviewData,
  onSave,
  onCancel,
  isSaving,
  transactionLabel,
  readOnly = false,
}) => {
  // Fetch transaction info for this transactioncode
  const { data: transactionList } = useQuery({
    queryKey: ['transactionMaster', transactionCode],
    queryFn: async () => {
      const response = await apiClient.post<{ response: TransactionInfo[] }>(
        API_ENDPOINTS.TRANSACTIONMASTER.GET_ALL,
        { filterparam: { transactioncode: transactionCode } }
      );
      return response.data?.response || [];
    },
    staleTime: 10 * 60 * 1000, // Cache for 10 minutes
    enabled: !!transactionCode,
  });

  // Resolve transactioncode -> matching form component
  const FormComponent = useMemo(() => {
    if (!transactionList || transactionList.length === 0) return null;

    const entry = transactionList[0];
    if (!entry?.transactionname) return null;

    // Normalize: "Save Cash Deposit" -> "savecashdeposit"
    const name = entry.transactionname.toLowerCase().replace(/\s+/g, '');

    // Match normalized name against keyword patterns
    for (const { keywords, component } of ENTITY_FORM_ENTRIES) {
      if (keywords.some(kw => name === kw || name.includes(kw))) return component;
    }

    return null;
  }, [transactionList]);

  if (FormComponent) {
    return (
      <Suspense fallback={<SectionLoader />}>
        <FormComponent
          mode="review"
          reviewData={reviewData}
          onSave={onSave}
          onCancel={onCancel}
          isSaving={isSaving}
          readOnly={readOnly}
        />
      </Suspense>
    );
  }

  // Fallback: GenericInputEditor for unrecognized transaction codes
  return (
    <GenericInputEditor
      initialData={reviewData}
      onSave={onSave}
      onCancel={onCancel}
      isSaving={isSaving}
      transactionLabel={transactionLabel}
      readOnly={readOnly}
    />
  );
};
