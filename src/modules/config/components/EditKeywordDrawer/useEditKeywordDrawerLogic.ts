import { useState, useCallback, useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import {
    keywordQueryKeys,
    useGetProductKeywordDatasource,
} from '../../hooks/useKeywords'
import { newInputFormSchema } from '../../schemas/newInputForm.schema'
import { INITIAL_FORM_DATA } from '../AddNewInputDrawer/useAddNewInputDrawerLogic'
import { getSelectedConfig } from '@/store/authStore'
import type {
    ProductKeyword,
    NewInputFormData,
    EditSection,
    UseEditKeywordDrawerLogicProps,
    FieldSourceRow,
} from '../../types'
import type { DatasourceItem } from '../../services/keywordService'

/**
 * Map a single API datasource item to a FieldSourceRow for the form.
 * Metadata is a JSON string containing fieldvaluesource + associated fields.
 */
function mapDatasourceItemToRow(
    item: DatasourceItem,
    index: number
): FieldSourceRow {
    let meta: Record<string, string> = {}
    try {
        meta = JSON.parse(item.metadata || '{}')
    } catch {
        // invalid JSON — use empty defaults
    }

    return {
        id: `fs-edit-${index}-${Date.now()}`,
        storepriority: item.storepriority || '',
        sourcetype: item.sourcetype || '',
        fieldvaluesource: meta.fieldvaluesource || '',
        propertyinfo: meta.propertyinfo || '',
        expression: meta.expression || '',
        methodname: meta.methodname || '',
        fieldvaluecode: meta.fieldvaluecode || item.fieldvaluecode || '',
        lookup: meta.lookup || '',
        keywordvalue: meta.keywordvalue || '',
        keyworddisplay: meta.keyworddisplay || '',
    }
}

export function mapKeywordToFormData(kw: ProductKeyword): NewInputFormData {
    return {
        keyword: kw.keyword || '',
        keywordcaption: kw.keywordcaption || '',
        keywordsection: kw.keywordsection || '',
        keywordtype: kw.keywordtype || kw.keyworddatatype || '',
        keyworddatatype: kw.keyworddatatype || '',
        listvaluedatatype: kw.listvaluedatatype || '',
        parentkeyword: kw.parentkeyword || '',
        keysequence: kw.keysequence != null ? String(kw.keysequence) : '',
        ismandatory: !!kw.ismandatory,
        regex: kw.regex || '',
        minvalue:
            kw.keyminvalue != null
                ? String(kw.keyminvalue)
                : kw.minvalue != null
                  ? String(kw.minvalue)
                  : '',
        maxvalue:
            kw.keymaxvalue != null
                ? String(kw.keymaxvalue)
                : kw.maxvalue != null
                  ? String(kw.maxvalue)
                  : '',
        minlength: kw.minlength != null ? String(kw.minlength) : '',
        maxlength: kw.maxlength != null ? String(kw.maxlength) : '',
        defaultvalue: kw.defaultvalue || '',
        defaultvisibility:
            kw.defaultvisibility ||
            (kw.defaultuibehavior === 'HIDE' ? 'HIDE' : 'SHOW'),
        defaultaccess: kw.defaultaccess || 'null',
        fromversionid: kw.fromversionid != null ? String(kw.fromversionid) : '',
        toversionid: kw.toversionid != null ? String(kw.toversionid) : '',
        fromeffectivedate: kw.fromeffectivedate || '',
        toeffectivedate: kw.toeffectivedate || '',
        inputoroutput: kw.inputoroutput || '',
        keywordsectiondropdown: kw.keywordsection || '',
        coveragecode: kw.coveragecode || '',
        riskitemcode: kw.riskitemcode || '',
        coverageriskcategory: kw.coverageriskcategory || '',
        chkfieldsource: !!kw.chkfieldsource,
        addonstype: kw.addonstype || '',
        defaultvalueadditionstep: kw.defaultadditionstep || '',
        fieldSourceRows: [],
    }
}

export function useEditKeywordDrawerLogic({
    editingKeyword,
    apiFilter,
    onClose,
}: UseEditKeywordDrawerLogicProps) {
    const queryClient = useQueryClient()

    const form = useForm<NewInputFormData>({
        resolver: zodResolver(newInputFormSchema),
        defaultValues: editingKeyword
            ? mapKeywordToFormData(editingKeyword)
            : INITIAL_FORM_DATA,
    })

    const [expandedSections, setExpandedSections] = useState<Set<EditSection>>(
        new Set(['basicInfo'])
    )

    // ── Fetch existing datasource rows when editing a keyword with chkfieldsource ──
    const datasourceParams = useMemo(() => {
        if (!editingKeyword?.chkfieldsource) return null
        const { companycode } = getSelectedConfig()
        return {
            productid: apiFilter.productid ? String(apiFilter.productid) : null,
            riderid: apiFilter.riderid || null,
            lob: apiFilter.lob || null,
            sublob: apiFilter.sublob || null,
            transactioncode: apiFilter.transactioncode,
            calcstep: apiFilter.calcstep,
            keyword: editingKeyword.keyword,
            companycode,
            prodtype: apiFilter.prodtype || 'PRODUCT',
        }
    }, [editingKeyword, apiFilter])

    const { data: datasourceItems } =
        useGetProductKeywordDatasource(datasourceParams)

    // Re-initialize when editingKeyword changes
    const { reset, setValue } = form
    useEffect(() => {
        if (editingKeyword) {
            reset(mapKeywordToFormData(editingKeyword))
            setExpandedSections(new Set(['basicInfo']))
        }
    }, [editingKeyword, reset])

    // Populate fieldSourceRows once datasource data arrives
    useEffect(() => {
        if (!datasourceItems || datasourceItems.length === 0) return
        const rows = datasourceItems.map(mapDatasourceItemToRow)
        setValue('fieldSourceRows', rows)
    }, [datasourceItems, setValue])

    const isListDataType = form.watch('keywordtype') === 'List'

    const isSectionExpanded = useCallback(
        (section: EditSection) => expandedSections.has(section),
        [expandedSections]
    )

    const toggleSection = useCallback((section: EditSection) => {
        setExpandedSections((prev) => {
            const next = new Set(prev)
            if (next.has(section)) {
                next.delete(section)
            } else {
                next.add(section)
            }
            return next
        })
    }, [])

    const handleClose = useCallback(() => {
        setExpandedSections(new Set())
        onClose()
    }, [onClose])

    const refreshParentList = useCallback(() => {
        queryClient.invalidateQueries({
            queryKey: keywordQueryKeys.all,
        })
    }, [queryClient])

    return {
        form,
        isListDataType,
        isSectionExpanded,
        toggleSection,
        handleClose,
        refreshParentList,
        apiFilter,
        editingKeyword,
    }
}
