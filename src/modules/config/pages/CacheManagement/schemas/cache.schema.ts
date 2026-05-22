import { z } from 'zod'

export const cacheSchema = z.object({
    microservice: z.string().min(1, 'Microservice is required'),
    searchKey: z.string(),
    cacheKey: z.string(),
    pattern: z.string(),
    confirmDeleteAll: z.boolean(),
})

export type CacheFormData = z.infer<typeof cacheSchema>
