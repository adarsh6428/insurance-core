/**
 * SaveCreditLine Types
 * FormData and FormErrors are now defined in ./schema.ts via Zod inference
 */

export type PartyType = 'CUST' | 'AGNT' | 'FNCR'

// Re-export form data type from Zod schema
export type { CreditLineFormData as FormData } from './schema'

// RMDetail is used by the shared RMDetailsRepeater component
export interface RMDetail {
    id: string
    rmid: string
    rmname: string
}
