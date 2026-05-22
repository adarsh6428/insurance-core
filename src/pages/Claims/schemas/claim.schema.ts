import { z } from 'zod'

export const claimFormSchema = z.object({
    // Loss details (Step 2)
    lossDate: z.string().min(1, 'Date of loss is required'),
    lossType: z.string().min(1, 'Loss type is required'),
    lossLocation: z.string(),
    lossDescription: z.string().min(1, 'Description is required'),
    estimatedAmount: z.string(),

    // Claimant details (Step 3)
    claimantType: z.string().min(1, 'Claimant type is required'),
    claimantName: z.string().min(1, 'Claimant name is required'),
    contactNumber: z.string().min(1, 'Contact number is required'),
    email: z.string(),
    address: z.string(),
    accountNumber: z.string(),
    bankName: z.string(),
    branchName: z.string(),
    ifscCode: z.string(),
})

export type ClaimFormData = z.infer<typeof claimFormSchema>

export const LOSS_STEP_FIELDS = [
    'lossDate',
    'lossType',
    'lossDescription',
] as const

export const CLAIMANT_STEP_FIELDS = ['claimantName', 'contactNumber'] as const
