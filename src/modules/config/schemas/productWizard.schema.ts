import { z } from 'zod'

const transactionApplicableSchema = z.object({
    quotation: z.boolean(),
    policy: z.boolean(),
    endorsement: z.boolean(),
    claim: z.boolean(),
    renewal: z.boolean(),
})

export const productWizardSchema = z.object({
    producttype: z.enum(['PRODUCT', 'RIDER', 'COMBO']),
    productname: z.string().trim().min(1, 'Product name is required'),
    productcode: z.string(),
    uin: z.string(),
    lobcode: z.string().min(1, 'Line of business is required'),
    sublobcode: z.string().min(1, 'Sub LOB is required'),
    effectivedate: z.string(),
    expirydate: z.string(),
    description: z.string(),
    imageurl: z.string(),
    islocked: z.boolean(),
    iskypapplicable: z.boolean(),
    iscisapplicable: z.boolean(),
    ispasaapplicable: z.boolean(),
    istransactionapplicable: transactionApplicableSchema,
    riskItems: z.array(z.string()),
    coverages: z.array(z.string()),
})

export type ProductWizardFormData = z.infer<typeof productWizardSchema>
