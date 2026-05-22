/**
 * Bank Master Zod Schema
 */
import { z } from 'zod'

export const bankMasterSchema = z.object({
    bankname: z
        .string()
        .min(1, 'Bank name is required')
        .max(200, 'Bank name must be under 200 characters'),
    branchname: z
        .string()
        .min(1, 'Branch name is required')
        .max(200, 'Branch name must be under 200 characters'),
    ifsccode: z
        .string()
        .min(1, 'IFSC code is required')
        .max(20, 'IFSC code must be under 20 characters'),
    address: z
        .string()
        .min(1, 'Address is required')
        .max(500, 'Address must be under 500 characters'),
    city: z
        .string()
        .min(1, 'City is required')
        .max(100, 'City must be under 100 characters'),
    district: z
        .string()
        .min(1, 'District is required')
        .max(100, 'District must be under 100 characters'),
    statename: z
        .string()
        .min(1, 'State is required')
        .max(100, 'State must be under 100 characters'),
    pincode: z.string().max(10).optional().or(z.literal('')),
    stdcode: z.string().max(10).optional().or(z.literal('')),
    contactnumber: z.string().max(15).optional().or(z.literal('')),
    micrcode: z.string().max(20).optional().or(z.literal('')),
    swiftcode: z.string().max(20).optional().or(z.literal('')),
})

export type BankMasterFormData = z.infer<typeof bankMasterSchema>

export const BANK_MASTER_DEFAULT_VALUES: BankMasterFormData = {
    bankname: '',
    branchname: '',
    ifsccode: '',
    address: '',
    city: '',
    district: '',
    statename: '',
    pincode: '',
    stdcode: '',
    contactnumber: '',
    micrcode: '',
    swiftcode: '',
}
