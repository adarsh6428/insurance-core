import { z } from 'zod'

export const stpRuleSetSchema = z.object({
    setName: z
        .string()
        .trim()
        .min(1, 'Set name is required')
        .max(100, 'Max 100 characters'),
    description: z
        .string()
        .trim()
        .min(1, 'Description is required')
        .max(500, 'Max 500 characters'),
    subLob: z.array(z.string()),
    ruleSetType: z.string(),
})

export type STPRuleSetFormData = z.infer<typeof stpRuleSetSchema>

export const STP_RULE_SET_DEFAULTS: STPRuleSetFormData = {
    setName: '',
    description: '',
    subLob: [],
    ruleSetType: '',
}
