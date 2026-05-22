import { z } from 'zod'
import type { PennyDropStatus } from '@/modules/banking/components'

const bankDetailSchema = z.object({
    id: z.string(),
    accountnumber: z.string(),
    ifsccode: z.string(),
    micrno: z.string(),
    branchname: z.string(),
    bankname: z.string(),
    isprimary: z.boolean(),
    pennydropstatus: z.custom<PennyDropStatus>(),
    pennydropdate: z.string(),
    pennydropverified: z.boolean().optional(),
})

export const closeCashDepositSchema = z.object({
    bankDetails: z
        .array(bankDetailSchema)
        .min(1, 'At least one bank account is required')
        .refine((details) => details.some((b) => b.isprimary), {
            message: 'Please add a primary bank account',
        })
        .refine(
            (details) => {
                const primary = details.find((b) => b.isprimary)
                return !primary || !!primary.accountnumber
            },
            { message: 'Account number is required' }
        )
        .refine(
            (details) => {
                const primary = details.find((b) => b.isprimary)
                return !primary || !!primary.ifsccode
            },
            { message: 'IFSC code is required' }
        ),
})

export type CloseCashDepositFormData = z.infer<typeof closeCashDepositSchema>
