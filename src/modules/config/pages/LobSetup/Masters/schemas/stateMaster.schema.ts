import { z } from 'zod'

export const stateMasterSchema = z.object({
    statecode: z.string().trim().min(1, 'State Code is required'),
    statename: z.string().trim().min(1, 'State Name is required'),
    countrycode: z.string().trim().min(1, 'Country Code is required'),
})

export type StateMasterFormData = z.infer<typeof stateMasterSchema>
