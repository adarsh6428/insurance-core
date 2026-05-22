import { z } from 'zod'

export const productStandardErrorSchema = z.object({
    errorcode: z.string(),
    currerrormessage: z.string(),
    revisedMessage: z.string(),
})

export type ProductStandardErrorFormData = z.infer<
    typeof productStandardErrorSchema
>
