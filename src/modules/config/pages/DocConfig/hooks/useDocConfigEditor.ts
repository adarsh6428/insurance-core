/**
 * useDocConfigEditor Hook
 * Business logic for the DocConfig editor form — field masters, conditional logic,
 * variant dependency save, rate table, and multi-step save.
 * Dependencies are managed via useFieldArray in the form (not local state).
 */

import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useTranslation } from '@/context/LanguageContext'
import {
    fetchDocConfigFieldMasters,
    fetchDocConfigRTKDKeywords,
    fetchDocTypes,
    fetchDocConfigTemplates,
    fetchVariantDependencies,
    fetchVariantMap,
    fetchVariantDynamicColumns,
    saveDocType,
    saveVariantDependency,
    saveDocConfigMap,
    saveVariantMap,
} from '../services/docConfigService'
import { getOptionsForCode } from '@modules/config/services/keywordService'
import { DOC_CONFIG_QUERY_KEY } from '../constants'
import type {
    IDocConfigItem,
    IVariantDependencyItem,
    IVariantMapItem,
} from '../types'
import type {
    VariantDependencyFormItem,
    RateTableRowFormItem,
    DocConfigEditorFormData,
} from '../schemas/docConfigEditor.schema'

// ============================================================================
// Hook
// ============================================================================

export interface DocConfigEditorContext {
    lob: string
    sublob: string
    transactioncode: string
    productid: string
    variationtype: string
}

