import { z } from 'zod'

export const riProductConfigSchema = z.object({
    riproductgroupcode: z
        .string()
        .trim()
        .min(1, 'Product group code is required'),
    riproductgroupname: z
        .string()
        .trim()
        .min(1, 'Product group name is required'),
    description: z.string(),
    status: z.enum(['active', 'inactive']),
})

export type RIProductConfigFormData = z.infer<typeof riProductConfigSchema>
