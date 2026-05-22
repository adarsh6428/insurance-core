import { z } from 'zod'

export const periodSchema = z
    .object({
        periodTypeCode: z.string().min(1, 'Period type is required'),
        periodCode: z.string().trim().min(1, 'Period code is required'),
        periodName: z.string().trim().min(1, 'Period name is required'),
        startDate: z.string().min(1, 'Start date is required'),
        endDate: z.string().min(1, 'End date is required'),
        parentPeriodId: z.string().nullable(),
        countryCode: z.string().min(1, 'Country is required'),
        isActive: z.boolean(),
    })
    .refine(
        (d) =>
            !d.startDate ||
            !d.endDate ||
            new Date(d.endDate) > new Date(d.startDate),
        {
            path: ['endDate'],
            message: 'End date must be greater than start date',
        }
    )

export type PeriodFormData = z.infer<typeof periodSchema>
