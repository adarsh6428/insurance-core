import { z } from 'zod'

export const basicInformationSchema = z.object({
    productType: z.string().trim().min(1, 'Product type is required'),
    productId: z.string().trim().min(1, 'Product ID is required'),
    productName: z.string().trim().min(1, 'Product name is required'),
    version: z.string().trim().min(1, 'Version is required'),
    uin: z.string(),
    lob: z.string().min(1, 'LOB is required'),
    subLob: z.string(),
    launchDate: z.string().min(1, 'Launch date is required'),
    description: z.string(),
    isProductLocked: z.boolean(),
})

export type BasicInformationFormData = z.infer<typeof basicInformationSchema>
