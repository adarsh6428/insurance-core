import { z } from 'zod'

export const addSTPRuleSchema = z
    .object({
        ruleCode: z.string().trim().min(1, 'Rule name is required'),
        ruleSettingType: z.string().min(1, 'Setting type is required'),
        keyword: z.string(),
        keywordCaption: z.string(),
        comparer: z.string(),
        version: z.string(),
        saveAsTemplate: z.boolean(),
    })
    .refine(
        (data) =>
            data.ruleSettingType === 'custom' || data.keyword.trim().length > 0,
        { message: 'Keyword is required', path: ['keyword'] }
    )
    .refine(
        (data) =>
            data.ruleSettingType === 'custom' ||
            data.comparer.trim().length > 0,
        { message: 'Boundary Condition is required', path: ['comparer'] }
    )

export type AddSTPRuleFormData = z.infer<typeof addSTPRuleSchema>
