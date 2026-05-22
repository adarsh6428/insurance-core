import { z } from 'zod'

// Schema for COA Group Code modal (KeywordEditModal)
export const groupCodeSchema = z.object({
    keywordvalue: z.string().trim().min(1, 'Code is required'),
    keyworddisplay: z.string().trim().min(1, 'Display Name is required'),
    keyworddescription: z.string(),
    status: z.string().min(1),
})
export type GroupCodeFormData = z.infer<typeof groupCodeSchema>

// Schema for COA Name modal (COANameEditModal)
export const coaNameSchema = z.object({
    keywordvalue: z.string().trim().min(1, 'Code is required'),
    keyworddisplay: z.string().trim().min(1, 'Display Name is required'),
    keyworddescription: z.string(),
    status: z.string().min(1),
    codelength: z.string(),
    defaultcode: z.string(),
})
export type COANameFormData = z.infer<typeof coaNameSchema>
