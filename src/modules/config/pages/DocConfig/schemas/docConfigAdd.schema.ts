/**
 * Zod schema for the DocConfig Add modal (name-only form)
 */

import { z } from 'zod'

export const docConfigAddSchema = z.object({
    configdocname: z
        .string()
        .trim()
        .min(1, 'Document name is required')
        .max(200, 'Max 200 characters'),
})

export type DocConfigAddFormData = z.infer<typeof docConfigAddSchema>

export const DEFAULT_ADD_VALUES: DocConfigAddFormData = {
    configdocname: '',
}
