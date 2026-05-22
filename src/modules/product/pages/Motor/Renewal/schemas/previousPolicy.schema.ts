import { z } from 'zod'

export const previousPolicySchema = z.object({
    previousPolicyNumber: z.string().optional().default(''),
    previousInsurerName: z.string().min(1, 'Previous insurer name is required'),
    previousPolicyExpiry: z.string().min(1, 'Policy expiry date is required'),
    previousPolicyStartDate: z
        .string()
        .min(1, 'Previous policy start date is required'),
    previousYearIDV: z.coerce.number().min(1, 'Previous year IDV is required'),
    previousPolicyNCB: z.number().min(0).max(50),
    hasClaimedLastYear: z.boolean(),
    previousPolicyType: z.string().min(1, 'Previous policy type is required'),
})

export type PreviousPolicyFormData = z.infer<typeof previousPolicySchema>
