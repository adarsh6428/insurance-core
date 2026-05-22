/**
 * PaymentStep Types - Re-export from shared location
 * Maintained for backward compatibility
 */
import type { ParsedPremiumData } from '@/services/quoteCalculationService'

// Re-export from shared location
export type {
    PaymentMethodType,
    PaymentMethodConfig,
    PaymentDetails,
    DepositAccount,
} from '@/components/shared/Payment'

// PaymentStep-specific props (not in shared)
import type { PaymentDetails } from '@/components/shared/Payment'

/** Server-confirmed receipt info from getProposalInfo */
export interface ReceiptInfo {
    receiptId: string
    receiptStatus: string
    instrument: string
    /** Amount from receiptmappings.allotedamount (server-confirmed) */
    amount: number
    effectiveDate: string
    instrumentNo?: string
    /** Bank name (for cheque/DD) */
    bankName?: string
}

/** Shape of payment-related form data */
export type PaymentFormData = {
    payment?: PaymentDetails
    premiumAmount?: number
    premiumData?: ParsedPremiumData
    proposerName?: string
    policyIssuanceStatus?: 'success' | 'failed'
    receiptInfo?: ReceiptInfo
}

export interface PaymentStepProps {
    /** Form data — optional when inside FormProvider (reads from useFormContext) */
    formData?: PaymentFormData
    /** Update handler — optional when inside FormProvider (writes via form.setValue) */
    updateFormData?: (updates: Record<string, unknown>) => void
    onProceedToPolicy?: () => void
}
