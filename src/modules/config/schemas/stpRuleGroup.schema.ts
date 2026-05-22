import { z } from 'zod'

export const stpRuleGroupSchema = z.object({
    groupName: z
        .string()
        .trim()
        .min(1, 'Group name is required')
        .max(100, 'Max 100 characters'),
    description: z
        .string()
        .trim()
        .min(1, 'Description is required')
        .max(500, 'Max 500 characters'),
    failType: z.string().min(1, 'Fail type is required'),
    onError: z.string().min(1, 'On error action is required'),
})

export type STPRuleGroupFormData = z.infer<typeof stpRuleGroupSchema>

export const STP_RULE_GROUP_DEFAULTS: STPRuleGroupFormData = {
    groupName: '',
    description: '',
    failType: '',
    onError: '',
}