export function useDocConfigEditor(
    editItem: IDocConfigItem | null,
    isOpen: boolean,
    formContext?: DocConfigEditorContext
) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { selectedConfig, user } = useAuthStore()
    const { showToast } = useUIStore()

    // ─── Rate table state
    const [rateTableRows, setRateTableRows] = useState<RateTableRowFormItem[]>(
        []
    )
    const [isDependencySaved, setIsDependencySaved] = useState(false)

    // ─── Template state
    const [skipTemplate, setSkipTemplate] = useState(true)
    const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(
        null
    )

    // ─── Track saved dependencies for rate table columns
    const [savedDependencies, setSavedDependencies] = useState<
        VariantDependencyFormItem[]
    >([])

    // ─── Fetch field value code masters
    const { data: fieldMasters = [], isLoading: isMastersLoading } = useQuery({
        queryKey: ['docConfig', 'fieldMasters', selectedConfig.companycode],
        queryFn: fetchDocConfigFieldMasters,
        enabled: isOpen,
        staleTime: 60 * 60 * 1000,
    })

    // ─── Fetch document types from dedicated API
    const { data: docTypesRaw = [], isLoading: isTypesLoading } = useQuery({
        queryKey: ['docConfig', 'docTypes'],
        queryFn: () => fetchDocTypes(),
        enabled: isOpen,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Fetch templates (when configdoctype is selected)
    const { data: templates = [], isLoading: isTemplatesLoading } = useQuery({
        queryKey: [
            'docConfig',
            'templates',
            selectedConfig.companycode,
            editItem?.configdoctype,
        ],
        queryFn: () =>
            fetchDocConfigTemplates({
                productid: selectedConfig.productid
                    ? Number(selectedConfig.productid)
                    : null,
                riderid: selectedConfig.riderid
                    ? Number(selectedConfig.riderid)
                    : null,
                lob: selectedConfig.lob || null,
                sublob: selectedConfig.sublob || null,
                transactioncode: selectedConfig.transactioncode || null,
                companycode: selectedConfig.companycode || null,
                configdoctype: editItem?.configdoctype || null,
                doccategory: null,
            }),
        enabled: isOpen && !!editItem?.configdoctype,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Variant type from form (live) — triggers fetch when user selects MULTIPLE
    const isMultiple = formContext?.variationtype === 'MULTIPLE'

    const variantDepsEnabled =
        isOpen && !!editItem?.configdocmappingcode && isMultiple
    const variantMapEnabled =
        isOpen && !!editItem?.configdocmappingcode && isMultiple

    // ─── Fetch existing variant dependencies (when editing + MULTIPLE)
    const { data: existingDependencies = [] } = useQuery({
        queryKey: ['docConfig', 'variantDeps', editItem?.configdocmappingcode],
        queryFn: () =>
            fetchVariantDependencies({
                configdocmappingcode: editItem?.configdocmappingcode || '',
                sectioncode: null,
                companycode: selectedConfig.companycode || null,
            }),
        enabled: variantDepsEnabled,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Fetch existing variant map / rate table rows (when editing + MULTIPLE)
    const { data: existingVariantMap = [] } = useQuery({
        queryKey: ['docConfig', 'variantMap', editItem?.configdocmappingcode],
        queryFn: () =>
            fetchVariantMap({
                configdocmappingcode: editItem?.configdocmappingcode || '',
                companycode: selectedConfig.companycode || null,
            }),
        enabled: variantMapEnabled,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Fetch dynamic columns from API (when editing + MULTIPLE)
    const { data: dynamicColumns = [] } = useQuery({
        queryKey: [
            'docConfig',
            'variantDynCols',
            editItem?.configdocmappingcode,
        ],
        queryFn: () =>
            fetchVariantDynamicColumns({
                configdocmappingcode: editItem?.configdocmappingcode || '',
                templatetype: 'DATA',
                companycode: selectedConfig.companycode || undefined,
            }),
        enabled: variantMapEnabled,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Track open session to re-populate from cached data on reopen
    const openSessionRef = useRef(0)
    useEffect(() => {
        if (isOpen) {
            openSessionRef.current += 1
        }
    }, [isOpen])

    // ─── Populate saved dependencies from fetched data
    useEffect(() => {
        if (!isOpen || !editItem) return
        if (existingDependencies.length === 0) return
        if (savedDependencies.length > 0) return

        const mapped = existingDependencies.map(
            (dep: IVariantDependencyItem) => ({
                id: String(dep.id),
                inputoroutput: (dep.inputoroutput ||
                    dep.filterorfetch ||
                    'INPUT') as 'INPUT' | 'CUSTOM' | 'OUTPUT',
                dependencykeyword: dep.dependencykeyword || '',
                comparer: dep.comparer || '',
            })
        )
        setSavedDependencies(mapped)
        setIsDependencySaved(true)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editItem, isOpen, existingDependencies, openSessionRef.current])

    // ─── Populate rate table rows from fetched variant map
    useEffect(() => {
        if (!isOpen || !editItem) return
        if (existingVariantMap.length === 0) return
        if (rateTableRows.length > 0) return

        const mapped = existingVariantMap.map((item: IVariantMapItem) => ({
            id: String(item.id),
            values: (() => {
                try {
                    return JSON.parse(item.customjson) as Record<string, string>
                } catch {
                    return {}
                }
            })(),
        }))
        setRateTableRows(mapped)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editItem, isOpen, existingVariantMap, openSessionRef.current])

    // ─── Dropdown options derived from masters
    const levelOptions = useMemo(
        () => getOptionsForCode(fieldMasters, 'APILEVEL'),
        [fieldMasters]
    )
    const typeOptions = useMemo(
        () =>
            docTypesRaw.map((dt) => ({
                value: dt.doctypecode,
                label: dt.doctypename || dt.doctypecode,
            })),
        [docTypesRaw]
    )
    const lobOptions = useMemo(
        () =>
            getOptionsForCode(
                fieldMasters,
                'LOBMASTER',
                'keywordvalue',
                'keyworddisplay'
            ),
        [fieldMasters]
    )
    const sublobOptions = useMemo(
        () =>
            getOptionsForCode(
                fieldMasters,
                'SUBLOBMASTER',
                'keywordvalue',
                'keyworddisplay'
            ),
        [fieldMasters]
    )
    const transactionOptions = useMemo(
        () =>
            getOptionsForCode(
                fieldMasters,
                'TRANSACTIONMASTER',
                'transactioncode',
                'transactionname'
            ),
        [fieldMasters]
    )
    const productOptions = useMemo(
        () =>
            getOptionsForCode(
                fieldMasters,
                'productmaster',
                'productid',
                'productname'
            ),
        [fieldMasters]
    )
    // Re-fetch RTKD keywords when LOB/Product/Transaction form values change
    // DB: id=3913-3916 call rerender with LOB/SUBLOB/TRANSACTIONCODE/PRODUCTID context
    const hasFormContext =
        !!formContext?.lob ||
        !!formContext?.sublob ||
        !!formContext?.transactioncode ||
        !!formContext?.productid
    const { data: rtkdMasters } = useQuery({
        queryKey: [
            'docConfig',
            'rtkdKeywords',
            selectedConfig.companycode,
            formContext?.lob,
            formContext?.sublob,
            formContext?.transactioncode,
            formContext?.productid,
        ],
        queryFn: () =>
            fetchDocConfigRTKDKeywords({
                lob: formContext?.lob || '',
                sublob: formContext?.sublob || '',
                transactioncode: formContext?.transactioncode || '',
                productid: formContext?.productid || '',
                companycode: selectedConfig.companycode || '',
            }),
        enabled: isOpen && hasFormContext,
        staleTime: 5 * 60 * 1000,
    })
    const keywordOptions = useMemo(
        () =>
            hasFormContext && rtkdMasters
                ? getOptionsForCode(rtkdMasters, 'RTKD', 'keyword', 'keyword')
                : getOptionsForCode(fieldMasters, 'RTKD', 'keyword', 'keyword'),
        [fieldMasters, rtkdMasters, hasFormContext]
    )
    const comparerOptions = useMemo(
        () =>
            getOptionsForCode(
                fieldMasters,
                'RTCD',
                'keywordvalue',
                'keyworddisplay'
            ),
        [fieldMasters]
    )
    const variationOptions = [
        { value: 'SINGLE', label: 'Single' },
        { value: 'MULTIPLE', label: 'Multiple' },
    ]
    const ioOptions = useMemo(() => {
        const opts = getOptionsForCode(fieldMasters, 'RTDF', 'code', 'display')
        return opts.length > 0
            ? opts
            : [
                  { value: 'INPUT', label: 'Input' },
                  { value: 'CUSTOM', label: 'Custom' },
                  { value: 'OUTPUT', label: 'Output' },
              ]
    }, [fieldMasters])

    // ─── Save new doc type mutation
    const saveDocTypeMutation = useMutation({
        mutationFn: saveDocType,
        onSuccess: () => {
            showToast(
                t(
                    'config.docConfig.typeAdded',
                    'New document type added successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({
                queryKey: ['docConfig', 'docTypes'],
            })
        },
        onError: (error: Error) => {
            showToast(
                t(
                    'config.docConfig.typeAddError',
                    'Failed to add type: {{error}}',
                    { error: error.message }
                ),
                'error'
            )
        },
    })

    // ─── Save variant dependency mutation
    const saveVariantDependencyMutation = useMutation({
        mutationFn: saveVariantDependency,
        onError: (error: Error) => {
            showToast(
                t(
                    'config.docConfig.dependencySaveError',
                    'Failed to save dependencies: {{error}}',
                    { error: error.message }
                ),
                'error'
            )
        },
    })

    // ─── Add new doc type
    const handleAddDocType = useCallback(
        async (typeName: string) => {
            await saveDocTypeMutation.mutateAsync({
                doctypename: typeName,
                addedupdatedby: user?.id || 'System',
                companycode: selectedConfig.companycode || '',
            })
        },
        [saveDocTypeMutation, user, selectedConfig]
    )

    // ─── Save variant dependencies (reads from form data passed as param)
    const handleSaveDependencies = useCallback(
        async (
            configdocmappingcode: string,
            dependencies: VariantDependencyFormItem[]
        ) => {
            const items = dependencies.map((dep) => ({
                configdocmappingcode,
                dependencykeyword: dep.dependencykeyword,
                comparer: dep.comparer,
                inputoroutput: dep.inputoroutput,
                addedupdatedby: user?.id || 'System',
                keywordtype: 'String',
                datatype: 'Text',
                filterorfetch: 'FILTER',
                singleorrange: 'SINGLE',
                datasource: null,
                companycode: selectedConfig.companycode || '',
            }))
            await saveVariantDependencyMutation.mutateAsync(items)

            showToast(
                t(
                    'config.docConfig.dependencySaved',
                    'Variant dependencies saved successfully'
                ),
                'success'
            )
            setSavedDependencies(dependencies)
            setIsDependencySaved(true)
            // Reset local rate table rows so refetched data takes precedence
            setRateTableRows([])

            // Refetch variant dependencies, dynamic columns, and rate table data from the API
            await Promise.all([
                queryClient.refetchQueries({
                    queryKey: [
                        'docConfig',
                        'variantDeps',
                        configdocmappingcode,
                    ],
                }),
                queryClient.refetchQueries({
                    queryKey: [
                        'docConfig',
                        'variantDynCols',
                        configdocmappingcode,
                    ],
                }),
                queryClient.refetchQueries({
                    queryKey: ['docConfig', 'variantMap', configdocmappingcode],
                }),
            ])
        },
        [
            user,
            selectedConfig,
            saveVariantDependencyMutation,
            showToast,
            t,
            queryClient,
        ]
    )

    // ─── Rate table handlers
    const handleAddRateTableRow = useCallback(() => {
        setRateTableRows((prev) => [
            ...prev,
            { id: crypto.randomUUID(), values: {} },
        ])
    }, [])

    const handleRemoveRateTableRow = useCallback((id: string) => {
        setRateTableRows((prev) => prev.filter((row) => row.id !== id))
    }, [])

    const handleUpdateRateTableCell = useCallback(
        (rowId: string, columnKey: string, value: string) => {
            setRateTableRows((prev) =>
                prev.map((row) =>
                    row.id === rowId
                        ? {
                              ...row,
                              values: { ...row.values, [columnKey]: value },
                          }
                        : row
                )
            )
        },
        []
    )

    // ─── Effective "dependency saved" flag — true if manually saved OR
    //     editing with existing dependencies already fetched from the API.
    //     This avoids a race where resetState() in the component clears
    //     the local isDependencySaved flag before the useEffect can re-set it.
    const effectiveIsDependencySaved =
        isDependencySaved || (!!editItem && existingDependencies.length > 0)

    // ─── Rate table columns derived from dynamic columns API
    const rateTableColumns = useMemo(() => {
        const dynCols = dynamicColumns as Record<string, unknown>[]
        if (dynCols.length === 0) return []
        // Extract unique keys from the dynamic column response objects
        const keySet = new Set<string>()
        const hiddenColumns = new Set([
            'statuscode',
            'updateddate',
            'configdocvariantid',
        ])
        for (const row of dynCols) {
            for (const key of Object.keys(row)) {
                if (!hiddenColumns.has(key)) {
                    keySet.add(key)
                }
            }
        }
        return Array.from(keySet).map((key) => ({
            key,
            label: key,
        }))
    }, [dynamicColumns])

    // ─── Add a default empty row when dependencies are saved and no rows exist
    useEffect(() => {
        if (
            effectiveIsDependencySaved &&
            rateTableColumns.length > 0 &&
            rateTableRows.length === 0 &&
            existingVariantMap.length === 0
        ) {
            setRateTableRows([{ id: crypto.randomUUID(), values: {} }])
        }
    }, [
        effectiveIsDependencySaved,
        rateTableColumns.length,
        rateTableRows.length,
        existingVariantMap.length,
    ])

    // ─── Save and Next — full form submission
    const handleSaveAndNext = useCallback(
        async (formData: DocConfigEditorFormData) => {
            try {
                const configdocmappingcode =
                    editItem?.configdocmappingcode || ''

                // 1. Build conditional payload based on doc level (matches SUDM evalJs)
                const selectedTemplate =
                    !skipTemplate && selectedTemplateId
                        ? templates.find((tpl) => tpl.id === selectedTemplateId)
                        : null

                const level = formData.documentLevel?.toUpperCase()
                const includeLob = level === 'LOB' || level === 'TRANSACTION'
                const includeSublob =
                    level === 'SUBLOB' || level === 'TRANSACTION'
                const includeTransaction =
                    level === 'TRANSACTION' || level === 'PRODUCTID'
                const includeProduct = level === 'PRODUCTID'

                await saveDocConfigMap({
                    configdocmappingcode,
                    doccateg: 'CUSTOM',
                    lob: includeLob ? formData.lob || null : null,
                    sublob: includeSublob ? formData.sublob || null : null,
                    productid:
                        includeProduct && formData.productid
                            ? Number(formData.productid)
                            : null,
                    riderid: selectedConfig?.riderid
                        ? Number(selectedConfig.riderid)
                        : null,
                    transactioncode: includeTransaction
                        ? formData.transactioncode || null
                        : null,
                    configdoctype: formData.configdoctype,
                    referredtemplate:
                        selectedTemplate?.configdocmappingcode || null,
                    referredconfigdocvariantid:
                        selectedTemplate?.configdocvariantid || null,
                    addedupdatedby: user?.id || 'System',
                    statuscode: 'INPR',
                    configdocvariantid: null,
                    variationtype: formData.variationtype,
                    companycode: selectedConfig.companycode || null,
                })

                // 2. Save variant map (rate table rows) if applicable
                const rowsToSave = rateTableRows
                if (
                    formData.variationtype === 'MULTIPLE' &&
                    rowsToSave.length > 0
                ) {
                    const variantMapItems = rowsToSave.map((row) => ({
                        configdocmappingcode,
                        customjson: JSON.stringify(row.values),
                        addedupdatedby: user?.id || 'System',
                        companycode: selectedConfig.companycode || '',
                    }))
                    await saveVariantMap(variantMapItems)
                }

                showToast(
                    t(
                        'config.docConfig.saveSuccess',
                        'Document configuration saved successfully'
                    ),
                    'success'
                )

                queryClient.invalidateQueries({
                    queryKey: [DOC_CONFIG_QUERY_KEY],
                })

                navigate(
                    `/config/doc-config/${btoa(configdocmappingcode)}/next`,
                    { state: { docItem: editItem } }
                )
            } catch (error) {
                showToast(
                    t(
                        'config.docConfig.saveError',
                        'Failed to save: {{error}}',
                        {
                            error:
                                error instanceof Error
                                    ? error.message
                                    : 'Unknown error',
                        }
                    ),
                    'error'
                )
            }
        },
        [
            editItem,
            user,
            selectedConfig,
            rateTableRows,
            skipTemplate,
            selectedTemplateId,
            templates,
            showToast,
            t,
            queryClient,
            navigate,
        ]
    )

    // ─── Reset state when drawer opens/closes
    const resetState = useCallback(() => {
        setRateTableRows([])
        setIsDependencySaved(false)
        setSavedDependencies([])
        setSkipTemplate(true)
        setSelectedTemplateId(null)
    }, [])

    return {
        // Masters loading
        isMastersLoading: isMastersLoading || isTypesLoading,

        // Dropdown options
        levelOptions,
        typeOptions,
        lobOptions,
        sublobOptions,
        transactionOptions,
        productOptions,
        keywordOptions,
        comparerOptions,

        // Dynamic options (fetched from API)
        variationOptions,
        ioOptions,

        // Templates
        templates,
        isTemplatesLoading,
        skipTemplate,
        setSkipTemplate,
        selectedTemplateId,
        setSelectedTemplateId,

        // Add new type
        handleAddDocType,
        isAddingType: saveDocTypeMutation.isPending,

        // Dependency save
        handleSaveDependencies,
        isSavingDependency: saveVariantDependencyMutation.isPending,
        isDependencySaved: effectiveIsDependencySaved,
        existingDependencies,

        // Rate table
        rateTableRows,
        rateTableColumns,
        handleAddRateTableRow,
        handleRemoveRateTableRow,
        handleUpdateRateTableCell,

        // Save and Next
        handleSaveAndNext,

        // Reset
        resetState,
    }
}
