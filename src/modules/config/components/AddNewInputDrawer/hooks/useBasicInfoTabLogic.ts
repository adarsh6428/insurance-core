import { useMemo, useCallback, useRef, useEffect } from 'react'
import { useFormContext, useFieldArray, useWatch } from 'react-hook-form'

import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'

import {
    useProductKeywords,
    useFieldValueCodeOptions,
    useMultipleFieldValueCodeOptions,
} from '../../../hooks/useKeywords'
import type { NewInputFormData, BasicInfoTabProps } from '../../../types'

const MASTER_KEYWORDS = ['KEYWORDTYPE', 'FMKEYWORDTYPE', 'KEYWORDGROUPNAMES']

const EMPTY_PARAM: Record<string, unknown> = {}
const BATCHED_CODES = ['SOURCETYPE', 'ACCESS', 'IPOP', 'VISIBILITY']
const PRODUCT_PARAM_CODES = ['GPCM', 'GPRIM', 'COVERAGERISKCATEGORY']

export const FIELD_VALUE_SOURCE_OPTIONS = [
    { value: 'INPUT', label: 'INPUT' },
    { value: 'OUTPUT', label: 'OUTPUT' },
    { value: 'EXPRESSION', label: 'EXPRESSION' },
    { value: 'METHOD', label: 'METHOD' },
    { value: 'FIELDVALUECODE', label: 'FIELDVALUECODE' },
]

