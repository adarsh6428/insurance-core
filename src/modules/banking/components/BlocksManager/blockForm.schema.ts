import { z } from 'zod'

const referenceItemSchema = z.object({
    id: z.string(),
    key: z.string(),
    value: z.string(),
})

export const blockFormSchema = z.object({
    // Shared fields
    currencycode: z.string(),
    startdate: z.string().min(1, 'Start date is required'),
    enddate: z.string(),
    receiptid: z.string(),
    // Block fields
    blockamount: z.string(),
    lob: z.string(),
    sublob: z.string(),
    productid: z.string(),
    policyid: z.string(),
    referenceItems: z.array(referenceItemSchema),
})

export type BlockFormValues = z.infer<typeof blockFormSchema>
