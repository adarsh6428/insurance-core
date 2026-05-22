import { z } from 'zod'

export const dependencyFormSchema = z.object({
    dependencykeyword: z
        .string()
        .trim()
        .min(1, 'Dependency keyword is required'),
    datatype: z.string().min(1, 'Data type is required'),
    comparer: z.string().min(1, 'Comparer is required'),
    chkfieldsource: z.boolean(),
})

export type DependencyFormData = z.infer<typeof dependencyFormSchema>
