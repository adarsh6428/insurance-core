/**
 * Zod schema for the Add Header/Footer modal (single name field)
 */

import { z } from 'zod'

export const addHeaderFooterSchema = z.object({
    sectionname: z
        .string()
        .trim()
        .min(1, 'Name is required')
        .max(200, 'Max 200 characters'),
})

export type AddHeaderFooterFormData = z.infer<typeof addHeaderFooterSchema>

export const DEFAULT_HEADER_FOOTER_VALUES: AddHeaderFooterFormData = {
    sectionname: '',
}
