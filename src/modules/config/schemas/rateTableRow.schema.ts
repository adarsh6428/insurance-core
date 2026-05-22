import { z } from 'zod'

export const rateTableRowSchema = z.object({
    rows: z.array(z.record(z.string(), z.string())).min(1),
})

export type RateTableRowFormData = z.infer<typeof rateTableRowSchema>
