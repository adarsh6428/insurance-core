import { z } from 'zod'

/** Zod schema for date range fields (fromDate / toDate required) */
export const dateFilterSchema = z.object({
    fromDate: z.string().min(1, 'From date is required'),
    toDate: z.string().min(1, 'To date is required'),
})

export type DateFilterFormData = z.infer<typeof dateFilterSchema>
