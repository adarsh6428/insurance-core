import { z } from 'zod'

export const ledgerSchema = z.object({
    ledgercode: z.string().trim().min(1, 'Ledger code is required').max(20),
    ledgername: z.string().trim().min(1, 'Ledger name is required'),
    parentledgercode: z.string(),
    ledgertype: z.enum(['ASST', 'LBTY', 'INCM', 'EXPN']),
    ledgershortcode: z.string().trim().min(1, 'Short code is required').max(10),
    accountingledgercode: z
        .string()
        .trim()
        .min(1, 'Accounting ledger code is required')
        .max(20),
    ledgerselectioncriteria: z.string(),
    status: z.enum(['ACTV', 'INACTV']),
    metadata: z.string(),
})

export type LedgerFormData = z.infer<typeof ledgerSchema>
