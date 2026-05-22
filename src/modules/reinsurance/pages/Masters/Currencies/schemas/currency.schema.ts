import { z } from 'zod'

export const currencySchema = z.object({
    currencyCode: z
        .string()
        .trim()
        .min(1, 'Currency code is required')
        .max(3, 'Currency code must be at most 3 characters'),
    currencyName: z.string().trim().min(1, 'Currency name is required'),
    currencyShortName: z.string().trim(),
    symbol: z.string().max(5, 'Symbol must be at most 5 characters'),
    decimalPlaces: z.coerce
        .number()
        .int('Decimal places must be a whole number')
        .min(0, 'Minimum 0 decimal places')
        .max(4, 'Maximum 4 decimal places'),
    isBaseCurrency: z.boolean(),
    isActive: z.boolean(),
})

export type CurrencyFormData = z.infer<typeof currencySchema>
