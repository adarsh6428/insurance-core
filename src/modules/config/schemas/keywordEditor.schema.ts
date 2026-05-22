import { z } from 'zod'

const keywordDataTypeEnum = z.enum([
    'String',
    'Integer',
    'Decimal',
    'Date',
    'List',
    'Boolean',
])
const keywordVisibilityEnum = z.enum(['Show', 'Hide', ''])
const keywordAccessEnum = z.enum(['All', 'ReadOnly', 'Disabled', ''])

export const keywordEditorSchema = z.object({
    keyword: z
        .string()
        .trim()
        .min(1, 'Keyword is required')
        .regex(
            /^[A-Z_][A-Z0-9_]*$/,
            'Keyword must be uppercase letters, numbers, and underscores'
        ),
    keywordcaption: z.string().trim().min(1, 'Caption is required'),
    keywordsection: z.string().trim().min(1, 'Section is required'),
    datatype: keywordDataTypeEnum,
    listvaluedatatype: z.string(),
    parentkeyword: z.string(),
    keysequence: z.coerce.number().min(1, 'Sequence must be at least 1'),
    ismandatory: z.boolean(),
    regex: z.string(),
    minvalue: z.string(),
    maxvalue: z.string(),
    minlength: z.string(),
    maxlength: z.string(),
    defaultvalue: z.string(),
    defaultvisibility: keywordVisibilityEnum,
    defaultaccess: keywordAccessEnum,
})

export type KeywordEditorFormData = z.infer<typeof keywordEditorSchema>
