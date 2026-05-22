/**
 * BankGuarantee Zod Schema
 * Replaces manual validation in useSaveBankGuaranteeForm
 */
import { z } from 'zod'

const rmDetailSchema = z.object({
    rmid: z.string(),
    rmname: z.string(),
})

export const bankGuaranteeSchema = z.object({
    // Guarantee details
    bankguaranteeno: z.string().trim().min(1, 'This field is required'),
    customertype: z.string(),
    customerid: z.string().trim().min(1, 'This field is required'),
    limitamount: z
        .string()
        .min(1, 'This field is required')
        .refine((v) => parseFloat(v || '0') > 0, 'Please enter a valid amount'),
    startdate: z.string().min(1, 'This field is required'),
    enddate: z.string().min(1, 'This field is required'),
    paymentduedate: z.string().min(1, 'This field is required'),
    currencycode: z.string(),

    // Bank details
    bankname: z.string().trim().min(1, 'This field is required'),
    bankcode: z.string(),
    branchname: z.string(),
    branchcode: z.string(),
    ifsccode: z.string(),

    // Customer details
    customername: z.string(),
    email: z.string().email('Please enter a valid email').or(z.literal('')),
    mobile: z.string(),

    // RM details (repeater)
    rmdetails: z.array(rmDetailSchema),
})

export type BankGuaranteeFormData = z.infer<typeof bankGuaranteeSchema>
