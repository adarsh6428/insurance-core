import { z } from 'zod'

export const ruleMasterSchema = z.object({
    accruleid: z.string().min(1, 'Rule ID is required'),
    acccode: z.string().min(1, 'Code is required'),
    accrulename: z.string().min(1, 'Rule name is required'),
    metadata: z.string(),
    keywordconfig: z.string(),
})

export type RuleMasterFormData = z.infer<typeof ruleMasterSchema>

export const ruleEntrySchema = z.object({
    ledgercode: z.string().min(1, 'Ledger is required'),
    accountingtransactiontype: z.enum(['DR', 'CR']),
    accountingkeyword: z.string().min(1, 'Amount keyword is required'),
    evalaccountingkeyword: z.boolean(),
    sequence: z.number().min(1, 'Sequence is required'),
    coagroupcode: z.string(),
    stakeholderkeyword: z.string(),
    keywordconfig: z.string(),
})

export type RuleEntryFormData = z.infer<typeof ruleEntrySchema>
