/**
 * Zod schema for the full Add Section sidebar form (DCAS)
 * Supports: section name, section type (STANDARD sub-types or CUSTOM),
 * variation type, variant dependencies with keyword/comparer.
 */

import { z } from 'zod'

export const sectionDependencySchema = z.object({
    id: z.string(),
    inputoroutput: z.enum(['INPUT', 'CUSTOM', 'OUTPUT']),
    dependencykeyword: z.string(),
    comparer: z.string(),
})

export type SectionDependencyFormItem = z.infer<typeof sectionDependencySchema>

export const addSectionSchema = z
    .object({
        sectionname: z
            .string()
            .trim()
            .min(1, 'Section name is required')
            .max(200, 'Max 200 characters'),
        sectiontype: z.enum(['STANDARD', 'HEADER', 'FOOTER']),
        /** Section mode — STANDARD (create new) or CREATE_NEW (from existing) */
        sectionmode: z.enum(['STANDARD', 'CREATE_NEW']),
        /** For STANDARD: sub-type from SECSUBTYPE; for HEADER/FOOTER: not shown */
        sectionsubtype: z.string(),
        /** Variation type — SINGLE or MULTIPLE */
        variationtype: z.enum(['SINGLE', 'MULTIPLE']),
        /** Dependencies (only validated when MULTIPLE) */
        dependencies: z.array(sectionDependencySchema),
    })
    .superRefine((data, ctx) => {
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

export type AddSectionFormData = z.infer<typeof addSectionSchema>

export const DEFAULT_SECTION_DEPENDENCY: SectionDependencyFormItem = {
    id: '',
    inputoroutput: 'INPUT',
    dependencykeyword: '',
    comparer: '',
}

export const DEFAULT_SECTION_VALUES: AddSectionFormData = {
    sectionname: '',
    sectiontype: 'STANDARD',
    sectionmode: 'STANDARD',
    sectionsubtype: '',
    variationtype: 'SINGLE',
    dependencies: [{ ...DEFAULT_SECTION_DEPENDENCY, id: crypto.randomUUID() }],
}
