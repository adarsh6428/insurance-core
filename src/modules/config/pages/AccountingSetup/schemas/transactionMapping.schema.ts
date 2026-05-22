import { z } from 'zod'

export const transactionMappingSchema = z.object({
    transactioncode: z.string().min(1, 'Transaction code is required'),
    lob: z.string(),
    sublob: z.string(),
    metadata: z.string(),
})

export type TransactionMappingFormData = z.infer<
    typeof transactionMappingSchema
>
