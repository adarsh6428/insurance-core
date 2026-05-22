import { Download, Upload, Plus, Minus } from 'lucide-react'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useLocation } from 'react-router-dom'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { useQueryClient } from '@tanstack/react-query'
import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { Button, IconButton } from '@/components/ui/Button'
import { RadioButton } from '@/components/ui/RadioButton'
import { Select } from '@/components/ui/form-inputs/Select'
import { RHFDropdown } from '@/components/ui/form-inputs/rhf/RHFDropdown'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf/RHFTextInput'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useLanguage } from '@/context/LanguageContext'
import { getSelectedConfig, useAuthStore } from '@/store/authStore'
import { toast } from '@/utils/toast'

import type {
    IDynamicColumnItem,
    ISaveDependencyItem,
    ISaveInputDataItem,
    IVarianceRow,
    IVariationEntry,
    IVariationLocationState,
    IVariationPageProps,
    VarianceFieldValue,
    VarianceType,
} from '../../../types/Template/variation.types'
import {
    saveTemplateProductInputDependency,
    saveTemplateProductInputData,
    saveDirectDependency,
} from '../../../services/Template/templateService'
import {
    EMPTY_UUID,
    VARIANCE_TYPE_OPTIONS,
    VARIANCE_REQUIREMENT_OPTIONS,
    DEFAULT_VARIANCE_ROW,
} from '../../../constants'
import {
    useVariationKeywords,
    useComparerOptions,
    useGetDependencyData,
    useGetDependenciesDynamicColumn,
    useKeywordValueOptions,
} from './useVariation'

// ─── Constants ──────────────────────────────────────────────────────────────

const VARIANCE_COLUMN_HEADERS = [
    { key: 'type', i18nKey: 'config.template.variation.type', label: 'Type' },
    {
        key: 'keyword',
        i18nKey: 'config.template.variation.keyword',
        label: 'Keyword',
    },
    {
        key: 'dataType',
        i18nKey: 'config.template.variation.dataType',
        label: 'Data Type',
    },
    {
        key: 'keywordType',
        i18nKey: 'config.template.variation.keywordType',
        label: 'Keyword Type',
    },
    {
        key: 'requirement',
        i18nKey: 'config.template.variation.requirement',
        label: 'Requirement',
    },
    {
        key: 'comparer',
        i18nKey: 'config.template.variation.comparer',
        label: 'Comparer',
    },
    {
        key: 'dataSource',
        i18nKey: 'config.template.variation.dataSource',
        label: 'Data Source',
    },
]

// ─── Component ──────────────────────────────────────────────────────────────

