/**
 * Shared Zod field validators for Reinsurance module
 * Used by Reinsurers and Brokers schemas
 */
import { z } from 'zod'

// Tax & ID validators
export const panSchema = z
    .string()
    .regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'Invalid PAN format (e.g., ABCDE1234F)')
    .or(z.literal(''))

export const gstSchema = z
    .string()
    .regex(
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/,
        'Invalid GST format'
    )
    .or(z.literal(''))

export const tanSchema = z
    .string()
    .regex(/^[A-Z]{4}[0-9]{5}[A-Z]$/, 'Invalid TAN format (e.g., ABCD12345E)')
    .or(z.literal(''))

// Contact validators
export const emailSchema = z
    .string()
    .email('Invalid email format')
    .or(z.literal(''))

export const mobileSchema = z
    .string()
    .regex(/^\d{10}$/, 'Mobile must be exactly 10 digits')
    .or(z.literal(''))

export const phoneSchema = z
    .string()
    .regex(/^\d{1,15}$/, 'Phone must be 1-15 digits')
    .or(z.literal(''))

// Address validators
export const pinCodeSchema = z
    .string()
    .regex(/^[A-Z0-9-]{3,10}$/, 'Invalid PIN/ZIP code format')
    .or(z.literal(''))

// Banking validators
export const swiftCodeSchema = z.string().max(11, 'Max 11 characters')
export const ifscCodeSchema = z.string().max(11, 'Max 11 characters')
