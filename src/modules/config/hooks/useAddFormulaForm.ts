import { useCallback, useRef, useMemo, useEffect } from 'react'
import { useForm, type FieldPath, type PathValue } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import type { ICodeEditorHandle } from '@/components/ui/CodeEditor'
import { useTranslation } from '@/context/LanguageContext'
import type { SelectOption } from '@/components/ui/form-inputs/Select'
import {
    useSaveFormula,
    useCategorizedKeywords,
    useTabbedFormulas,
} from '@/modules/config/hooks/useFormulas'
import {
    useMultipleFieldValueCodeOptions,
    useFieldValueCodeOptions,
    buildFieldValueCodeSelectOptions,
} from '@/modules/config/hooks/useKeywords'
import {
    formulaEditorSchema,
    type FormulaEditorFormData,
} from '@/modules/config/schemas/formulaEditor.schema'
import type {
    ISaveFormulaPayload,
    ISaveFormulaItem,
    IUseAddFormulaFormOptions,
} from '@/modules/config/types'
import { getSelectedConfig } from '@/store/authStore'
import { buildFieldsToMatch } from '@/modules/config/utils/buildFieldsToMatch'
import toast from '@/utils/toast'

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_VALUES: FormulaEditorFormData = {
    formulakeyword: '',
    formulasetup: '',
    datatype: 'Decimal',
    isoutput: false,
    sumoryearned: 'Single',
    outputloop: false,
    dependentarray: [],
    direction: 'Straight',
    zeroise: false,
    groupname: '',
    execsequence: 1,
    fromeffectivedate: '',
    toeffectivedate: '',
    fromversionid: '',
    toversionid: '',
    policystatus: '',
    countrycode: '',
    statecode: '',
    formulatype: 'CUSTOM',
    metadata: [],
    ruleapplicability: '',
    rulesetcode: '',
    isindividual: false,
}

/** Normalise API values (any casing) → schema-expected casing */
const DISPLAY_MODE_MAP: Record<string, FormulaEditorFormData['sumoryearned']> =
    {
        sum: 'Sum',
        'year-end': 'Year-End',
        single: 'Single',
    }
export const normaliseDisplayMode = (
    val: string | null | undefined
): FormulaEditorFormData['sumoryearned'] =>
    DISPLAY_MODE_MAP[(val ?? '').toLowerCase()] ?? 'Single'

export const OPERATORS = [
    '+',
    '-',
    '*',
    '/',
    '%',
    '(',
    ')',
    '==',
    '!=',
    '>',
    '<',
    '>=',
    '<=',
    '&&',
    '||',
    '!',
]
export const FUNCTIONS = [
    'IIF',
    'SUM',
    'SUMOFKEY',
    'MIN',
    'MAX',
    'AVG',
    'ROUND',
    'FLOOR',
    'CEIL',
    'ABS',
    'LOOKUP',
    'COALESCE',
]

/** Function templates inserted when clicking a function button in the toolbar */
export const FUNCTION_TEMPLATES: Record<string, string> = {
    IIF: 'IIF(condition, trueVal, falseVal)',
    SUM: 'SUM(column)',
    SUMOFKEY: 'SUMOFKEY(column)',
    MIN: 'MIN(a, b)',
    MAX: 'MAX(a, b)',
    AVG: 'AVG(a, b)',
    ROUND: 'ROUND(number, decimals)',
    FLOOR: 'FLOOR(number)',
    CEIL: 'CEIL(number)',
    ABS: 'ABS(number)',
    LOOKUP: 'LOOKUP(value, source)',
    COALESCE: 'COALESCE(a, b)',
}

// ============================================================================
// Field Value Code constants
// ============================================================================

const FORMULA_FIELD_VALUE_CODES = [
    'FMKEYWORDTYPE', // Data type options
    //'GSBY', // State options
    'RTKD', // VariesOn keyword options
    'FPVL', // Product version options
    'REPU', // Policy status options
    'GCML', // Country options
]

// ============================================================================
// Hook
// ============================================================================

