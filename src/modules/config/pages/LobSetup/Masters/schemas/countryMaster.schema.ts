import { z } from 'zod'

export const countryMasterSchema = z.object({
    countrycode: z.string().trim().min(1, 'Country Code is required'),
    countryname: z.string().trim().min(1, 'Country Name is required'),
})

export type CountryMasterFormData = z.infer<typeof countryMasterSchema>
