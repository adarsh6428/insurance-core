import { z } from 'zod'

const dependencyFieldSchema = z.object({
    id: z.string(),
    category: z.string(),
    fieldName: z.string(),
    dataType: z.string(),
    requirement: z.string(),
    conditionType: z.string(),
    isNullable: z.boolean(),
    customFieldName: z.string().optional(),
    customDataType: z.string().optional(),
    prioritySequence: z.number().optional(),
    priorityScore: z.number().optional(),
})

const fetchFieldSchema = z.object({
    id: z.string(),
    fieldName: z.string(),
    dataType: z.string(),
    comparer: z.string().optional(),
    ismandatory: z.boolean().optional(),
    isnullable: z.boolean().optional(),
    inputorcustom: z.string().optional(),
})

export const rateTableSidePanelSchema = z.object({
    ratetablename: z.string().trim().min(1, 'Rate table name is required'),
    saveAsTemplate: z.boolean(),
    maxMatch: z.boolean(),
    editableByUW: z.boolean(),
    dependencies: z.array(dependencyFieldSchema),
    fetchFields: z.array(fetchFieldSchema),
    sequenceOrder: z
        .array(
            z.object({
                ratetabledependencyuid: z.string(),
                colindex: z.number(),
            })
        )
        .optional(),
    templateMode: z.enum(['customize', 'sameAsTemplate']).nullable().optional(),
    selectedTemplateTypeUid: z.string().nullable().optional(),
    isFromBrowseTemplate: z.boolean().optional(),
})

export type RateTableSidePanelFormData = z.infer<
    typeof rateTableSidePanelSchema
>
