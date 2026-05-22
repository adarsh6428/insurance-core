import { z } from 'zod'

const dependencySchema = z.object({
    keyword: z.string(),
    operator: z.enum(['EQ', 'NEQ', 'GT', 'LT', 'GTE', 'LTE', 'IN', 'BETWEEN']),
    value: z.string(),
    value2: z.string().optional(),
    logicoperator: z.enum(['AND', 'OR']).optional(),
    sequence: z.number(),
})

export const validationRuleSchema = z
    .object({
        rulename: z.string().trim().min(1, 'Rule name is required'),
        rulecode: z
            .string()
            .trim()
            .min(1, 'Rule code is required')
            .regex(
                /^[A-Z][A-Z0-9_]*$/,
                'Rule code must start with a letter and contain only uppercase letters, numbers, and underscores'
            ),
        ruletype: z.enum(['SINGLE', 'CUSTOM']),
        keyword: z.string().trim().min(1, 'Target keyword is required'),
        conditiontype: z.enum([
            'Equal To',
            'Greater Than',
            'Less Than',
            'Between Range',
            'CUSTOM',
        ]),
        expression: z.string().optional(),
        errormessage: z.string().trim().min(1, 'Error message is required'),
        errorcode: z.string().optional(),
        isactive: z.boolean(),
        sequence: z.number().min(1, 'Sequence must be at least 1'),
        dependencies: z.array(dependencySchema),
    })
    .refine(
        (data) => {
            if (data.ruletype === 'CUSTOM' || data.conditiontype === 'CUSTOM')
                return (data.expression?.trim().length ?? 0) > 0
            return true
        },
        {
            message: 'Expression is required for custom rules',
            path: ['expression'],
        }
    )

export type ValidationRuleFormData = z.infer<typeof validationRuleSchema>
export type ValidationRuleDependencyForm = z.infer<typeof dependencySchema>
