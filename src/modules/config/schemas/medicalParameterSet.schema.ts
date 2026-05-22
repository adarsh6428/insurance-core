import { z } from 'zod'

export const parameterSetSchema = z.object({
    setName: z.string().trim().min(1, 'Parameter set name is required'),
})

export type ParameterSetFormData = z.infer<typeof parameterSetSchema>