export function useAddFormulaForm({
    editFormulaId,
    isEditMode,
    productId,
    apiParams,
    activeTab,
    existingFormula,
    formulasgroupid,
    onClose,
}: IUseAddFormulaFormOptions) {
    const { t } = useTranslation()
    const editorRef = useRef<ICodeEditorHandle>(null)
    const config = getSelectedConfig()

    // Keyword data
    const {
        lookups: keywordLookups,
        categorizedData,
        isLoading: isLoadingKeywords,
    } = useCategorizedKeywords(apiParams)

    // Fetch existing formulas to compute next exec sequence
    const { data: formulaData } = useTabbedFormulas(apiParams)
    const nextExecSequence = useMemo(() => {
        if (!formulaData || !activeTab) return 1
        const groups = formulaData[activeTab] ?? []
        let maxSeq = 0
        for (const g of groups) {
            for (const f of g.calculationformula) {
                if (f.execsequence > maxSeq) maxSeq = f.execsequence
            }
        }
        return maxSeq + 1
    }, [formulaData, activeTab])

    // Fetch all dropdown masters in a single batched call
    const masterFilter = useMemo(
        () => ({
            productid: config.productid ?? apiParams.productid,
            fieldsToMatch: null,
            riderid:
                config.riderid != null
                    ? String(config.riderid)
                    : (apiParams.riderid ?? null),
            lob: apiParams.lob,
            transactioncode:
                config.transactioncode ?? apiParams.transactioncode,
            calcstep: config.calcstep ?? apiParams.calcstep,
            sublob: apiParams.sublob,
            prodtype: config.prodtype ?? apiParams.prodtype,
            companycode: config.companycode,
            versionid: config.versionid ?? apiParams.versionid,
            keywordsection: null,
            keywordgroupid: null,
            isdependacy: false,
            keyword: null,
        }),
        [apiParams, config]
    )

    const { data: masterOptions = {} } = useMultipleFieldValueCodeOptions(
        FORMULA_FIELD_VALUE_CODES,
        masterFilter
    )
    // Build select options from master responses
    const dataTypeOptions = useMemo<SelectOption[]>(
        () =>
            buildFieldValueCodeSelectOptions(
                masterOptions['FMKEYWORDTYPE'] ?? [],
                'code',
                'display'
            ),
        [masterOptions]
    )

    const variesOnKeywordOptions = useMemo<SelectOption[]>(
        () =>
            buildFieldValueCodeSelectOptions(
                masterOptions['RTKD'] ?? [],
                'keyword',
                'keyword'
            ),
        [masterOptions]
    )

    const versionOptions = useMemo<SelectOption[]>(
        () =>
            buildFieldValueCodeSelectOptions(
                masterOptions['FPVL'] ?? [],
                'versionid',
                'versionid'
            ),
        [masterOptions]
    )

    const policyOptions = useMemo<SelectOption[]>(
        () =>
            buildFieldValueCodeSelectOptions(
                masterOptions['REPU'] ?? [],
                'code',
                'display'
            ),
        [masterOptions]
    )
    const countryOptions = useMemo<SelectOption[]>(
        () =>
            buildFieldValueCodeSelectOptions(
                masterOptions['GCML'] ?? [],
                'countrycode',
                'countryname'
            ),
        [masterOptions]
    )

    // Save mutation
    const saveFormula = useSaveFormula()

    // Build initial data from existing formula in edit mode
    const initialData = useMemo<FormulaEditorFormData>(() => {
        if (!isEditMode || !existingFormula)
            return {
                ...DEFAULT_VALUES,
                execsequence: nextExecSequence,
            }

        // Parse dependentarray JSON string → IVariesOnItem[]
        let parsedDependentArray: FormulaEditorFormData['dependentarray'] = []
        if (existingFormula.dependentarray) {
            try {
                const parsed = JSON.parse(existingFormula.dependentarray)
                const items = parsed?.varieson ?? parsed
                if (Array.isArray(items)) {
                    parsedDependentArray = items.map(
                        (item: Record<string, unknown>) => ({
                            keyword: String(item.keyword ?? ''),
                            direction:
                                item.isreverse === true ||
                                item.direction === 'Reverse'
                                    ? ('Reverse' as const)
                                    : ('Straight' as const),
                            zeroise: Boolean(
                                item.initiateformula ?? item.zeroise ?? false
                            ),
                        })
                    )
                }
            } catch {
                // Invalid JSON — keep empty
            }
        }

        // Parse metadata JSON string → IMetadataItem[]
        let parsedMetadata: FormulaEditorFormData['metadata'] = []
        if (existingFormula.metadata) {
            try {
                const obj = JSON.parse(existingFormula.metadata)
                if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                    parsedMetadata = Object.entries(obj).map(
                        ([key, value]) => ({
                            key,
                            value: String(value),
                        })
                    )
                }
            } catch {
                // Invalid JSON — keep empty
            }
        }

        // Resolve outputloop (API returns 0/1 number or boolean)
        const isOutputLoop =
            existingFormula.outputloop === 1 ||
            existingFormula.outputloop === true

        // Ensure keyword has [] brackets for display
        const rawKeyword = existingFormula.formulakeyword ?? ''
        const keywordWithBrackets =
            rawKeyword.startsWith('[') && rawKeyword.endsWith(']')
                ? rawKeyword
                : `[${rawKeyword}]`

        return {
            formulakeyword: keywordWithBrackets,
            formulasetup: existingFormula.formulasetup ?? '',
            datatype:
                (existingFormula.datatype as FormulaEditorFormData['datatype']) ||
                'Decimal',
            isoutput: existingFormula.isoutput ?? false,
            sumoryearned: normaliseDisplayMode(existingFormula.sumoryearned),
            outputloop: isOutputLoop,
            dependentarray: parsedDependentArray,
            direction: 'Straight',
            zeroise: false,
            groupname:
                existingFormula.groupname != null
                    ? String(existingFormula.groupname)
                    : '',
            execsequence: existingFormula.execsequence ?? 1,
            fromeffectivedate: existingFormula.fromeffectivedate ?? '',
            toeffectivedate: existingFormula.toeffectivedate ?? '',
            fromversionid: String(existingFormula.fromversionid ?? ''),
            toversionid: String(existingFormula.toversionid ?? ''),
            policystatus: existingFormula.policystatus ?? '',
            countrycode: existingFormula.countrycode ?? '',
            statecode: existingFormula.statecode ?? '',
            formulatype:
                (existingFormula.formulatype as FormulaEditorFormData['formulatype']) ||
                'CUSTOM',
            metadata: parsedMetadata,
            ruleapplicability: existingFormula.ruleapplicability ?? '',
            rulesetcode: existingFormula.rulesetcode ?? '',
            isindividual: existingFormula.isindividual ?? false,
        }
    }, [isEditMode, existingFormula, nextExecSequence])

    // ========================================================================
    // React Hook Form
    // ========================================================================

    const form = useForm<FormulaEditorFormData>({
        resolver: zodResolver(formulaEditorSchema),
        defaultValues: initialData,
        mode: 'onSubmit',
    })

    const { formState } = form

    // Reset form when switching between add/edit
    useEffect(() => {
        form.reset(initialData)
    }, [editFormulaId, initialData, form])

    // Auto-select version when only one option exists
    useEffect(() => {
        if (versionOptions.length === 1) {
            const singleValue = versionOptions[0].value as string
            if (!form.getValues('fromversionid')) {
                form.setValue('fromversionid', singleValue)
            }
            if (!form.getValues('toversionid')) {
                form.setValue('toversionid', singleValue)
            }
        }
    }, [versionOptions, form])

    // Backward-compat wrapper — used by component until it migrates to RHF wrappers
    const updateField = useCallback(
        <K extends FieldPath<FormulaEditorFormData>>(
            field: K,
            value: PathValue<FormulaEditorFormData, K>
        ) => {
            // Apply keyword uppercase transform
            if (field === 'formulakeyword' && typeof value === 'string') {
                form.setValue(
                    field,
                    value.toUpperCase() as PathValue<FormulaEditorFormData, K>,
                    { shouldDirty: true }
                )
            } else {
                form.setValue(field, value, { shouldDirty: true })
            }
        },
        [form]
    )

    // Fetch state options dynamically based on selected country code
    const watchedCountryCode = form.watch('countrycode')

    const stateCustomParam = useMemo(
        () => ({
            executedapidetailsrequirede: true,
            COUNTRYCODE: watchedCountryCode || '',
        }),
        [watchedCountryCode]
    )
    const { data: stateRawOptions = [] } = useFieldValueCodeOptions(
        'REQ',
        masterFilter,
        stateCustomParam,
        !!watchedCountryCode
    )
    const stateOptions = useMemo<SelectOption[]>(
        () =>
            buildFieldValueCodeSelectOptions(
                stateRawOptions,
                'statecode',
                'statename'
            ),
        [stateRawOptions]
    )

    // Clear statecode when country changes
    const prevCountryRef = useRef(watchedCountryCode)
    useEffect(() => {
        if (prevCountryRef.current !== watchedCountryCode) {
            prevCountryRef.current = watchedCountryCode
            const currentStatecode = form.getValues('statecode')
            if (currentStatecode) {
                form.setValue('statecode', '', { shouldDirty: true })
            }
        }
    }, [watchedCountryCode, form])

    // Insert keyword at cursor position via CodeEditor handle
    const insertKeyword = useCallback(
        (insertion: string) => {
            const editor = editorRef.current
            if (editor) {
                editor.insertText(insertion)
            } else {
                // Fallback: append to formula value
                const current = form.getValues('formulasetup')
                form.setValue('formulasetup', current + insertion, {
                    shouldDirty: true,
                })
            }
        },
        [form]
    )

    // Insert operator/function at cursor position via CodeEditor handle
    const insertOperator = useCallback(
        (op: string) => {
            const editor = editorRef.current
            const insertion =
                FUNCTION_TEMPLATES[op] ??
                (FUNCTIONS.includes(op) ? `${op}()` : op)
            if (editor) {
                editor.insertText(insertion)
            } else {
                const current = form.getValues('formulasetup')
                form.setValue('formulasetup', current + insertion, {
                    shouldDirty: true,
                })
            }
        },
        [form]
    )

    // Submit handler
    const handleSubmit = useCallback(async () => {
        await form.handleSubmit(
            async (data) => {
                try {
                    const config = getSelectedConfig()

                    // Serialize dependentarray (IVariesOnItem[] → JSON)
                    let dependentarrayValue: string | null = null
                    const filledVariesOn = data.dependentarray.filter(
                        (i) => i.keyword
                    )
                    if (filledVariesOn.length > 0) {
                        const varieson = filledVariesOn.map((item) => ({
                            keyword: item.keyword,
                            isreverse: item.direction === 'Reverse',
                            initiateformula: item.zeroise,
                        }))
                        dependentarrayValue = JSON.stringify({ varieson })
                    }

                    // Serialize metadata (IMetadataItem[] → JSON)
                    let metadataValue: string | null = null
                    const filledMetadata = data.metadata.filter(
                        (m) => m.key && m.value
                    )
                    if (filledMetadata.length > 0) {
                        const obj: Record<string, string> = {}
                        for (const item of filledMetadata) {
                            obj[item.key] = item.value
                        }
                        metadataValue = JSON.stringify(obj)
                    }

                    const formulaItem: ISaveFormulaItem = {
                        ...(isEditMode &&
                        editFormulaId &&
                        existingFormula?.iseditable
                            ? {
                                  calculationformulaid: editFormulaId,
                                  iseditable: true,
                              }
                            : {}),
                        regcode: config.regcode,
                        productid: config.productid
                            ? Number(config.productid)
                            : productId || null,
                        riderid: config.riderid ?? null,
                        calcstep: config.calcstep ?? apiParams.calcstep,
                        transactioncode:
                            config.transactioncode ?? apiParams.transactioncode,
                        policystatus: data.policystatus || null,
                        statecode: data.statecode || null,
                        countrycode: data.countrycode || null,
                        formulatype: data.formulatype,
                        rulesetcode: data.rulesetcode || null,
                        rulesetycategory: null,
                        formulakeyword: data.formulakeyword,
                        referredruleset: data.rulesetcode || null,
                        formulasetup: data.formulasetup,
                        formulasdotnet: null,
                        formulasjs: null,
                        execsequence: data.execsequence,
                        outputloop: data.outputloop ? 1 : 0,
                        sumoryearned: data.sumoryearned || null,
                        unitornav: null,
                        definedtransactioncode: null,
                        payouttype: null,
                        dependentkeywordids: null,
                        calccategory: null,
                        fromeffectivedate:
                            data.fromeffectivedate ||
                            new Date().toISOString().split('T')[0],
                        toeffectivedate: data.toeffectivedate || null,
                        addeddate: new Date().toISOString(),
                        updateddate: isEditMode
                            ? new Date().toISOString()
                            : null,
                        addedby: null,
                        updatedby: null,
                        datatype: data.datatype,
                        dependentarray: dependentarrayValue,
                        isoutput: data.isoutput,
                        isdeleted: false,
                        status: null,
                        isindividual: data.isindividual,
                        ruleapplicability: data.ruleapplicability || null,
                        metadata: metadataValue,
                        companycode: config.companycode,
                        groupname: data.groupname || null,
                    }

                    const fieldsToMatch = buildFieldsToMatch()

                    const payload: ISaveFormulaPayload = {
                        productid: config.productid
                            ? String(config.productid)
                            : productId
                              ? String(productId)
                              : null,
                        lob: apiParams.lob,
                        sublob: apiParams.sublob,
                        transactioncode:
                            config.transactioncode ?? apiParams.transactioncode,
                        calcstep: config.calcstep ?? apiParams.calcstep,
                        companycode: config.companycode,
                        regcode: config.regcode,
                        prodtype: config.prodtype ?? apiParams.prodtype,
                        riderid: config.riderid ?? null,
                        versionid: config.versionid ?? apiParams.versionid,
                        formulasgroupid: formulasgroupid ?? null,
                        ...(fieldsToMatch.length > 0 ? { fieldsToMatch } : {}),
                        ignoreNullKeys: ['productid'],
                        formulalist: [formulaItem],
                    }

                    await saveFormula.mutateAsync(payload)
                    toast.success(
                        isEditMode
                            ? t(
                                  'config.formula.formulaUpdated',
                                  'Formula updated successfully'
                              )
                            : t(
                                  'config.formula.formulaAdded',
                                  'Formula added successfully'
                              )
                    )
                    onClose()
                } catch (error: unknown) {
                    const message =
                        error instanceof Error
                            ? error.message
                            : t(
                                  'common.somethingWentWrong',
                                  'Something went wrong'
                              )
                    toast.error(
                        `${t('config.formula.failedToSave', 'Failed to save formula')}: ${message}`
                    )
                }
            },
            (errors) => {
                // Surface validation errors so submit failures are visible
                console.error('Formula form validation errors:', errors)
                const errorKeys = Object.keys(errors)
                const firstKey = errorKeys[0] ?? ''
                const firstField = errors[firstKey as keyof typeof errors]
                const message =
                    (firstField && 'message' in firstField
                        ? firstField.message
                        : null) ??
                    `Validation failed on: ${errorKeys.join(', ')}`
                toast.error(String(message))
            }
        )()
    }, [
        form,
        isEditMode,
        editFormulaId,
        productId,
        apiParams,
        formulasgroupid,
        onClose,
        saveFormula,
        t,
    ])

    return {
        form,
        formState,
        updateField,
        handleSubmit,
        editorRef,
        insertKeyword,
        insertOperator,
        keywordLookups,
        categorizedData,
        isLoadingKeywords,
        apiParams,
        // Dropdown options from GetFieldValueCodeMasters
        dataTypeOptions,
        variesOnKeywordOptions,
        versionOptions,
        policyOptions,
        countryOptions,
        stateOptions,
    }
}
