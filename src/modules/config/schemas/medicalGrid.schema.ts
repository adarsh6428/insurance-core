import { z } from 'zod'

const paramInputSchema = z.object({
    id: z.string(),
    from: z.string().trim().min(1, 'Value is required'),
    to: z.string().trim(),
})

const gridParameterSchema = z
    .object({
        keyword: z.string().min(1, 'Keyword is required'),
        comparer: z.string().min(1, 'Comparer is required'),
        inputs: z.array(paramInputSchema).min(1),
    })
    .superRefine((data, ctx) => {
        // TO is required only for BET (Between Range)
        if (data.comparer === 'BET') {
            data.inputs.forEach((input, index) => {
                if (!input.to.trim()) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: 'TO value is required',
                        path: ['inputs', index, 'to'],
                    })
                }
            })
        }
    })

export const medicalGridSchema = z.object({
    gridCode: z.string().trim().min(1, 'Medical grid code is required'),
    gridDescription: z
        .string()
        .trim()
        .min(1, 'Medical grid description is required'),
    param1: gridParameterSchema,
    param2: gridParameterSchema,
})

export type MedicalGridFormData = z.infer<typeof medicalGridSchema>
