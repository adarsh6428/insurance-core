import { z } from 'zod'

export const riGroupSchema = z
    .object({
        groupType: z.enum(['PROP', 'NONPROP']),
        code: z.string().trim().min(1, 'Code is required'),
        name: z.string().trim().min(1, 'Name is required'),
        lob: z.string().min(1, 'Line of Business is required'),
        isActive: z.boolean(),
        description: z.string(),
        effectiveFrom: z.string().min(1, 'Effective from is required'),
        effectiveTo: z.string().min(1, 'Effective to is required'),
    })
    .refine(
        (d) =>
            !d.effectiveFrom ||
            !d.effectiveTo ||
            d.effectiveTo > d.effectiveFrom,
        {
            path: ['effectiveTo'],
            message: 'Effective to must be after effective from',
        }
    )

export type RiGroupFormData = z.infer<typeof riGroupSchema>