export const VariationPage: React.FC<IVariationPageProps> = (props) => {
    const { t } = useLanguage()
    const location = useLocation()
    const queryClient = useQueryClient()
    const state = location.state as IVariationLocationState | null

    // Props override location.state (for when embedded as a tab)
    const propertyLabel = props.propertyLabel ?? state?.propertyLabel ?? ''
    const controlId = props.controlId ?? state?.controlId ?? ''
    const { overrideCurrentTitle } = useNavigationBreadcrumb()
    useEffect(() => {
        const breadcrumbTitle = controlId || propertyLabel
        if (breadcrumbTitle) {
            overrideCurrentTitle(breadcrumbTitle)
        }
    }, [controlId, propertyLabel, overrideCurrentTitle])
    const propertyKey = props.propertyKey ?? state?.propertyKey ?? ''
    const companycode = props.companycode ?? state?.companycode ?? ''
    const templateId = props.templateId ?? state?.templateId ?? ''
    const moduleVal = props.module ?? state?.module ?? ''
    const moduleformcode = props.moduleformcode ?? state?.moduleformcode ?? ''
    const parentcontrolid =
        props.parentcontrolid ?? state?.parentcontrolid ?? ''
    const passedReferenceid = props.referenceid ?? state?.referenceid ?? ''

    // Resolved referenceid — either from props/navigation state or obtained via direct dependency call
    const [activeReferenceid, setActiveReferenceid] = useState(
        passedReferenceid && passedReferenceid !== EMPTY_UUID
            ? passedReferenceid
            : ''
    )

    // Sync activeReferenceid when props/state change (e.g. tab switch with new data)
    useEffect(() => {
        if (passedReferenceid && passedReferenceid !== EMPTY_UUID) {
            setActiveReferenceid(passedReferenceid)
        }
    }, [passedReferenceid])

    // ─── Keyword & Comparer Data ────────────────────────────────────
    const { keywordOptions, keywordMap } = useVariationKeywords(companycode)
    const { comparerOptions } = useComparerOptions(companycode)

    // ─── GET existing dependency + input data ────────────────────────
    const { data: depData } = useGetDependencyData(
        activeReferenceid,
        companycode
    )

    // ─── GET dynamic columns ────────────────────────────────────────
    const { data: dynamicColData, isFetching: isFetchingColumns } =
        useGetDependenciesDynamicColumn(activeReferenceid, companycode)

    // Derive dynamic columns from API response
    const dynamicColumns: IDynamicColumnItem[] = useMemo(
        () => dynamicColData?.data?.response ?? [],
        [dynamicColData]
    )

    // Column names derived from dynamic columns (for form key building)
    const columnNames: string[] = useMemo(
        () =>
            Array.isArray(dynamicColumns)
                ? dynamicColumns.map((col) => col.dependencykeyword)
                : [],
        [dynamicColumns]
    )

    // Fetch dropdown options for List-type keyword columns
    const { keywordOptionsMap } = useKeywordValueOptions(
        dynamicColumns,
        companycode
    )

    // ─── Variance Section State ─────────────────────────────────────
    const [varianceRows, setVarianceRows] = useState<IVarianceRow[]>([
        { id: 1, ...DEFAULT_VARIANCE_ROW },
    ])

    // ─── Variations Table State ─────────────────────────────────────
    const [variationEntries, setVariationEntries] = useState<IVariationEntry[]>(
        [{ id: 1, value: '', productinputdatauid: null, metadata: {} }]
    )
    const [isSaving, setIsSaving] = useState(false)
    const [isSavingRateTable, setIsSavingRateTable] = useState(false)

    // ─── RHF Form for variation entries + disabled fields ───────────
    const form = useForm<Record<string, string>>({
        defaultValues: {},
    })

    // Track whether GET data has been applied (to skip sync effect on initial populate)
    const [isDataLoaded, setIsDataLoaded] = useState(false)

    // ─── Populate from GET response ──────────────────────────────────
    useEffect(() => {
        const response = depData?.data?.response
        if (!response) return

        // Populate variance rows from listdepkeywords
        const depKeywords = response?.listdepkeywords ?? []

        if (depKeywords.length > 0) {
            const rows: IVarianceRow[] = depKeywords.map((dep, index) => {
                const typeValue = (dep.inputorcustom?.charAt(0)?.toUpperCase() +
                    dep.inputorcustom?.slice(1)?.toLowerCase()) as VarianceType
                return {
                    id: index + 1,
                    type: typeValue || 'Input',
                    keyword: dep.dependencykeyword,
                    dataType: dep.datatype,
                    keywordType: dep.keywordtype,
                    requirement: dep.ismandatory ? 'Mandatory' : 'Optional',
                    comparer: dep.comparer,
                    sourcesubsourcedependencyid:
                        dep.sourcesubsourcedependencyid,
                }
            })
            setVarianceRows(rows)
        }

        // Populate variation entries from listinputs
        const inputs = response?.listinputs ?? []
        const formDefaults: Record<string, string> = {}

        if (inputs.length > 0) {
            const entries: IVariationEntry[] = inputs.map((input, index) => {
                const parsed = JSON.parse(input?.metadata || '{}') as Record<
                    string,
                    unknown
                >
                return {
                    id: index + 1,
                    value: String(parsed?.[propertyKey] ?? ''),
                    productinputdatauid: input?.productinputdatauid,
                    metadata: parsed,
                }
            })
            setVariationEntries(entries)

            // Build form values from parsed metadata — use columnNames from dynamic columns
            const cols = depKeywords.map((dep) => dep.dependencykeyword)
            for (const entry of entries) {
                formDefaults[`entry_${entry.id}_default`] = String(
                    entry.metadata?.[propertyKey] ?? ''
                )
                for (const col of cols) {
                    formDefaults[`entry_${entry.id}_${col}`] = String(
                        entry.metadata?.[col] ?? ''
                    )
                }
            }
        }

        // Reset form with all values at once — after all state is set
        setTimeout(() => {
            form.reset(formDefaults)
            setIsDataLoaded(true)
        }, 0)
    }, [depData, propertyKey, form])

    // Sync form when new entries are added manually (not from GET)
    useEffect(() => {
        if (!isDataLoaded) return
        const defaults: Record<string, string> = {}
        for (const entry of variationEntries) {
            if (Array.isArray(columnNames) && columnNames.length > 0) {
                for (const col of columnNames) {
                    const key = `entry_${entry.id}_${col}`
                    defaults[key] = form.getValues(key) ?? ''
                }
            }
            const defaultKey = `entry_${entry.id}_default`
            defaults[defaultKey] = form.getValues(defaultKey) ?? ''
        }
        form.reset(defaults, { keepDirtyValues: true })
    }, [variationEntries.length, columnNames.length]) // eslint-disable-line react-hooks/exhaustive-deps

    // ─── Validation Errors ──────────────────────────────────────────
    // key: `${rowId}-${fieldName}` → error message
    const [errors, setErrors] = useState<Record<string, string>>({})

    const getError = (rowId: number, field: string) =>
        errors[`${rowId}-${field}`] ?? ''

    const clearError = (rowId: number, field: string) => {
        const key = `${rowId}-${field}`
        setErrors((prev) => {
            if (!prev[key]) return prev
            const next = { ...prev }
            delete next[key]
            return next
        })
    }

    const validateVarianceRows = useCallback((): boolean => {
        const newErrors: Record<string, string> = {}

        for (const row of varianceRows) {
            if (!row.keyword) {
                newErrors[`${row.id}-keyword`] = t(
                    'config.template.variation.keywordRequired',
                    'Keyword is required'
                )
            }
            if (!row.comparer) {
                newErrors[`${row.id}-comparer`] = t(
                    'config.template.variation.comparerRequired',
                    'Comparer is required'
                )
            }
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [varianceRows, t])

    // ─── Variance Row Handlers ──────────────────────────────────────

    const handleAddVarianceRow = () => {
        setVarianceRows((prev) => [
            ...prev,
            { id: Date.now(), ...DEFAULT_VARIANCE_ROW },
        ])
    }

    const handleRemoveVarianceRow = (id: number) => {
        if (varianceRows.length <= 1) return
        setVarianceRows((prev) => prev.filter((r) => r.id !== id))
    }

    const handleVarianceChange = (
        id: number,
        field: keyof IVarianceRow,
        value: VarianceFieldValue
    ) => {
        clearError(id, field)

        setVarianceRows((prev) =>
            prev.map((r) => {
                if (r.id !== id) return r
                const updated = { ...r, [field]: value }
                if (field === 'keyword' && typeof value === 'string') {
                    const kw = keywordMap.get(value)
                    updated.dataType = kw?.keyworddatatype ?? ''
                    updated.keywordType = kw?.keywordtype ?? ''
                }
                return updated
            })
        )
    }

    const handleAddEntry = () => {
        setVariationEntries((prev) => [
            ...prev,
            {
                id: Date.now(),
                value: '',
                productinputdatauid: null,
                metadata: {},
            },
        ])
    }

    const handleRemoveEntry = (id: number) => {
        if (variationEntries.length <= 1) return
        setVariationEntries((prev) => prev.filter((e) => e.id !== id))
    }

    // ─── Save & Add Entries ─────────────────────────────────────────

    const handleSaveAndAddEntries = useCallback(async () => {
        if (!validateVarianceRows()) return

        const user = useAuthStore.getState()?.user
        const addedby = user?.email ?? ''

        const dependencies: ISaveDependencyItem[] = varianceRows.map(
            (row, index) => ({
                sourcesubsourcedependencyid: row.sourcesubsourcedependencyid,
                inputorcustom: row.type.toUpperCase(),
                dependencykeyword: row.keyword,
                filterorfetch: 'FILTER',
                datatype: row.dataType,
                sequence: index,
                datasource: null,
                comparer: row.comparer,
                ismandatory: row.requirement === 'Mandatory',
                keywordtype: row.keywordType,
            })
        )

        setIsSaving(true)
        try {
            // Step 1: If no referenceid, get one via direct dependency call
            let refId = activeReferenceid
            if (!refId) {
                const { productid: sessionProductId, riderid: sessionRiderId } =
                    getSelectedConfig()
                const res = await saveDirectDependency({
                    fktemplateuid: templateId,
                    productid: sessionProductId
                        ? Number(sessionProductId)
                        : null,
                    riderid: sessionRiderId ? Number(sessionRiderId) : null,
                    keywordgroupid: null,
                    inputkey: controlId,
                    listinputproperties: [
                        { propertyname: propertyKey, propertyvalue: null },
                    ],
                    metadata: null,
                    hasaddlcondition: null,
                    addlcondition: null,
                    fromversionid: null,
                    toversionid: null,
                    fromeffectivedate: null,
                    toeffectivedate: null,
                    addedby,
                    module: moduleVal,
                    moduleformcode,
                    parentcontrolid,
                    companycode,
                })
                refId = res?.data?.response?.templateproductinputuid ?? ''
                if (!refId) {
                    toast.error(
                        t(
                            'config.template.variation.initFailed',
                            'Failed to initialize. Please try again.'
                        )
                    )
                    setIsSaving(false)
                    return
                }
                setActiveReferenceid(refId)
            }

            // Step 2: Save dependencies with the resolved referenceid
            await saveTemplateProductInputDependency({
                referenceid: refId,
                appcode: 'CONFIG',
                dependencies,
                companycode,
                addedby,
            })
            toast.success(
                t(
                    'config.template.variation.dependenciesSaved',
                    'Dependencies saved successfully'
                )
            )

            // Refetch dynamic columns so the Variations Table updates
            queryClient.invalidateQueries({
                queryKey: ['dependencies-dynamic-column', refId, companycode],
            })
        } catch {
            toast.error(
                t(
                    'config.template.variation.dependenciesFailed',
                    'Failed to save dependencies. Please try again.'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [
        validateVarianceRows,
        varianceRows,
        activeReferenceid,
        companycode,
        templateId,
        controlId,
        moduleVal,
        moduleformcode,
        parentcontrolid,
        propertyKey,
        queryClient,
        t,
    ])

    // ─── Save Rate Table ────────────────────────────────────────────

    const handleSaveRateTable = useCallback(async () => {
        const formValues = form.getValues()
        const allColumns = [
            'default',
            ...(Array.isArray(columnNames) ? columnNames : []),
        ]
        let hasEmpty = false

        for (const entry of variationEntries) {
            for (const col of allColumns) {
                const key = `entry_${entry.id}_${col}`
                const val = formValues?.[key]?.trim()
                if (!val) {
                    form.setError(key, {
                        type: 'required',
                        message: t('common.required', 'Required'),
                    })
                    hasEmpty = true
                }
            }
        }

        if (hasEmpty) {
            toast.error(
                t(
                    'config.template.variation.fillAllFields',
                    'Please fill all fields in the variations table'
                )
            )
            return
        }

        const user = useAuthStore.getState()?.user
        const addedby = user?.email ?? ''
        const { regcode } = getSelectedConfig() ?? {}

        const listinputs: ISaveInputDataItem[] = variationEntries.map(
            (entry, index) => {
                const isNew = !entry.productinputdatauid
                const metadata: Record<string, unknown> = { isNew }
                // propertyKey column (first column — e.g. txt_VariationsText)
                metadata[propertyKey] =
                    formValues?.[`entry_${entry.id}_default`] ?? ''
                // keyword columns
                if (Array.isArray(columnNames) && columnNames.length > 0) {
                    for (const col of columnNames) {
                        metadata[col] =
                            formValues?.[`entry_${entry.id}_${col}`] ?? ''
                    }
                }
                return {
                    productinputdatauid: entry.productinputdatauid,
                    metadata: JSON.stringify(metadata),
                    sequence: index,
                }
            }
        )

        setIsSavingRateTable(true)
        try {
            await saveTemplateProductInputData({
                fktemplateproductinputuid: activeReferenceid,
                listinputs,
                regcode: regcode ?? '',
                addedby,
                companycode,
            })
            toast.success(
                t(
                    'config.template.variation.rateTableSaved',
                    'Rate table saved successfully'
                )
            )
        } catch {
            toast.error(
                t(
                    'config.template.variation.rateTableFailed',
                    'Failed to save rate table. Please try again.'
                )
            )
        } finally {
            setIsSavingRateTable(false)
        }
    }, [
        form,
        columnNames,
        variationEntries,
        propertyKey,
        activeReferenceid,
        companycode,
        t,
    ])

    // ─── Render helpers ─────────────────────────────────────────────

    /** Render the input for a dynamic column cell — dropdown for List, text for others */
    const renderColumnInput = (
        entry: IVariationEntry,
        col: IDynamicColumnItem
    ) => {
        const fieldName = `entry_${entry.id}_${col.dependencykeyword}`

        if (col.keywordtype === 'List') {
            const options = keywordOptionsMap[col.dependencykeyword] ?? []
            return (
                <RHFDropdown
                    name={fieldName}
                    options={options}
                    placeholder={t('common.select', 'Select')}
                    size="sm"
                />
            )
        }

        return <RHFTextInput name={fieldName} size="sm" />
    }

    return (
        <div className="space-y-4">
            <Accordion defaultOpen={['variance', 'variations-table']} multiple>
                {({ isOpen, toggle }) => (
                    <>
                        {/* ─── Variance Section ──────────────────────── */}
                        <AccordionItem
                            id="variance"
                            isOpen={isOpen('variance')}
                            onToggle={() => toggle('variance')}
                            className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm"
                            headerClassName="px-6 py-4"
                            bodyClassName="px-6 pb-6 space-y-4"
                            header={
                                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 uppercase tracking-wide">
                                    {t(
                                        'config.template.variation.variance',
                                        'Variance'
                                    )}
                                </h3>
                            }
                        >
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                {t(
                                    'config.template.variation.description',
                                    "Let's define all parameters on which variations need to be set..."
                                )}
                            </p>

                            {/* Column labels + rows — scrollable on smaller screens */}
                            <div className="overflow-x-auto">
                                <div className="grid items-end gap-2 px-2.5 pb-2.5 border-b border-slate-200 dark:border-slate-700 grid-cols-[minmax(13rem,2fr)_minmax(8rem,2fr)_minmax(5rem,1fr)_minmax(5rem,1fr)_minmax(12rem,1.5fr)_minmax(8rem,2fr)_minmax(8rem,1.5fr)_5rem] min-w-280">
                                    {VARIANCE_COLUMN_HEADERS.map((col) => (
                                        <span
                                            key={col.key}
                                            className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider"
                                        >
                                            {t(col.i18nKey, col.label)}
                                        </span>
                                    ))}
                                    <span />
                                </div>

                                <div className="space-y-2 mt-2">
                                    {varianceRows.map((row) => (
                                        <div
                                            key={row.id}
                                            className="group grid items-center gap-2 bg-slate-50/80 dark:bg-slate-800/60 rounded-lg px-2.5 py-2 border border-slate-200/60 dark:border-slate-700/50 hover:border-slate-300 dark:hover:border-slate-600 transition-colors grid-cols-[minmax(13rem,2fr)_minmax(8rem,2fr)_minmax(5rem,1fr)_minmax(5rem,1fr)_minmax(12rem,1.5fr)_minmax(8rem,2fr)_minmax(8rem,1.5fr)_5rem] min-w-280"
                                        >
                                            {/* Type radio */}
                                            <RadioButton
                                                options={VARIANCE_TYPE_OPTIONS}
                                                value={row.type}
                                                onChange={(val) =>
                                                    handleVarianceChange(
                                                        row.id,
                                                        'type',
                                                        val
                                                    )
                                                }
                                                size="sm"
                                            />

                                            <Select
                                                value={row.keyword}
                                                onChange={(val) =>
                                                    handleVarianceChange(
                                                        row.id,
                                                        'keyword',
                                                        val
                                                    )
                                                }
                                                options={keywordOptions}
                                                placeholder={t(
                                                    'config.template.variation.keyword',
                                                    'Keyword'
                                                )}
                                                size="sm"
                                                error={getError(
                                                    row.id,
                                                    'keyword'
                                                )}
                                            />

                                            <div className="h-8 flex items-center px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/40 truncate">
                                                {row.dataType ? (
                                                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                                                        {row.dataType}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-slate-400 dark:text-slate-500 italic">
                                                        —
                                                    </span>
                                                )}
                                            </div>

                                            <div className="h-8 flex items-center px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/40 truncate">
                                                {row.keywordType ? (
                                                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                                                        {row.keywordType}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-slate-400 dark:text-slate-500 italic">
                                                        —
                                                    </span>
                                                )}
                                            </div>

                                            {/* Mandatory / Optional radio */}
                                            <RadioButton
                                                options={
                                                    VARIANCE_REQUIREMENT_OPTIONS
                                                }
                                                value={row.requirement}
                                                onChange={(val) =>
                                                    handleVarianceChange(
                                                        row.id,
                                                        'requirement',
                                                        val
                                                    )
                                                }
                                                size="sm"
                                            />

                                            <Select
                                                value={row.comparer}
                                                onChange={(val) =>
                                                    handleVarianceChange(
                                                        row.id,
                                                        'comparer',
                                                        val
                                                    )
                                                }
                                                options={comparerOptions}
                                                placeholder={t(
                                                    'config.template.variation.comparer',
                                                    'Comparer'
                                                )}
                                                size="sm"
                                                error={getError(
                                                    row.id,
                                                    'comparer'
                                                )}
                                            />

                                            <Button
                                                variant="primary"
                                                size="sm"
                                                className="text-xs! whitespace-nowrap shadow-sm"
                                            >
                                                {t(
                                                    'config.template.variation.selectDataSource',
                                                    'Select Data Source'
                                                )}
                                            </Button>

                                            <div className="flex items-center justify-center gap-1">
                                                <IconButton
                                                    icon={
                                                        <Plus className="w-3.5 h-3.5" />
                                                    }
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={
                                                        handleAddVarianceRow
                                                    }
                                                    className="w-7! h-7! rounded-md shadow-sm!"
                                                    aria-label={t(
                                                        'common.addRow',
                                                        'Add row'
                                                    )}
                                                />
                                                <IconButton
                                                    icon={
                                                        <Minus className="w-3.5 h-3.5" />
                                                    }
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleRemoveVarianceRow(
                                                            row.id
                                                        )
                                                    }
                                                    className="w-7! h-7! rounded-md! bg-red-500! hover:bg-red-600! text-white! shadow-sm border-red-500!"
                                                    aria-label={t(
                                                        'common.removeRow',
                                                        'Remove row'
                                                    )}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-700/50">
                                <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={handleSaveAndAddEntries}
                                    loading={isSaving}
                                    disabled={isSaving}
                                >
                                    {t(
                                        'config.template.variation.saveAndAddEntries',
                                        'Save & Add Entries'
                                    )}
                                </Button>
                            </div>
                        </AccordionItem>

                        {/* ─── Variations Table Section ───────────────── */}
                        <AccordionItem
                            id="variations-table"
                            isOpen={isOpen('variations-table')}
                            onToggle={() => toggle('variations-table')}
                            className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm mt-4"
                            headerClassName="px-6 py-4"
                            bodyClassName="px-6 pb-6 space-y-3"
                            header={
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 uppercase tracking-wide flex-1">
                                        {t(
                                            'config.template.variation.variationsTable',
                                            'Variations Table'
                                        )}
                                    </h3>
                                    <IconButton
                                        icon={<Download className="w-4 h-4" />}
                                        variant="ghost"
                                        size="sm"
                                        className="text-primary-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20"
                                        aria-label={t(
                                            'common.download',
                                            'Download'
                                        )}
                                        onClick={(e) => e.stopPropagation()}
                                    />
                                    <IconButton
                                        icon={<Upload className="w-4 h-4" />}
                                        variant="ghost"
                                        size="sm"
                                        className="text-primary-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20"
                                        aria-label={t(
                                            'common.upload',
                                            'Upload'
                                        )}
                                        onClick={(e) => e.stopPropagation()}
                                    />
                                </div>
                            }
                        >
                            {isFetchingColumns ? (
                                <SectionLoader size="sm" />
                            ) : (
                                <FormProvider {...form}>
                                    <div className="overflow-x-auto">
                                        {/* Column headers */}
                                        <div className="flex items-center gap-3 bg-slate-100/80 dark:bg-slate-900/60 rounded-lg px-4 py-2.5 border border-slate-200/80 dark:border-slate-700/60 min-w-160">
                                            {/* First column: propertyLabel */}
                                            <div className="flex-1 min-w-32">
                                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
                                                    {propertyLabel}
                                                </span>
                                            </div>
                                            {/* Dynamic keyword columns */}
                                            {Array.isArray(dynamicColumns) &&
                                                dynamicColumns.length > 0 &&
                                                dynamicColumns.map((col) => (
                                                    <div
                                                        key={
                                                            col.dependencykeyword
                                                        }
                                                        className="flex-1 min-w-32"
                                                    >
                                                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
                                                            {
                                                                col.dependencykeyword
                                                            }
                                                        </span>
                                                    </div>
                                                ))}
                                            {/* Spacer for +/- buttons */}
                                            <div className="w-16 shrink-0" />
                                        </div>

                                        {/* Entry rows */}
                                        <div className="space-y-1.5 mt-1.5">
                                            {variationEntries.map((entry) => (
                                                <div
                                                    key={entry.id}
                                                    className="group flex items-center gap-3 px-4 py-1.5 rounded-lg hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors min-w-160"
                                                >
                                                    {/* First column input: propertyLabel value */}
                                                    <div className="flex-1 min-w-32">
                                                        <RHFTextInput
                                                            name={`entry_${entry.id}_default`}
                                                            size="sm"
                                                        />
                                                    </div>
                                                    {/* Dynamic keyword column inputs */}
                                                    {Array.isArray(
                                                        dynamicColumns
                                                    ) &&
                                                        dynamicColumns.length >
                                                            0 &&
                                                        dynamicColumns.map(
                                                            (col) => (
                                                                <div
                                                                    key={
                                                                        col.dependencykeyword
                                                                    }
                                                                    className="flex-1 min-w-32"
                                                                >
                                                                    {renderColumnInput(
                                                                        entry,
                                                                        col
                                                                    )}
                                                                </div>
                                                            )
                                                        )}
                                                    <div className="flex items-center gap-1 shrink-0">
                                                        <IconButton
                                                            icon={
                                                                <Plus className="w-3.5 h-3.5" />
                                                            }
                                                            variant="primary"
                                                            size="sm"
                                                            onClick={
                                                                handleAddEntry
                                                            }
                                                            className="w-7! h-7! rounded-md! shadow-sm"
                                                            aria-label={t(
                                                                'common.addEntry',
                                                                'Add entry'
                                                            )}
                                                        />
                                                        <IconButton
                                                            icon={
                                                                <Minus className="w-3.5 h-3.5" />
                                                            }
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                handleRemoveEntry(
                                                                    entry.id
                                                                )
                                                            }
                                                            className="w-7! h-7! rounded-md! bg-red-500! hover:bg-red-600! text-white! shadow-sm border-red-500!"
                                                            aria-label={t(
                                                                'common.removeEntry',
                                                                'Remove entry'
                                                            )}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-700/50">
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={handleSaveRateTable}
                                            loading={isSavingRateTable}
                                            disabled={isSavingRateTable}
                                        >
                                            {t(
                                                'config.template.variation.saveRateTable',
                                                'Save Rate Table'
                                            )}
                                        </Button>
                                    </div>
                                </FormProvider>
                            )}
                        </AccordionItem>
                    </>
                )}
            </Accordion>
        </div>
    )
}
