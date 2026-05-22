import { z } from 'zod'

export const serviceRequestSchema = z
    .object({
        servicerequestid: z.string().min(1, 'Service request ID is required'),
        actioncode: z.string().min(1, 'Action is required'),
        wfrequestid: z.string(),
        actionremarks: z.string(),
        nextactioncode: z.string(),
        nextactionby: z.string(),
        nexttargetdate: z.string(),
        customerid: z.string(),
        policyid: z.string(),
        claimid: z.string(),
        servicetype: z.string(),
    })
    .superRefine((data, ctx) => {
        if (data.actioncode === 'RJCT' && !data.actionremarks) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Remarks are required for rejection',
                path: ['actionremarks'],
            })
        }
    })

export type ServiceRequestFormData = z.infer<typeof serviceRequestSchema>
