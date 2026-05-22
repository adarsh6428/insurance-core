/**
 * Reinsurer bank account schema
 */
import { z } from 'zod'
import { swiftCodeSchema, ifscCodeSchema } from '../../../../schemas/common'

export const reinsurerBankAccountSchema = z.object({
    accountType: z.enum(['SETTLEMENT', 'CLAIMS', 'PREMIUM']),
    bankName: z.string().trim().min(1, 'Bank name is required'),
    accountNumber: z.string().trim().min(1, 'Account number is required'),
    accountName: z.string().trim().min(1, 'Account holder name is required'),
    bankCode: z.string(),
    branchCode: z.string(),
    branchName: z.string(),
    currencyId: z.number().nullable(),
    ibanNumber: z.string(),
    swiftCode: swiftCodeSchema,
    ifscCode: ifscCodeSchema,
    isDefault: z.boolean(),
    status: z.enum(['ACTIVE', 'INACTIVE']),
})

export type ReinsurerBankAccountFormData = z.infer<
    typeof reinsurerBankAccountSchema
>
