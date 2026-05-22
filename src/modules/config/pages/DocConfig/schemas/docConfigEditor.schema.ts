/**
 * Zod schema for the DocConfig Editor form
 */

import { z } from 'zod'

// ============================================================================
// Variant Dependency Item Schema (repeater rows)
// ============================================================================

export const variantDependencySchema = z.object({
    id: z.string(),
    inputoroutput: z.enum(['INPUT', 'CUSTOM', 'OUTPUT']),
    /** For INPUT: selected keyword code from RTKD; for CUSTOM/OUTPUT: free text */
    dependencykeyword: z.string(),
    /** Comparer from RTCD dropdown */
    comparer: z.string(),
})

export type VariantDependencyFormItem = z.infer<typeof variantDependencySchema>

// ============================================================================
// Rate Table Row Schema (dynamic columns based on dependencies)
// ============================================================================

export const rateTableRowSchema = z.object({
    id: z.string(),
    values: z.record(z.string(), z.string()),
})

export type RateTableRowFormItem = z.infer<typeof rateTableRowSchema>

// ============================================================================
// Main DocConfig Editor Schema
// ============================================================================

export const docConfigEditorSchema = z
    .object({
        /** Document Level — from APILEVEL (form-only; not sent as-is to API) */
        documentLevel: z.string().min(1, 'Document Level is required'),
        /** Document Type — from GTDCT */
        configdoctype: z.string().min(1, 'Document Type is required'),
        /** LOB — from LOBMASTER (conditional) */
        lob: z.string(),
        /** Sub LOB — from SUBLOBMASTER (conditional) */
        sublob: z.string(),
        /** Transaction — from TRANSACTIONMASTER (conditional) */
        transactioncode: z.string(),
        /** Product — from productmaster (conditional) */
        productid: z.string(),
        /** Variation type — SINGLE or MULTIPLE */
        variationtype: z.enum(['SINGLE', 'MULTIPLE']),
        /** Variant dependencies (validated only when variationtype is MULTIPLE) */
        dependencies: z.array(variantDependencySchema),
    })
    .superRefine((data, ctx) => {
        const level = data.documentLevel?.toUpperCase()

        if (level === 'LOB' || level === 'TRANSACTION') {
            if (!data.lob) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'LOB is required',
                    path: ['lob'],
                })
            }
        }

        if (level === 'SUBLOB') {
            if (!data.sublob) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'Sub LOB is required',
                    path: ['sublob'],
                })
            }
        }

        if (level === 'TRANSACTION') {
            if (!data.sublob) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'Sub LOB is required',
                    path: ['sublob'],
                })
            }
            if (!data.transactioncode) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'Transaction is required',
                    path: ['transactioncode'],
                })
            }
        }

        if (level === 'PRODUCTID') {
            if (!data.productid) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'Product is required',
                    path: ['productid'],
                })
            }
            if (!data.transactioncode) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'Transaction is required',
                    path: ['transactioncode'],
                })
            }
        }

        // Validate dependency rows only when variationtype is MULTIPLE
        if (data.variationtype === 'MULTIPLE') {
            if (data.dependencies.length === 0) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'At least one dependency is required',
                    path: ['dependencies'],
                })
            }
            data.dependencies.forEach((dep, index) => {
                if (!dep.dependencykeyword) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: 'Keyword is required',
                        path: ['dependencies', index, 'dependencykeyword'],
                    })
                }
                if (!dep.comparer) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: 'Operator is required',
                        path: ['dependencies', index, 'comparer'],
                    })
                }
            })
        }
    })

export type DocConfigEditorFormData = z.infer<typeof docConfigEditorSchema>

export const DEFAULT_DEPENDENCY_ROW: VariantDependencyFormItem = {
    id: '',
    inputoroutput: 'INPUT',
    dependencykeyword: '',
    comparer: '',
}

export const DEFAULT_EDITOR_VALUES: DocConfigEditorFormData = {
    documentLevel: '',
    configdoctype: '',
    lob: '',
    sublob: '',
    transactioncode: '',
    productid: '',
    variationtype: 'SINGLE',
    dependencies: [{ ...DEFAULT_DEPENDENCY_ROW, id: crypto.randomUUID() }],
}
