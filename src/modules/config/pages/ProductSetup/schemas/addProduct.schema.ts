import { z } from 'zod'

export const createProductSchema = z
    .object({
        productname: z.string().trim().min(1, 'Product name is required'),
        productid: z.string().trim().min(1, 'Product ID is required'),
        lob: z.string().min(1, 'Line of Business is required'),
        sublob: z.string().min(1, 'Sub-LOB is required'),
        description: z.string(),
        effectivefromdate: z.string(),
        effectivetilldate: z.string(),
        imageurl: z.string(),
        url: z.string(),
        islocked: z.boolean(),
        status: z.string(),
        metadata: z.string(),
    })
    .refine(
        (data) => {
            if (data.metadata.trim()) {
                try {
                    JSON.parse(data.metadata)
                    return true
                } catch {
                    return false
                }
            }
            return true
        },
        { message: 'Invalid JSON format', path: ['metadata'] }
    )

export type CreateProductFormData = z.infer<typeof createProductSchema>

export const copyProductSchema = z.object({
    copyNewName: z.string().trim().min(1, 'Product name is required'),
    copyNewId: z.string().trim().min(1, 'Product ID is required'),
})

export type CopyProductFormData = z.infer<typeof copyProductSchema>
