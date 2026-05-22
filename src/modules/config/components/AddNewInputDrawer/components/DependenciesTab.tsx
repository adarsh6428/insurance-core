import { useQueryClient } from '@tanstack/react-query'
import { clsx } from 'clsx'
import { Plus, Trash2, Save, Download, Upload, Loader2 } from 'lucide-react'
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import {
    useForm,
    FormProvider,
    useFieldArray,
    useFormContext,
    useController,
} from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'

import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { RHFMultiSelect } from '@/components/ui/form-inputs/rhf/RHFMultiSelect'
import { RHFSearchableSelect } from '@/components/ui/form-inputs/rhf/RHFSearchableSelect'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf/RHFTextInput'
import { useTranslation } from '@/context/LanguageContext'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { downloadBase64File } from '@/services/bulkUploadService'
import { getUser } from '@/store/authStore'
import toast from '@/utils/toast'

import { useBulkUploadFlow } from '../../../hooks/useBulkUploadFlow'
import {
    useKeyDependencies,
    useUpsertKeyDependency,
    useDeleteKeyDependency,
    dependencyQueryKeys,
} from '../../../hooks/useDependencies'
import {
    useProductKeywords,
    useProductKeywordValueFull,
} from '../../../hooks/useKeywords'
import {
    downloadTemplate,
    validateConfigFile,
    uploadConfigFile,
} from '../../../services/dependencyService'
import type {
    IProductKeywordFilter,
    KeyDependency,
    DependenciesTabProps,
} from '../../../types'

import { BulkUploadFlowPanel } from './BulkUploadFlowPanel'

// ============================================================================
// Schema
// ============================================================================

const dependencyRowSchema = z.object({
    id: z.string(),
    keydependentid: z.union([z.number(), z.string(), z.null()]),
    fieldName: z.string().min(1, 'Field Name is required'),
    fieldValue: z.string().min(1, 'Field Value is required'),
    operator: z.string(),
    action: z.string(),
    logicOperator: z.string(),
    isNew: z.boolean().optional(),
})

const dependenciesFormSchema = z.object({
    rows: z.array(dependencyRowSchema),
})

type DependenciesFormData = z.infer<typeof dependenciesFormSchema>

const EMPTY_DEPENDENCIES: KeyDependency[] = []
const MASTER_KEYWORDS_DEP = ['IEUV', 'ANDORCONDITION']

const KEYDEPENDENCY_TEMPLATE_ID = 53

const ACTION_OPTIONS = [
    { value: 'Show', label: 'Show' },
    { value: 'Enable', label: 'Enable' },
    { value: 'Hide', label: 'Hide' },
    { value: 'Disable', label: 'Disable' },
]

// ============================================================================
// Toggle Button Group
// ============================================================================

interface ToggleButtonGroupProps {
    options: { value: string; label: string }[]
    value: string
    onChange: (value: string) => void
}

const ToggleButtonGroup: React.FC<ToggleButtonGroupProps> = ({
    options,
    value,
    onChange,
}) => (
    <div className="flex rounded-lg border border-slate-200 dark:border-slate-600 overflow-hidden">
        {options.map((opt) => (
            <button
                key={opt.value}
                type="button"
                onClick={() => onChange(opt.value)}
                className={clsx(
                    'px-2.5 py-1.5 text-xs font-medium transition-colors border-r last:border-r-0 border-slate-200 dark:border-slate-600',
                    value === opt.value
                        ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                )}
            >
                {opt.label}
            </button>
        ))}
    </div>
)

// ============================================================================
// Per-Row Sub-Component (RHF-isolated)
// ============================================================================

interface DependencyRowItemProps {
    index: number
    fieldNameOptions: { value: string; label: string }[]
    fieldValueSelectOptions: { value: string; label: string }[]
    selectedFieldForValues: string
    isSelectedFieldListType: boolean
    ieuvOptions: { value: string; label: string }[]
    andOrOptions: { value: string; label: string }[]
    onFieldNameChange: (value: string) => void
    onDelete: () => void
    readOnly?: boolean
}

