import { z } from 'zod'

export const masterEntrySchema = z.object({
    keyword: z.string().trim().min(1, 'Keyword is required'),
    keyworddisplay: z.string().trim().min(1, 'Keyword display is required'),
    keywordvalue: z.string().trim().min(1, 'Keyword value is required'),
    keyworddescription: z.string(),
    defaultselected: z.boolean(),
})

export type MasterEntryData = z.infer<typeof masterEntrySchema>

export const DEFAULT_ENTRY: MasterEntryData = {
    keyword: '',
    keyworddisplay: '',
    keywordvalue: '',
    keyworddescription: '',
    defaultselected: false,
}

export const masterEditSchema = z.object({
    entries: z.array(masterEntrySchema).min(1),
})

export type MasterEditFormData = z.infer<typeof masterEditSchema>

export const DEFAULT_VALUES: MasterEditFormData = {
    entries: [{ ...DEFAULT_ENTRY }],
}
