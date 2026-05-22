/**
 * Base contact schema shared between Reinsurers and Brokers
 */
import { z } from 'zod'
import { emailSchema, mobileSchema, phoneSchema } from './common'

// Contact type options shared across both Reinsurer and Broker contacts
export const contactTypeEnum = z.enum([
    'GENERAL',
    'CLAIMS',
    'UNDERWRITING',
    'ACCOUNTING',
])

// Base contact fields shared between Reinsurer and Broker
const baseContactFields = {
    contactType: contactTypeEnum,
    contactPerson: z.string().trim().min(1, 'Contact person name is required'),
    email: emailSchema,
    mobile: mobileSchema,
    phone: phoneSchema,
    fax: phoneSchema,
    isPrimary: z.boolean(),
}

// Reinsurer contact extends with designation
export const reinsurerContactSchema = z.object({
    ...baseContactFields,
    designation: z.string(),
})

export type ReinsurerContactFormData = z.infer<typeof reinsurerContactSchema>

// Broker contact extends with isActive
export const brokerContactSchema = z.object({
    ...baseContactFields,
    isActive: z.boolean(),
})

export type BrokerContactFormData = z.infer<typeof brokerContactSchema>