const DependencyRowItem: React.FC<DependencyRowItemProps> = ({
    index,
    fieldNameOptions,
    fieldValueSelectOptions,
    selectedFieldForValues,
    isSelectedFieldListType,
    ieuvOptions,
    andOrOptions,
    onFieldNameChange,
    onDelete,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { setValue, control } = useFormContext<DependenciesFormData>()

    const { field: fieldNameField } = useController({
        control,
        name: `rows.${index}.fieldName`,
    })
    const { field: operatorField } = useController({
        control,
        name: `rows.${index}.operator`,
    })
    const { field: actionField } = useController({
        control,
        name: `rows.${index}.action`,
    })
    const { field: logicOperatorField } = useController({
        control,
        name: `rows.${index}.logicOperator`,
    })

    const fieldName = fieldNameField.value
    const operator = operatorField.value
    const action = actionField.value
    const logicOperator = logicOperatorField.value

    // Side effect: when fieldName changes, update parent state + clear fieldValue
    const prevFieldNameRef = useRef(fieldName)
    useEffect(() => {
        if (fieldName !== prevFieldNameRef.current) {
            prevFieldNameRef.current = fieldName
            if (fieldName) {
                onFieldNameChange(fieldName)
                setValue(`rows.${index}.fieldValue`, '')
            }
        }
    }, [fieldName, index, onFieldNameChange, setValue])

    const showFieldValueDropdown =
        fieldName === selectedFieldForValues && isSelectedFieldListType

    return (
        <div className="flex flex-wrap items-center gap-2 p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
            {/* When badge */}
            <Badge variant="info" size="sm">
                When
            </Badge>

            {/* Field Name dropdown */}
            <div className="w-48">
                <RHFSearchableSelect
                    name={`rows.${index}.fieldName`}
                    options={fieldNameOptions}
                    placeholder="Field Name"
                    size="sm"
                />
            </div>

            {/* Field Value — multiselect dropdown for list types, text input otherwise */}
            <div className="w-48">
                {showFieldValueDropdown ? (
                    <RHFMultiSelect
                        name={`rows.${index}.fieldValue`}
                        options={fieldValueSelectOptions}
                        placeholder="Field Value"
                        size="sm"
                    />
                ) : (
                    <RHFTextInput
                        name={`rows.${index}.fieldValue`}
                        placeholder="Field Value"
                        size="sm"
                    />
                )}
            </div>

            {/* IEUV buttons */}
            <ToggleButtonGroup
                options={ieuvOptions}
                value={operator}
                onChange={operatorField.onChange}
            />

            {/* Show/Enable/Hide/Disable action buttons */}
            <ToggleButtonGroup
                options={ACTION_OPTIONS}
                value={action}
                onChange={actionField.onChange}
            />

            {/* AND/OR buttons */}
            <ToggleButtonGroup
                options={andOrOptions}
                value={logicOperator}
                onChange={logicOperatorField.onChange}
            />

            {/* Delete button */}
            {readOnly ? null : (
                <IconButton
                    icon={
                        <Trash2 className="w-4 h-4 text-slate-400 hover:text-rose-500 transition-colors" />
                    }
                    aria-label={t('common.delete', 'Delete')}
                    variant="ghost"
                    size="sm"
                    onClick={onDelete}
                    className="ml-auto text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                />
            )}
        </div>
    )
}

// ============================================================================
// Main Component
// ============================================================================

export const DependenciesTab: React.FC<DependenciesTabProps> = ({
    keyword,
    apiFilter,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    const productId = apiFilter.productid ? Number(apiFilter.productid) : null
    const [isSaving, setIsSaving] = useState(false)
    const [selectedFieldForValues, setSelectedFieldForValues] =
        useState<string>('')

    // RHF form + field array
    const form = useForm<DependenciesFormData>({
        resolver: zodResolver(dependenciesFormSchema),
        defaultValues: { rows: [] },
    })
    const { fields, append, remove, replace } = useFieldArray({
        control: form.control,
        name: 'rows',
    })

    // Shared bulk upload flow
    const validateFn = useCallback(
        (file: File) =>
            validateConfigFile({
                file,
                filter: apiFilter,
                addedby: getUser()?.email ?? '',
                uploadtypecode: 'keydependency',
                uploadtemplateid: KEYDEPENDENCY_TEMPLATE_ID,
            }),
        [apiFilter]
    )
    const uploadFn = useCallback(
        (file: File) =>
            uploadConfigFile({
                file,
                filter: apiFilter,
                addedby: getUser()?.email ?? '',
                uploadtypecode: 'keydependency',
                uploadtemplateid: KEYDEPENDENCY_TEMPLATE_ID,
                extraparams: {
                    keywordgroupid: apiFilter.keywordgroupid || null,
                    isoverride: false,
                },
            }),
        [apiFilter]
    )
    const flow = useBulkUploadFlow({
        validateFn,
        uploadFn,
        onSaveSuccess: () => {
            queryClient.invalidateQueries({ queryKey: dependencyQueryKeys.all })
        },
        downloadFilePrefix: 'keydependency',
    })

    // Fetch dependencies from API
    const depFilter = useMemo(
        () => ({
            productid: apiFilter.productid,
            riderid: apiFilter.riderid || null,
            lob: apiFilter.lob,
            transactioncode: apiFilter.transactioncode,
            calcstep: apiFilter.calcstep,
            sublob: apiFilter.sublob,
            prodtype: apiFilter.prodtype,
            companycode: apiFilter.companycode,
            versionid: apiFilter.versionid,
            fieldsToMatch: ['productid'],
            keywordname: keyword,
            keywordgroupid: apiFilter.keywordgroupid || null,
        }),
        [apiFilter, keyword]
    )

    const { data: dependencies = EMPTY_DEPENDENCIES, isLoading } =
        useKeyDependencies(depFilter, !!keyword)
    const upsertMutation = useUpsertKeyDependency()
    const deleteMutation = useDeleteKeyDependency()

    // Build filter for "Field Name" dropdown matching the getproductkeyword curl
    const fieldNameFilter = useMemo<IProductKeywordFilter>(
        () => ({
            productid: apiFilter.productid,
            fieldsToMatch: null,
            riderid: null,
            lob: apiFilter.lob,
            transactioncode: apiFilter.transactioncode,
            calcstep: apiFilter.calcstep,
            sublob: apiFilter.sublob,
            prodtype: apiFilter.prodtype,
            companycode: apiFilter.companycode,
            versionid: apiFilter.versionid,
            keywordsection: null,
            keywordgroupid: apiFilter.keywordgroupid || null,
            isdependacy: true,
            keyword: null,
        }),
        [apiFilter]
    )

    // Fetch keyword options for "Field Name" dropdown (getproductkeywords)
    const { data: allKeywords = [] } = useProductKeywords(fieldNameFilter, true)
    const fieldNameOptions = useMemo(
        () =>
            allKeywords
                .filter((kw) => kw.keyword !== keyword)
                .map((kw) => ({
                    value: kw.keyword,
                    label: kw.keyword,
                })),
        [allKeywords, keyword]
    )

    // Determine if the selected field is a list type
    const isSelectedFieldListType = useMemo(() => {
        if (!selectedFieldForValues) return false
        const kw = allKeywords.find((k) => k.keyword === selectedFieldForValues)
        return (kw?.keywordtype || kw?.keyworddatatype) === 'List'
    }, [selectedFieldForValues, allKeywords])

    // Fetch values for selected field name using GetProductKeywordValue with isdependacy=false
    // Only when the selected field is a list type
    const { data: fieldValueOptions = [] } = useProductKeywordValueFull(
        apiFilter,
        selectedFieldForValues,
        !!selectedFieldForValues && isSelectedFieldListType,
        false // isdependacy = false per REFERENCE.md curl
    )

    const fieldValueSelectOptions = useMemo(
        () =>
            fieldValueOptions.map((fv) => ({
                value: (fv.keywordvalue ?? fv.keyvalue ?? '') as string,
                label: (fv.keyworddisplay ??
                    fv.keytext ??
                    fv.keywordvalue ??
                    fv.keyvalue ??
                    '') as string,
            })),
        [fieldValueOptions]
    )

    // Master keyword options for IEUV and ANDORCONDITION
    const { getOptions } = useMasterKeywordOptions(MASTER_KEYWORDS_DEP)

    const ieuvOptions = useMemo(
        () =>
            getOptions('IEUV').map((o) => ({ value: o.value, label: o.label })),
        [getOptions]
    )

    const andOrOptions = useMemo(
        () =>
            getOptions('ANDORCONDITION').map((o) => ({
                value: o.value,
                label: o.label,
            })),
        [getOptions]
    )

    // Sync API dependencies into field array, preserving unsaved new rows
    useEffect(() => {
        const apiRows: DependenciesFormData['rows'] = []
        const seenIds = new Set<string>()
        for (const dep of dependencies) {
            const id = String(dep.keydependentid)
            if (seenIds.has(id)) continue
            seenIds.add(id)
            apiRows.push({
                id,
                keydependentid: dep.keydependentid ?? null,
                fieldName: dep.changedkeyword ?? '',
                fieldValue: dep.changedkeywordvalue ?? '',
                operator: '',
                action:
                    ACTION_OPTIONS.find(
                        (o) =>
                            o.value.toLowerCase() ===
                            (dep.actiontotake || '').toLowerCase()
                    )?.value ||
                    dep.actiontotake ||
                    '',
                logicOperator: dep.operatortype || '',
                isNew: false,
            })
        }
        const currentNew = form.getValues('rows').filter((r) => r.isNew)
        replace([...apiRows, ...currentNew])
    }, [dependencies, replace, form])

    const handleAddRow = useCallback(() => {
        append({
            id: `new-${Date.now()}`,
            keydependentid: null,
            fieldName: '',
            fieldValue: '',
            operator: '',
            action: 'Show',
            logicOperator: '',
            isNew: true,
        })
    }, [append])

    // Add a default empty row only when there are no rows at all (no API data, no new)
    const defaultRowAddedRef = React.useRef(false)
    useEffect(() => {
        if (
            !defaultRowAddedRef.current &&
            !isLoading &&
            fields.length === 0 &&
            dependencies.length === 0
        ) {
            defaultRowAddedRef.current = true
            handleAddRow()
        }
    }, [isLoading, fields.length, dependencies.length, handleAddRow])

    const handleDelete = useCallback(
        async (index: number, row: DependenciesFormData['rows'][number]) => {
            if (row.isNew) {
                remove(index)
                return
            }
            try {
                await deleteMutation.mutateAsync({
                    productid: apiFilter.productid!,
                    riderid: apiFilter.riderid || null,
                    lob: apiFilter.lob,
                    sublob: apiFilter.sublob,
                    transactioncode: apiFilter.transactioncode,
                    calcstep: apiFilter.calcstep,
                    versionid: apiFilter.versionid,
                    prodtype: apiFilter.prodtype,
                    keywordid: row.id,
                })
                toast.success(
                    t('config.addInput.depDeleted', 'Dependency deleted.')
                )
                queryClient.invalidateQueries({
                    queryKey: dependencyQueryKeys.lists(),
                })
            } catch {
                toast.error(
                    t(
                        'config.addInput.depDeleteFailed',
                        'Failed to delete dependency.'
                    )
                )
            }
        },
        [remove, productId, apiFilter, deleteMutation, queryClient, t]
    )

    // Save handler — Zod validates fieldName + fieldValue via handleSubmit
    const onValid = useCallback(
        async (data: DependenciesFormData) => {
            if (data.rows.length === 0) {
                toast.info(
                    t('config.addInput.noDepToSave', 'No dependencies to save.')
                )
                return
            }
            setIsSaving(true)
            try {
                const user = getUser()
                const keydependenciesdto = data.rows.map((row) => ({
                    keydependentid: row.keydependentid,
                    transactioncode: apiFilter.transactioncode,
                    sublob: apiFilter.sublob,
                    lob: apiFilter.lob,
                    productid: productId,
                    riderid: apiFilter.riderid || null,
                    calcstep: apiFilter.calcstep,
                    changedkeyword: row.fieldName,
                    changedkeywordvalue: row.fieldValue,
                    actionedkeyword: keyword,
                    actiontotake: row.action,
                    operatortype: row.logicOperator,
                    companycode: apiFilter.companycode,
                    fkkeywordgroupid: apiFilter.keywordgroupid?.[0] || null,
                    addedby: user?.id || '',
                }))
                await upsertMutation.mutateAsync({
                    params: {
                        productid: apiFilter.productid!,
                        riderid: apiFilter.riderid || null,
                        transactioncode: apiFilter.transactioncode,
                        sublob: apiFilter.sublob,
                        lob: apiFilter.lob,
                        calcstep: apiFilter.calcstep,
                        prodtype: apiFilter.prodtype,
                        versionid: apiFilter.versionid,
                    },
                    data: keydependenciesdto,
                })
                toast.success(
                    t(
                        'config.addInput.depSaved',
                        'Dependencies saved successfully.'
                    )
                )
                // Clear new rows; API rows will be refreshed by query invalidation
                const currentRows = form.getValues('rows')
                replace(currentRows.filter((r) => !r.isNew))
                queryClient.invalidateQueries({
                    queryKey: dependencyQueryKeys.lists(),
                })
            } catch {
                toast.error(
                    t(
                        'config.addInput.depSaveFailed',
                        'Failed to save dependencies.'
                    )
                )
            } finally {
                setIsSaving(false)
            }
        },
        [
            productId,
            keyword,
            apiFilter,
            upsertMutation,
            queryClient,
            t,
            form,
            replace,
        ]
    )

    const onInvalid = useCallback(
        (errors: Record<string, unknown>) => {
            console.warn('[DependenciesTab] Validation errors:', errors)
            toast.error(
                t(
                    'config.addInput.depFieldsRequired',
                    'Field Name and Field Value are required for all rows.'
                )
            )
        },
        [t]
    )

    const [isDownloading, setIsDownloading] = useState(false)

    const handleDownload = useCallback(async () => {
        setIsDownloading(true)
        try {
            const result = await downloadTemplate({
                productid: apiFilter.productid
                    ? String(apiFilter.productid)
                    : null,
                riderid: apiFilter.riderid || null,
                lob: apiFilter.lob,
                sublob: apiFilter.sublob,
                regcode: apiFilter.companycode,
                transactioncode: apiFilter.transactioncode,
                calcstep: apiFilter.calcstep,
                prodtype: apiFilter.prodtype,
                companycode: apiFilter.companycode,
                versionid: apiFilter.versionid,
                uploadtypecode: 'keydependency',
                uploadtemplatecode: 'tm_keydependency',
                extraparams: JSON.stringify({
                    keywordgroupid: apiFilter.keywordgroupid || null,
                    isoverride: false,
                    productid: apiFilter.productid
                        ? String(apiFilter.productid)
                        : null,
                    transactioncode: apiFilter.transactioncode,
                    sublob: apiFilter.sublob,
                    lob: apiFilter.lob,
                    calcstep: apiFilter.calcstep,
                    companycode: apiFilter.companycode,
                    keywordname: keyword,
                    riderid: apiFilter.riderid || null,
                    versionid: apiFilter.versionid,
                }),
            })
            if (result?.filebase64) {
                downloadBase64File(
                    result.filebase64,
                    result.filename || 'keydependency_template.xlsx'
                )
                toast.success(
                    t('config.addInput.downloaded', 'Template downloaded.')
                )
            }
        } catch {
            toast.error(
                t(
                    'config.addInput.downloadFailed',
                    'Failed to download template.'
                )
            )
        } finally {
            setIsDownloading(false)
        }
    }, [apiFilter, keyword, t])

    return (
        <FormProvider {...form}>
            <fieldset disabled={readOnly}>
                <div className="space-y-4">
                    {/* Actions Bar */}
                    {readOnly ? null : (
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={<Download className="w-4 h-4" />}
                                    onClick={handleDownload}
                                    disabled={isDownloading}
                                >
                                    {t('config.addInput.download', 'Download')}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={<Upload className="w-4 h-4" />}
                                    onClick={flow.handleUpload}
                                >
                                    {t('config.addInput.upload', 'Upload')}
                                </Button>
                                <input
                                    ref={flow.fileInputRef}
                                    type="file"
                                    accept=".xlsx,.xls"
                                    className="hidden"
                                    onChange={flow.handleFileSelected}
                                />
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={handleAddRow}
                            >
                                {t('config.addInput.addField', 'Add Field')}
                            </Button>
                        </div>
                    )}

                    {/* Upload Flow Panel */}
                    {readOnly ? null : <BulkUploadFlowPanel flow={flow} />}

                    {/* Dependency Rows */}
                    {isLoading ? (
                        <div className="flex items-center justify-center py-10">
                            <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
                        </div>
                    ) : fields.length === 0 ? (
                        <div className="text-center py-10 text-sm text-gray-500 dark:text-slate-400">
                            {t(
                                'config.addInput.noDependencies',
                                'No dependencies yet. Click "Add Field" to start.'
                            )}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {fields.map((field, index) => (
                                <DependencyRowItem
                                    key={field.id}
                                    index={index}
                                    fieldNameOptions={fieldNameOptions}
                                    fieldValueSelectOptions={
                                        fieldValueSelectOptions
                                    }
                                    selectedFieldForValues={
                                        selectedFieldForValues
                                    }
                                    isSelectedFieldListType={
                                        isSelectedFieldListType
                                    }
                                    ieuvOptions={ieuvOptions}
                                    andOrOptions={andOrOptions}
                                    onFieldNameChange={
                                        setSelectedFieldForValues
                                    }
                                    onDelete={() =>
                                        handleDelete(
                                            index,
                                            form.getValues(`rows.${index}`)
                                        )
                                    }
                                    readOnly={readOnly}
                                />
                            ))}
                        </div>
                    )}

                    {/* Save Rule Button */}
                    {readOnly ? null : (
                        <div className="flex justify-end pt-2">
                            <Button
                                variant="primary"
                                size="sm"
                                icon={
                                    isSaving ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Save className="w-4 h-4" />
                                    )
                                }
                                onClick={form.handleSubmit(onValid, onInvalid)}
                                disabled={isSaving || fields.length === 0}
                            >
                                {isSaving
                                    ? t('common.saving', 'Saving...')
                                    : t(
                                          'config.addInput.saveRule',
                                          'Save Rule'
                                      )}
                            </Button>
                        </div>
                    )}
                </div>
            </fieldset>
        </FormProvider>
    )
}
