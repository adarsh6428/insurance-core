import { z } from 'zod'

const fieldSourceRowSchema = z.object({
    id: z.string(),
    storepriority: z.string(),
    sourcetype: z.string(),
    fieldvaluesource: z.string(),
    propertyinfo: z.string(),
    expression: z.string(),
    methodname: z.string(),
    fieldvaluecode: z.string(),
    lookup: z.string(),
    keywordvalue: z.string(),
    keyworddisplay: z.string(),
})

export const createNewInputFormSchema = (hasVersionOptions: boolean) =>
    z
        .object({
            // KeywordFormData base fields
            keyword: z
                .string()
                .trim()
                .min(1, 'Unique Identifier is required')
                .regex(
                    /^[a-zA-Z][a-zA-Z0-9_]*$/,
                    'Must start with a letter. Only letters, numbers, and underscores are allowed'
                ),
            keywordcaption: z.string().trim().min(1, 'Label is required'),
            keywordsection: z.string(),
            keywordtype: z.string().min(1, 'Data Type is required'),
            keyworddatatype: z.string(),
            listvaluedatatype: z.string(),
            parentkeyword: z.string(),
            keysequence: z.string(),
            ismandatory: z.boolean(),
            regex: z.string(),
            minvalue: z.string(),
            maxvalue: z.string(),
            minlength: z.string(),
            maxlength: z.string(),
            defaultvalue: z.string(),
            defaultvisibility: z.string(),
            defaultaccess: z.string(),

            // NewInputFormData extended fields
            fromversionid: hasVersionOptions
                ? z.string().min(1, 'From Version Id is required')
                : z.string(),
            toversionid: z.string(),
            fromeffectivedate: z
                .string()
                .min(1, 'From Effective Date is required'),
            toeffectivedate: z.string(),
            inputoroutput: z.string(),
            keywordsectiondropdown: z.string(),
            coveragecode: z.string(),
            riskitemcode: z.string(),
            coverageriskcategory: z.string(),
            chkfieldsource: z.boolean(),
            addonstype: z.string(),
            defaultvalueadditionstep: z.string(),
            fieldSourceRows: z.array(fieldSourceRowSchema),
        })
        .superRefine((data, ctx) => {
            if (data.chkfieldsource) {
                data.fieldSourceRows.forEach((row, index) => {
                    if (!row.sourcetype) {
                        ctx.addIssue({
                            code: z.ZodIssueCode.custom,
                            message: 'Source Type is required',
                            path: ['fieldSourceRows', index, 'sourcetype'],
                        })
                    }
                    if (!row.fieldvaluesource) {
                        ctx.addIssue({
                            code: z.ZodIssueCode.custom,
                            message: 'Field Value Source is required',
                            path: [
                                'fieldSourceRows',
                                index,
                                'fieldvaluesource',
                            ],
                        })
                    }
                })
            }
        })

export const newInputFormSchema = createNewInputFormSchema(false)

export type NewInputFormSchemaData = z.infer<typeof newInputFormSchema>
