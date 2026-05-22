import { z } from 'zod'

export const subSourceEditSchema = z.object({
    name: z.string().trim().min(1, 'Sub-Source Name is required'),
    keyValues: z.record(z.string(), z.string()),
    sections: z.record(
        z.string(),
        z.object({
            enabled: z.boolean(),
            template: z.string().nullable(),
        })
    ),
})

export type SubSourceEditFormData = z.infer<typeof subSourceEditSchema>
