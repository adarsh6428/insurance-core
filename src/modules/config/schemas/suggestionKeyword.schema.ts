import { z } from 'zod'

export const suggestionKeywordSchema = z.object({
    setcodes: z.string(),
    suggestcodes: z.string(),
    prodtype: z.enum(['PRODUCT', 'RIDER']),
    productid: z.number(),
    suggestmethodid: z.string(),
    keyword: z.string().trim().min(1, 'Keyword is required'),
    keywordvalue: z.string().trim().min(1, 'Keyword value is required'),
    keywordtype: z.enum(['STRING', 'REPEATER']),
    sequenceno: z.number().min(1, 'Sequence must be at least 1'),
    usepackageconfigonly: z.boolean(),
    isformula: z.boolean(),
    addlcondition: z.string(),
    regcode: z.string(),
})

export type SuggestionKeywordFormData = z.infer<typeof suggestionKeywordSchema>