export function useBasicInfoTabLogic(
    apiFilter: BasicInfoTabProps['apiFilter'],
    isLobFlow = false
) {
    const { setValue, getValues, control } = useFormContext<NewInputFormData>()

    // useFieldArray for field source repeater — replaces manual getValues/setValue array ops
    const {
        fields: fieldSourceRows,
        append: appendFieldSourceRow,
        remove: removeFieldSourceRow,
    } = useFieldArray({ control, name: 'fieldSourceRows' })

    // Targeted watches — only the fields that drive conditional UI
    const keywordtype = useWatch({ control, name: 'keywordtype' })
    const chkfieldsource = useWatch({ control, name: 'chkfieldsource' })
    const fromeffectivedate = useWatch({ control, name: 'fromeffectivedate' })
    const currentKeyword = useWatch({ control, name: 'keyword' })

    const { getOptions } = useMasterKeywordOptions(MASTER_KEYWORDS)

    // Dropdowns from GetFieldValueCodeMasters — batch SOURCETYPE + ACCESS + IPOP + VISIBILITY (all share empty param)
    const { data: batchedOpts = {} } = useMultipleFieldValueCodeOptions(
        BATCHED_CODES,
        apiFilter,
        EMPTY_PARAM
    )
    const rawSourceTypeOpts = batchedOpts['SOURCETYPE'] ?? []
    const rawAccessOpts = batchedOpts['ACCESS'] ?? []
    const rawIpopOpts = batchedOpts['IPOP'] ?? []
    const rawVisibilityOpts = batchedOpts['VISIBILITY'] ?? []

    // GPCM, GPRIM, COVERAGERISKCATEGORY need product params (productid, lob, sublob, etc.) — separate call
    const { data: productParamOpts = {} } = useMultipleFieldValueCodeOptions(
        PRODUCT_PARAM_CODES,
        apiFilter
    )
    const rawCoverageCodeOpts = productParamOpts['GPCM'] ?? []
    const rawRiskItemCodeOpts = productParamOpts['GPRIM'] ?? []
    const rawCoverageRiskCategoryOpts =
        productParamOpts['COVERAGERISKCATEGORY'] ?? []
    // FPVL needs filter-based param — separate call
    const { data: rawFpvlOpts = [] } = useFieldValueCodeOptions(
        'FPVL',
        apiFilter
    )

    // Fetch parent keywords (where parentkeyword is null, excluding current keyword)
    // LOB flow: skip product-level fetch
    const { data: allKeywords = [] } = useProductKeywords(apiFilter, !isLobFlow)
    const parentKeywordOptions = useMemo(() => {
        return allKeywords
            .filter((kw) => kw.keyword !== currentKeyword)
            .map((kw) => ({ value: kw.keyword, label: kw.keyword }))
    }, [allKeywords, currentKeyword])

    const keywordTypeOptions = useMemo(
        () =>
            getOptions('KEYWORDTYPE').map((o) => ({
                value: o.value,
                label: o.label,
            })),
        [getOptions]
    )

    const fmKeywordTypeOptions = useMemo(
        () =>
            getOptions('FMKEYWORDTYPE').map((o) => ({
                value: o.value,
                label: o.label,
            })),
        [getOptions]
    )

    const visibilityOptions = useMemo(
        () =>
            rawVisibilityOpts.map((o) => ({
                value: String(o.code ?? ''),
                label: String(o.display ?? ''),
            })),
        [rawVisibilityOpts]
    )

    const fpvlOptions = useMemo(
        () =>
            rawFpvlOpts.map((o) => ({
                value: String(o.versionid ?? ''),
                label: String(o.versionid ?? ''),
            })),
        [rawFpvlOpts]
    )

    const ipopOptions = useMemo(
        () =>
            rawIpopOpts.map((o) => ({
                value: String(o.code ?? ''),
                label: String(o.display ?? ''),
            })),
        [rawIpopOpts]
    )

    const keywordGroupOptions = useMemo(
        () =>
            getOptions('KEYWORDGROUPNAMES').map((o) => ({
                value: o.value,
                label: o.label,
            })),
        [getOptions]
    )

    const sourceTypeOptions = useMemo(
        () =>
            rawSourceTypeOpts.map((o) => ({
                value: String(o.code ?? ''),
                label: String(o.display ?? ''),
            })),
        [rawSourceTypeOpts]
    )

    const accessOptions = useMemo(
        () =>
            rawAccessOpts.map((o) => ({
                value: String(o.code ?? ''),
                label: String(o.display ?? ''),
            })),
        [rawAccessOpts]
    )

    const coverageCodeOptions = useMemo(
        () =>
            rawCoverageCodeOpts.map((o) => ({
                value: String(o.coveragecode ?? ''),
                label: String(o.coveragecode ?? ''),
            })),
        [rawCoverageCodeOpts]
    )

    const riskItemCodeOptions = useMemo(
        () =>
            rawRiskItemCodeOpts.map((o) => ({
                value: String(o.code ?? ''),
                label: String(o.display ?? ''),
            })),
        [rawRiskItemCodeOpts]
    )

    const coverageRiskCategoryOptions = useMemo(
        () =>
            rawCoverageRiskCategoryOpts.map((o) => ({
                value: String(o.keywordvalue ?? ''),
                label: String(o.keyworddisplay ?? ''),
            })),
        [rawCoverageRiskCategoryOpts]
    )

    const isListType = keywordtype === 'List'

    // Field Source Repeater handlers (powered by useFieldArray)
    const handleAddFieldSourceRow = useCallback(() => {
        appendFieldSourceRow({
            id: `fs-${Date.now()}`,
            storepriority: '',
            sourcetype: '',
            fieldvaluesource: '',
            propertyinfo: '',
            expression: '',
            methodname: '',
            fieldvaluecode: '',
            lookup: '',
            keywordvalue: '',
            keyworddisplay: '',
        })
    }, [appendFieldSourceRow])

    const handleRemoveFieldSourceRow = useCallback(
        (index: number) => {
            removeFieldSourceRow(index)
        },
        [removeFieldSourceRow]
    )

    // Auto-add first field source row when chkfieldsource is toggled to true
    const prevChkFieldSourceRef = useRef(chkfieldsource)
    useEffect(() => {
        if (chkfieldsource && !prevChkFieldSourceRef.current) {
            const currentRows = getValues('fieldSourceRows')
            if (currentRows.length === 0) {
                handleAddFieldSourceRow()
            }
        }
        prevChkFieldSourceRef.current = chkfieldsource
    }, [chkfieldsource, getValues, handleAddFieldSourceRow])

    // Set defaults once when master options + API options load
    const defaultsSetRef = useRef(false)

    useEffect(() => {
        if (defaultsSetRef.current) return
        const current = getValues()

        let updated = false
        if (!current.defaultvisibility) {
            setValue('defaultvisibility', 'SHOW')
            updated = true
        }
        if (!current.inputoroutput) {
            setValue('inputoroutput', 'Input')
            updated = true
        }
        if (!current.defaultaccess) {
            setValue('defaultaccess', 'null')
            updated = true
        }
        // Mark as done — either defaults were applied or values already existed
        if (updated || (current.defaultvisibility && current.inputoroutput)) {
            defaultsSetRef.current = true
        }
    }, [getValues, setValue, ipopOptions, accessOptions])

    const hasVersionOptions = fpvlOptions.length > 0

    return {
        // Targeted watched fields (no blanket watch)
        chkfieldsource,
        fromeffectivedate,
        fieldSourceRows,
        isListType,
        hasVersionOptions,

        // Select options
        keywordTypeOptions,
        fmKeywordTypeOptions,
        parentKeywordOptions,
        visibilityOptions,
        accessOptions,
        fpvlOptions,
        ipopOptions,
        keywordGroupOptions,
        sourceTypeOptions,
        coverageCodeOptions,
        riskItemCodeOptions,
        coverageRiskCategoryOptions,

        // Field source repeater (useFieldArray-powered)
        handleAddFieldSourceRow,
        handleRemoveFieldSourceRow,
    }
}
