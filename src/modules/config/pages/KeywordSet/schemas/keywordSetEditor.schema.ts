/**
 * Zod schema for the KeywordSet Editor form
 * Matches real API fields for UpsertKeywordSet
 */

import { z } from 'zod'

export const keywordSetEditorSchema = z.object({
    keywordsetcode: z
        .string()
        .trim()
        .min(1, 'Code is required')
        .max(100, 'Max 100 characters'),
    lob: z.string(),
    sublob: z.string(),
    productid: z.string(),
    transactioncode: z.string(),
    calcstep: z.string().min(1, 'Calc step is required'),
    fromeffectivedate: z.string().min(1, 'From effective date is required'),
    toeffectivedate: z.string(),
    fromversionid: z.string(),
    fromriderversionid: z.string(),
})

export type KeywordSetEditorFormData = z.infer<typeof keywordSetEditorSchema>

export const DEFAULT_EDITOR_VALUES: KeywordSetEditorFormData = {
    keywordsetcode: '',
    lob: '',
    sublob: '',
    productid: '',
    transactioncode: '',
    calcstep: '',
    fromeffectivedate: '',
    toeffectivedate: '',
    fromversionid: '',
    fromriderversionid: '',
}
