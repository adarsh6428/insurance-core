import { z } from 'zod'

// ============================================================================
// Sub-schemas
// ============================================================================

const variesOnItemSchema = z.object({
    keyword: z.string(),
    direction: z.enum(['Straight', 'Reverse']),
    zeroise: z.boolean(),
})

const metadataItemSchema = z.object({
    key: z.string(),
    value: z.string(),
})

// ============================================================================
// Formula Form Schema
// ============================================================================

export const formulaEditorSchema = z
    .object({
        formulakeyword: z
            .string()
            .trim()
            .min(1, 'Please add a keyword name')
            .regex(
                /^\[[A-Za-z][A-Za-z0-9_]*\]$/,
                'Keyword must be wrapped inside [] e.g. [PREMIUM_AMOUNT]'
            ),
        formulasetup: z
            .string()
            .trim()
            .min(1, 'Please add a formula expression'),
        datatype: z.enum(['String', 'Integer', 'Decimal', 'Boolean']),
        isoutput: z.boolean(),
        sumoryearned: z.enum(['Sum', 'Year-End', 'Single']),
        outputloop: z.boolean(),
        dependentarray: z.array(variesOnItemSchema),
        direction: z.enum(['Straight', 'Reverse']),
        zeroise: z.boolean(),
        groupname: z.string(),
        execsequence: z.number(),
        fromeffectivedate: z.string(),
        toeffectivedate: z.string(),
        fromversionid: z.string(),
        toversionid: z.string(),
        policystatus: z.string(),
        countrycode: z.string(),
        statecode: z.string(),
        formulatype: z.enum(['CUSTOM', 'STANDARD']),
        metadata: z.array(metadataItemSchema),
        ruleapplicability: z.string(),
        rulesetcode: z.string(),
        isindividual: z.boolean(),
    })
    .superRefine((data, ctx) => {
        if (data.formulatype === 'STANDARD' && !data.rulesetcode.trim()) {
            ctx.addIssue({
                code: 'custom',
                path: ['rulesetcode'],
                message: 'Please add a ruleset code',
            })
        }

        if (
            data.outputloop &&
            data.dependentarray.filter((i) => i.keyword).length === 0
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['dependentarray'],
                message: 'Please add a dependent array for loop formulas',
            })
        }
    })

export type FormulaEditorFormData = z.infer<typeof formulaEditorSchema>

// Re-export sub-types for consumers
export type IVariesOnItem = z.infer<typeof variesOnItemSchema>
export type IMetadataItem = z.infer<typeof metadataItemSchema>
