import { z } from 'zod'

export const termsAndConditionsSchema = z.object({
    termcode: z.string().trim().min(1, 'Term code is required'),
    termtype: z.enum(['CLAUSE', 'WARRANTY', 'EXCLUSION']),
    lob: z.string(),
    sublob: z.string(),
    productid: z.string(),
    riderid: z.string(),
    coveragecode: z.string(),
    category1: z.string(),
    category2: z.string(),
    category3: z.string(),
    category4: z.string(),
    category5: z.string(),
    description1: z.string().trim().min(1, 'Description is required'),
    description2: z.string(),
    description3: z.string(),
    description4: z.string(),
    description5: z.string(),
    mandatoryflag: z.string(),
    dependenttermcode: z.string(),
    dependenttype: z.string(),
    rulecondition: z.string(),
    displayorder: z.string(),
    isvisible: z.boolean(),
    iseditable: z.boolean(),
    isdefaultselected: z.boolean(),
    visibletoroles: z.string(),
    editablebyroles: z.string(),
    defaultselectedbyroles: z.string(),
    fromeffectivedate: z.string(),
    toeffectivedate: z.string(),
})

export type TermsAndConditionsFormData = z.infer<
    typeof termsAndConditionsSchema
>
