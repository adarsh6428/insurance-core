/**
 * Broker bank account schema
 */
import { z } from 'zod'
import { swiftCodeSchema, ifscCodeSchema } from '../../../../schemas/common'

export const brokerBankAccountSchema = z.object({
    accountType: z.enum(['COMMISSION', 'SETTLEMENT', 'PRIMARY']),
    bankName: z.string().trim().min(1, 'Bank name is required'),
    accountNumber: z.string().trim().min(1, 'Account number is required'),
    accountHolderName: z
        .string()
        .trim()
        .min(1, 'Account holder name is required')
        .max(100, 'Max 100 characters'),
    currency: z.string().trim().min(1, 'Currency is required'),
    branchName: z.string(),
    ifscCode: ifscCodeSchema,
    swiftCode: swiftCodeSchema,
    iban: z.string(),
    isPrimary: z.boolean(),
    isActive: z.boolean(),
})

export type BrokerBankAccountFormData = z.infer<typeof brokerBankAccountSchema>
