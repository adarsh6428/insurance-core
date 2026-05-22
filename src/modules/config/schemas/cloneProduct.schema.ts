import { z } from 'zod'

export const createCloneProductSchema = (sourceProductName: string) =>
    z.object({
        newProductName: z
            .string()
            .trim()
            .min(1, 'Product name is required')
            .min(3, 'Product name must be at least 3 characters')
            .refine(
                (name) => name !== sourceProductName,
                'New product name must be different from the source'
            ),
    })

export type CloneProductFormData = z.infer<
    ReturnType<typeof createCloneProductSchema>
>
