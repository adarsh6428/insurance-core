/**
 * SaveBankGuarantee Types
 * FormData and FormErrors are now defined in ./schema.ts via Zod inference
 */
import type { CustomerType } from '@/types/financialInstruments.types'

// Re-export form data type from Zod schema
export type { BankGuaranteeFormData as FormData } from './schema'

// RMDetail is used by the shared RMDetailsRepeater component
export interface RMDetail {
    id: string
    rmid: string
    rmname: string
}

export type { CustomerType }
