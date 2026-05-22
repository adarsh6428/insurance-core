import { z } from 'zod'

export const modeMasterSchema = z.object({
    keyworddisplay: z.string().trim().min(1, 'Keyword display is required'),
    keywordvalue: z.string().trim().min(1, 'Keyword value is required'),
    keyworddescription: z.string(),
    defaultselected: z.boolean(),
})

export type ModeMasterFormData = z.infer<typeof modeMasterSchema>

export const MODE_DEFAULT_VALUES: ModeMasterFormData = {
    keyworddisplay: '',
    keywordvalue: '',
    keyworddescription: '',
    defaultselected: false,
}
