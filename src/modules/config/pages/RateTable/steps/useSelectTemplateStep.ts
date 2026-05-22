import { useEffect, useMemo, useState } from 'react'
import { useFormContext, useFieldArray, useWatch } from 'react-hook-form'

import { useTranslation } from '@/context/LanguageContext'
import { useIsMobile } from '@/hooks/useIsMobile'
import type {
    DependencyField,
    FetchField,
    TemplateMode,
} from '@/modules/config/types/RateTable/RateTableStepper.types'
import type { SelectTemplateStepProps } from '@/modules/config/types/RateTable/SelectTemplateStep.types'
import type { RateTableSidePanelFormData } from '@/modules/config/schemas/rateTableSidePanel.schema'

import { useRateTableDependencyData, useRateTableMasters } from '../../../hooks'
import {
    createInitialDependency,
    createInitialFetch,
} from '../rateTableDefaults'

export function useSelectTemplateStep({
    editingRateTable,
}: {
    editingRateTable?: SelectTemplateStepProps['editingRateTable']
}) {
    const { t } = useTranslation()
    const isDesktop = useIsMobile(1300)
    const [isBrowsePanelOpen, setIsBrowsePanelOpen] = useState(false)

    const { control, setValue, watch } =
        useFormContext<RateTableSidePanelFormData>()

    const templateMode = watch('templateMode')
    const isFieldsDisabled = templateMode === 'sameAsTemplate'

    // for template mode toggle
    const TEMPLATE_MODE_OPTIONS = [
        {
            value: 'customize',
            label: t('config.rateTables.templateMode.customize', 'Customize'),
        },
        {
            value: 'sameAsTemplate',
            label: t(
                'config.rateTables.templateMode.sameAsTemplate',
                'Same As Template'
            ),
        },
    ]

    const handleTemplateModeChange = (mode: TemplateMode) => {
        setValue('templateMode', mode)
    }

    // ── Fetch Master Data ──
    const { data: masters, isLoading: isMastersLoading } = useRateTableMasters()

    // Process masters into UI options
    const {
        CATEGORY_OPTIONS,
        CONDITION_OPTIONS,
        DATA_TYPE_OPTIONS,
        STRATEGY_OPTIONS,
        KEYWORD_OPTIONS,
    } = useMemo(() => {
        const findMaster = (code: string) =>
            masters?.find((m) => m.mastertypecode === code)?.validoptions || []

        return {
            CATEGORY_OPTIONS: findMaster('RTDF').map((o) => ({
                value: String(o.code).toLowerCase() as
                    | 'input'
                    | 'custom'
                    | 'output',
                label: String(o.display ?? ''),
            })),
            CONDITION_OPTIONS: findMaster('RTCD').map((o) => ({
                value: String(o.keywordvalue ?? ''),
                label: String(o.keyworddisplay ?? ''),
            })),
            DATA_TYPE_OPTIONS: findMaster('RTNTKEYWORDTYPE').map((o) => ({
                value: String(o.code ?? ''),
                label: String(o.display ?? ''),
            })),
            STRATEGY_OPTIONS: [
                { value: 'mandatory' as const, label: 'Mandatory' },
                { value: 'optional' as const, label: 'Optional' },
            ],
            KEYWORD_OPTIONS: findMaster('RTKD').map((o) => ({
                value: String(o.keyword ?? ''),
                label: String(o.keyword ?? ''),
                type: String(o.keywordtype ?? ''),
                datatype: String(o.keyworddatatype ?? ''),
            })),
        }
    }, [masters])

    // Fetch dependency data if editing
    const { data: dependencyData, isLoading: isDependencyLoading } =
        useRateTableDependencyData(
            editingRateTable?.ratetableid,
            !!editingRateTable?.ratetableid
        )

    // ── useFieldArray for structural ops (append/remove) + stable IDs ──
    const {
        fields: depFieldIds,
        append: appendDep,
        remove: removeDep,
    } = useFieldArray({ control, name: 'dependencies' })

    const {
        fields: fetchFieldIds,
        append: appendFetch,
        remove: removeFetch_,
    } = useFieldArray({ control, name: 'fetchFields' })

    // Live values from RHF state — reflects setValue changes immediately
    const watchedDeps = useWatch({ control, name: 'dependencies' })
    const watchedFetchFields = useWatch({ control, name: 'fetchFields' })

    // Merge stable useFieldArray IDs with live watched values
    const depFields = depFieldIds.map((field, i) => ({
        ...(watchedDeps?.[i] as DependencyField),
        id: field.id,
    }))

    const fetchFieldsArr = fetchFieldIds.map((field, i) => ({
        ...(watchedFetchFields?.[i] as FetchField),
        id: field.id,
    }))

    // Update form data when dependency data is fetched
    useEffect(() => {
        if (!dependencyData?.length) return

        // Get distinct items by keyword to avoid duplicates
        const getDistinct = <T>(arr: T[], key: keyof T): T[] => [
            ...new Map(arr.map((item) => [item[key], item])).values(),
        ]

        const distinctFilterItems = getDistinct(
            dependencyData.filter((item) => item.filterorfetch === 'FILTER'),
            'keyword'
        )
        const distinctFetchItems = getDistinct(
            dependencyData.filter((item) => item.filterorfetch === 'FETCH'),
            'keyword'
        )

        const dependencies: DependencyField[] = distinctFilterItems.map(
            (item) => ({
                id: item?.ratetabledependencyuid,
                category:
                    item?.inputorcustom.toLowerCase() as DependencyField['category'],
                fieldName: item?.keyword,
                dataType: item?.datatype,
                requirement: item?.ismandatory
                    ? ('mandatory' as const)
                    : ('optional' as const),
                conditionType: item?.comparer,
                isNullable: item?.isnullable,
                prioritySequence: item?.prioritysequence ?? 0,
                priorityScore: item?.priorityscore ?? 0,
            })
        )

        const fetchFields: FetchField[] = distinctFetchItems.map((item) => ({
            id: item?.ratetabledependencyuid,
            fieldName: item?.keyword,
            dataType: item?.datatype,
            comparer: item?.comparer,
            ismandatory: item?.ismandatory,
            isnullable: item?.isnullable,
            inputorcustom: item?.inputorcustom,
        }))

        if (dependencies.length) setValue('dependencies', dependencies)
        if (fetchFields.length) setValue('fetchFields', fetchFields)
    }, [dependencyData, setValue])

    // ── Dependency helpers (all use setValue — no object replacement, no focus loss) ──
    const updateDependency = (
        id: string,
        field: keyof DependencyField,
        value: unknown
    ) => {
        const index = depFieldIds.findIndex((d) => d.id === id)
        if (index !== -1) {
            setValue(`dependencies.${index}.${field}` as never, value as never)
        }
    }

    const handleCategoryChange = (
        id: string,
        category: 'input' | 'custom' | 'output'
    ) => {
        const index = depFieldIds.findIndex((d) => d.id === id)
        if (index !== -1) {
            setValue(
                `dependencies.${index}.category` as never,
                category as never
            )
        }
    }

    const handleKeywordChange = (id: string, keyword: string) => {
        const selectedKeyword = KEYWORD_OPTIONS.find((k) => k.value === keyword)
        const index = depFieldIds.findIndex((d) => d.id === id)
        if (index !== -1) {
            setValue(
                `dependencies.${index}.fieldName` as never,
                keyword as never
            )
            if (selectedKeyword?.datatype) {
                setValue(
                    `dependencies.${index}.dataType` as never,
                    selectedKeyword.datatype as never
                )
            }
        }
    }

    const addDependency = () => {
        appendDep(createInitialDependency())
    }

    const removeDependency = (id: string) => {
        if (depFieldIds.length === 1) {
            setValue(
                'dependencies.0' as never,
                createInitialDependency() as never
            )
        } else {
            const index = depFieldIds.findIndex((d) => d.id === id)
            if (index !== -1) removeDep(index)
        }
    }

    // ── Fetch helpers ──
    const updateFetch = (
        id: string,
        field: keyof FetchField,
        value: unknown
    ) => {
        const index = fetchFieldIds.findIndex((f) => f.id === id)
        if (index !== -1) {
            setValue(`fetchFields.${index}.${field}` as never, value as never)
        }
    }

    const addFetch = () => {
        appendFetch(createInitialFetch())
    }

    const removeFetch = (id: string) => {
        if (fetchFieldIds.length === 1) {
            setValue('fetchFields.0' as never, createInitialFetch() as never)
        } else {
            const index = fetchFieldIds.findIndex((f) => f.id === id)
            if (index !== -1) removeFetch_(index)
        }
    }

    return {
        t,
        isDesktop,
        isBrowsePanelOpen,
        setIsBrowsePanelOpen,
        isFieldsDisabled,
        isMastersLoading,
        isDependencyLoading,
        TEMPLATE_MODE_OPTIONS,
        handleTemplateModeChange,
        CATEGORY_OPTIONS,
        CONDITION_OPTIONS,
        DATA_TYPE_OPTIONS,
        STRATEGY_OPTIONS,
        KEYWORD_OPTIONS,
        depFields,
        fetchFieldsArr,
        updateDependency,
        handleCategoryChange,
        handleKeywordChange,
        addDependency,
        removeDependency,
        updateFetch,
        addFetch,
        removeFetch,
    }
}
