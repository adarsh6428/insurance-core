import { useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, Save, Loader2 } from 'lucide-react'
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import {
    useForm,
    FormProvider,
    useFieldArray,
    useFormContext as useParentFormContext,
    useFormContext,
    useController,
    useWatch,
} from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button, IconButton } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { RHFSearchableSelect } from '@/components/ui/form-inputs/rhf/RHFSearchableSelect'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf/RHFTextInput'
import { RHFDateInput } from '@/components/ui/form-inputs/rhf/RHFDateInput'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/store/authStore'
import toast from '@/utils/toast'

import {
    useProductKeywords,
    useFieldValueCodeOptions,
    useUpsertProductKeywordCustomProperties,
    useUpsertMasterKeyword,
    keywordQueryKeys,
} from '../../../hooks/useKeywords'
import {
    fetchFieldValueCodeOptions,
    buildFieldValueCodeSelectOptions,
} from '../../../services/keywordService'
import type {
    NewInputFormData,
    CustomPropertiesTabProps,
    DropdownMasterDataConfig,
    ICustomPropertiesSavePayload,
    MetadataPropertyOption,
} from '../../../types'

// ============================================================================
// Schema
// ============================================================================

const customPropertyRowSchema = z.object({
    id: z.string(),
    selectedOption: z.string(),
    enteredValue: z.string(),
    isFreeText: z.boolean(),
})

const customPropertiesFormSchema = z.object({
    rows: z.array(customPropertyRowSchema),
})

type CustomPropertiesFormData = z.infer<typeof customPropertiesFormSchema>

// ============================================================================
// Constants
// ============================================================================

const METADATA_PARAM: Record<string, unknown> = {
    keywordvalue: 'masterkeyword',
    code: 'propertycode',
    lookup: '',
    display: 'propertydisplay',
    dataattribute: {
        fieldtype: 'propertyfieldtype',
        controltype: 'propertycontroltype',
        fieldvaluemasterdata: 'propertyfieldvaluemasterdata',
    },
}

const BOOLEAN_OPTIONS = [
    { value: 'true', label: 'True' },
    { value: 'false', label: 'False' },
]

// ============================================================================
// Per-Row Value Input — Checkbox type (needs string "true"/"false" via useController)
// ============================================================================

const CheckboxValueField: React.FC<{ index: number }> = ({ index }) => {
    const { control } = useFormContext<CustomPropertiesFormData>()
    const { field } = useController({
        control,
        name: `rows.${index}.enteredValue`,
    })

    return (
        <div className="w-fit">
            <Checkbox
                label=""
                checked={field.value === 'true'}
                onChange={(e) =>
                    field.onChange(
                        String(
                            (e as React.ChangeEvent<HTMLInputElement>).target
                                .checked
                        )
                    )
                }
                size="sm"
            />
        </div>
    )
}

// ============================================================================
// Per-Row Value Input — renders the correct RHF component based on fieldType
// ============================================================================

const PropertyValueInput: React.FC<{
    index: number
    fieldType: string
    dropdownOptions?: { value: string; label: string }[]
}> = React.memo(({ index, fieldType, dropdownOptions }) => {
    const { t } = useTranslation()

    switch (fieldType) {
        case 'number':
            return (
                <RHFTextInput
                    name={`rows.${index}.enteredValue`}
                    transform={(v) => v.replace(/[^\d.-]/g, '')}
                    placeholder={t(
                        'config.addInput.enterNumber',
                        'Enter number'
                    )}
                    size="sm"
                />
            )
        case 'boolean':
            return (
                <RHFSearchableSelect
                    name={`rows.${index}.enteredValue`}
                    options={BOOLEAN_OPTIONS}
                    size="sm"
                />
            )
        case 'checkbox':
            return <CheckboxValueField index={index} />
        case 'dropdown':
            return (
                <RHFSearchableSelect
                    name={`rows.${index}.enteredValue`}
                    options={dropdownOptions ?? []}
                    placeholder={
                        dropdownOptions
                            ? t(
                                  'config.addInput.selectValue',
                                  'Select value...'
                              )
                            : t('common.loading', 'Loading...')
                    }
                    size="sm"
                />
            )
        case 'date':
            return (
                <RHFDateInput
                    name={`rows.${index}.enteredValue`}
                    storeAsString
                    size="sm"
                />
            )
        case 'json':
            return (
                <RHFTextInput
                    name={`rows.${index}.enteredValue`}
                    placeholder='{"key": "value"}'
                    size="sm"
                />
            )
        default:
            return (
                <RHFTextInput
                    name={`rows.${index}.enteredValue`}
                    placeholder={t('config.addInput.enterValue', 'Enter value')}
                    size="sm"
                />
            )
    }
})

PropertyValueInput.displayName = 'PropertyValueInput'

// ============================================================================
// Per-Row Sub-Component (RHF-isolated)
// ============================================================================

interface PropertyRowItemProps {
    index: number
    availableOptions: { value: string; label: string }[]
    fieldType: string
    dropdownOptions?: { value: string; label: string }[]
    onPropertyChange: (index: number, value: string) => void
    onRemove: () => void
    readOnly?: boolean
}

const PropertyRowItem: React.FC<PropertyRowItemProps> = ({
    index,
    availableOptions,
    fieldType,
    dropdownOptions,
    onPropertyChange,
    onRemove,
    readOnly,
}) => {
    const { t } = useTranslation()
    const { control, setValue } = useFormContext<CustomPropertiesFormData>()

    const selectedOption = useWatch({
        control,
        name: `rows.${index}.selectedOption`,
    })
    const isFreeText = useWatch({ control, name: `rows.${index}.isFreeText` })

    // Detect property change and reset value + isFreeText flag
    const prevSelectedRef = useRef(selectedOption)
    useEffect(() => {
        if (selectedOption !== prevSelectedRef.current) {
            prevSelectedRef.current = selectedOption
            if (selectedOption) {
                setValue(`rows.${index}.enteredValue`, '')
                onPropertyChange(index, selectedOption)
            }
        }
    }, [selectedOption, index, setValue, onPropertyChange])

    return (
        <div
            className={`grid ${readOnly ? 'grid-cols-[1fr_1fr]' : 'grid-cols-[1fr_1fr_48px]'} gap-3 items-center p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg`}
        >
            <RHFSearchableSelect
                name={`rows.${index}.selectedOption`}
                options={availableOptions}
                placeholder={t(
                    'config.addInput.selectProperty',
                    'Select or type property...'
                )}
                size="sm"
                creatable
            />
            {selectedOption ? (
                isFreeText ? (
                    <RHFTextInput
                        name={`rows.${index}.enteredValue`}
                        placeholder={t(
                            'config.addInput.enterValue',
                            'Enter value'
                        )}
                        size="sm"
                    />
                ) : (
                    <PropertyValueInput
                        index={index}
                        fieldType={fieldType}
                        dropdownOptions={dropdownOptions}
                    />
                )
            ) : (
                <div className="text-xs text-slate-400 dark:text-slate-500 italic px-2">
                    {t(
                        'config.addInput.selectPropertyFirst',
                        'Select a property first'
                    )}
                </div>
            )}
            {readOnly ? null : (
                <IconButton
                    icon={
                        <Trash2 className="w-4 h-4 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors" />
                    }
                    aria-label={t('common.delete', 'Delete')}
                    variant="ghost"
                    size="md"
                    onClick={onRemove}
                    className="p-1.5 rounded-md ml-auto"
                />
            )}
        </div>
    )
}

// ============================================================================
// Main Component
// ============================================================================

export const CustomPropertiesTab: React.FC<CustomPropertiesTabProps> = ({
    apiFilter,
    onSaveSuccess,
    propertyOptions = [],
    editingKeyword,
    isLobFlow = false,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { getValues: getParentValues } =
        useParentFormContext<NewInputFormData>()
    const upsertMutation = useUpsertProductKeywordCustomProperties()
    const upsertMasterMutation = useUpsertMasterKeyword()
    // LOB flow: skip product-level fetch
    const { data: allKeywords = [] } = useProductKeywords(apiFilter, !isLobFlow)

    // ── Local RHF form for custom property rows ──
    const form = useForm<CustomPropertiesFormData>({
        resolver: zodResolver(customPropertiesFormSchema),
        defaultValues: { rows: [] },
    })
    const {
        fields,
        append: appendRow,
        remove: removeRow,
        replace: replaceRows,
    } = useFieldArray({
        control: form.control,
        name: 'rows',
    })

    // Derive editingKeyword from allKeywords when prop is not provided
    const resolvedEditingKeyword = useMemo(() => {
        if (editingKeyword) return editingKeyword
        const keywordName = getParentValues('keyword')
        if (!keywordName || allKeywords.length === 0) return null
        return allKeywords.find((kw) => kw.keyword === keywordName) ?? null
    }, [editingKeyword, allKeywords, getParentValues])

    // Fetch property options from GetFieldValueCodeMasters
    // LOB flow uses 'masterkeyword', product flow uses 'productkeyword'
    const metadataParam = isLobFlow
        ? METADATA_PARAM
        : { ...METADATA_PARAM, keywordvalue: 'productkeyword' }
    const { data: rawPropertyOpts = [] } = useFieldValueCodeOptions(
        'METADATAPROPERTIES',
        apiFilter,
        metadataParam
    )

    const fetchedPropertyOptions: MetadataPropertyOption[] = useMemo(
        () =>
            rawPropertyOpts.map((opt) => ({
                value: String(opt.propertycode ?? opt.code ?? ''),
                label: String(opt.propertydisplay ?? opt.display ?? ''),
                type: String(
                    opt.propertycontroltype ?? opt.type ?? 'text'
                ).toLowerCase(),
                rawFieldValueMasterData:
                    opt.propertyfieldvaluemasterdata ?? null,
            })),
        [rawPropertyOpts]
    )

    // Use prop if provided, otherwise use fetched options
    const effectivePropertyOptions: MetadataPropertyOption[] =
        propertyOptions.length > 0 ? propertyOptions : fetchedPropertyOptions

    // ── Dropdown options cache (UI metadata, not form data) ──
    const [dropdownOptionsMap, setDropdownOptionsMap] = useState<
        Record<string, { value: string; label: string }[]>
    >({})

    // Track which property keys are persisted on the server
    const [savedPropertyKeys, setSavedPropertyKeys] = useState<Set<string>>(
        () => {
            if (!resolvedEditingKeyword?.metadata) return new Set()
            try {
                const obj =
                    typeof resolvedEditingKeyword.metadata === 'string'
                        ? JSON.parse(resolvedEditingKeyword.metadata)
                        : resolvedEditingKeyword.metadata
                return new Set(Object.keys(obj as Record<string, unknown>))
            } catch {
                return new Set()
            }
        }
    )

    // Track selected options for filtering available options per row
    const [selectedOptionsSet, setSelectedOptionsSet] = useState<Set<string>>(
        new Set()
    )

    const refreshSelectedOptions = useCallback(() => {
        const rows = form.getValues('rows')
        setSelectedOptionsSet(
            new Set(
                rows
                    .filter((r) => r.selectedOption)
                    .map((r) => r.selectedOption)
            )
        )
    }, [form])

    // Sync savedPropertyKeys when resolvedEditingKeyword changes
    useEffect(() => {
        if (!resolvedEditingKeyword?.metadata) return
        try {
            const obj =
                typeof resolvedEditingKeyword.metadata === 'string'
                    ? JSON.parse(resolvedEditingKeyword.metadata)
                    : resolvedEditingKeyword.metadata
            setSavedPropertyKeys(
                new Set(Object.keys(obj as Record<string, unknown>))
            )
        } catch {
            // ignore parse errors
        }
    }, [resolvedEditingKeyword])

    // ── Edit mode: pre-populate rows from existing metadata ──
    const initializedRef = useRef(false)
    useEffect(() => {
        if (
            !resolvedEditingKeyword?.metadata ||
            effectivePropertyOptions.length === 0
        )
            return
        if (initializedRef.current) return

        let metadataObj: Record<string, unknown> = {}
        try {
            metadataObj =
                typeof resolvedEditingKeyword.metadata === 'string'
                    ? JSON.parse(resolvedEditingKeyword.metadata)
                    : (resolvedEditingKeyword.metadata as Record<
                          string,
                          unknown
                      >)
        } catch {
            return
        }

        const initialRows: CustomPropertiesFormData['rows'] = Object.entries(
            metadataObj
        ).map(([key, val]) => {
            // Extract the entered value from either format:
            // - Nested: { value: "...", langtranslation: [] }
            // - Flat string: "value"
            const isNestedFormat =
                typeof val === 'object' && val !== null && 'value' in val

            let enteredValue = ''
            if (isNestedFormat) {
                enteredValue = String((val as { value: unknown }).value ?? '')
            } else {
                enteredValue = String(val ?? '')
            }

            // A property is free-text if the key is NOT in the dropdown options.
            // If it IS in dropdown options, treat as dropdown-selected regardless
            // of stored format (backward compat with old nested-only format).
            const isFromDropdown = effectivePropertyOptions.some(
                (opt) => String(opt.value) === key
            )
            const isFreeText = !isFromDropdown

            return {
                id: `row-${Date.now()}-${key}`,
                selectedOption: key,
                enteredValue,
                isFreeText,
            }
        })

        if (initialRows.length > 0) {
            initializedRef.current = true
            replaceRows(initialRows)
            setSelectedOptionsSet(
                new Set(initialRows.map((r) => r.selectedOption))
            )

            // Fetch dropdown options for dropdown-type properties
            initialRows.forEach((row) => {
                const opt = effectivePropertyOptions.find(
                    (o) => String(o.value) === row.selectedOption
                )
                if (opt?.type === 'dropdown' && opt?.rawFieldValueMasterData) {
                    fetchDropdownOptionsForProperty(
                        row.selectedOption,
                        opt.rawFieldValueMasterData
                    )
                }
            })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resolvedEditingKeyword, effectivePropertyOptions])

    // ── Fetch dropdown options for a specific property ──
    const fetchDropdownOptionsForProperty = useCallback(
        async (propertyCode: string, rawFieldValueMasterData: unknown) => {
            if (dropdownOptionsMap[propertyCode]) return

            let config: DropdownMasterDataConfig | null = null
            try {
                config =
                    typeof rawFieldValueMasterData === 'string'
                        ? JSON.parse(rawFieldValueMasterData)
                        : (rawFieldValueMasterData as DropdownMasterDataConfig)
            } catch {
                return
            }
            if (!config) return

            try {
                const rawOpts = await fetchFieldValueCodeOptions(
                    config.fieldvaluecode,
                    apiFilter
                )
                const selectOpts = buildFieldValueCodeSelectOptions(
                    rawOpts,
                    config.code,
                    config.display
                )
                setDropdownOptionsMap((prev) => ({
                    ...prev,
                    [propertyCode]: selectOpts,
                }))
            } catch {
                setDropdownOptionsMap((prev) => ({
                    ...prev,
                    [propertyCode]: [],
                }))
            }
        },
        [dropdownOptionsMap, apiFilter]
    )

    // ── Get field type for a property ──
    const getFieldType = useCallback(
        (selectedOption: string): string => {
            const opt = effectivePropertyOptions.find(
                (o) => String(o.value) === selectedOption
            )
            return opt?.type || 'text'
        },
        [effectivePropertyOptions]
    )

    // ── Get available options for a row (exclude already-selected in other rows) ──
    const getAvailableOptions = useCallback(
        (currentSelected: string): { value: string; label: string }[] => {
            return effectivePropertyOptions
                .filter(
                    (opt) =>
                        !selectedOptionsSet.has(String(opt.value)) ||
                        String(opt.value) === currentSelected
                )
                .map((opt) => ({
                    value: String(opt.value),
                    label: opt.label,
                }))
        },
        [effectivePropertyOptions, selectedOptionsSet]
    )

    // ── Handle property selection change (from row component callback) ──
    const handlePropertyChange = useCallback(
        (index: number, newValue: string) => {
            refreshSelectedOptions()

            // Determine if this is a free-text property or from dropdown
            const opt = effectivePropertyOptions.find(
                (o) => String(o.value) === newValue
            )
            const isFreeText = !opt
            form.setValue(`rows.${index}.isFreeText`, isFreeText)

            // Fetch dropdown options if the new property type is 'dropdown'
            if (
                opt?.type === 'dropdown' &&
                opt?.rawFieldValueMasterData &&
                !dropdownOptionsMap[newValue]
            ) {
                fetchDropdownOptionsForProperty(
                    newValue,
                    opt.rawFieldValueMasterData
                )
            }
        },
        [
            refreshSelectedOptions,
            effectivePropertyOptions,
            dropdownOptionsMap,
            fetchDropdownOptionsForProperty,
            form,
        ]
    )

    const handleAddRow = useCallback(() => {
        appendRow({
            id: `row-${Date.now()}`,
            selectedOption: '',
            enteredValue: '',
            isFreeText: false,
        })
    }, [appendRow])

    // Add a default empty row only when there are no rows at all and no metadata to sync
    const defaultRowAddedRef = useRef(false)
    useEffect(() => {
        if (
            !defaultRowAddedRef.current &&
            fields.length === 0 &&
            effectivePropertyOptions.length > 0 &&
            !resolvedEditingKeyword?.metadata
        ) {
            defaultRowAddedRef.current = true
            handleAddRow()
        }
    }, [
        fields.length,
        effectivePropertyOptions.length,
        resolvedEditingKeyword?.metadata,
        handleAddRow,
    ])

    const saveRowsToApi = useCallback(
        async (
            rowsToSave: {
                selectedOption: string
                enteredValue: string
                isFreeText: boolean
            }[]
        ) => {
            const formData = getParentValues()

            if (!formData.keyword.trim()) {
                toast.error(
                    t(
                        'config.addInput.saveBasicFirst',
                        'Please save Basic Info first (Unique Identifier is required).'
                    )
                )
                return
            }

            const existingKeyword = allKeywords.find(
                (kw) => kw.keyword === formData.keyword
            )
            if (!existingKeyword?.keywordid) {
                toast.error(
                    t(
                        'config.addInput.saveBasicFirst',
                        'Please save Basic Info first (Unique Identifier is required).'
                    )
                )
                return
            }

            // Build metadata with dual format:
            // - Dropdown-selected properties → flat value: "KEY": "value"
            // - Free-text properties → nested: "KEY": { value: "...", langtranslation: [] }
            const metadata: Record<
                string,
                string | { value: string; langtranslation: unknown[] }
            > = {}
            rowsToSave.forEach((row) => {
                if (row.selectedOption) {
                    if (row.isFreeText) {
                        metadata[row.selectedOption] = {
                            value: row.enteredValue,
                            langtranslation: [],
                        }
                    } else {
                        metadata[row.selectedOption] = row.enteredValue
                    }
                }
            })

            const { companycode } = getSelectedConfig()

            if (isLobFlow) {
                // LOB flow: use UpsertMasterKeyword with masterkeywords[]
                await upsertMasterMutation.mutateAsync({
                    productid: null,
                    riderid: null,
                    lob: apiFilter.lob || null,
                    sublob: apiFilter.sublob || null,
                    transactioncode: null,
                    calcstep: apiFilter.calcstep,
                    versionid: null,
                    fieldsToMatch: [null],
                    prodtype: null,
                    companycode,
                    masterkeywords: [
                        {
                            keywordid: existingKeyword.keywordid,
                            metadata: JSON.stringify(metadata),
                            keyword: formData.keyword,
                            lob: apiFilter.lob || null,
                            sublob: apiFilter.sublob || null,
                            keywordcaption:
                                existingKeyword.keywordcaption || '',
                            keywordtype: existingKeyword.keywordtype || '',
                            keyworddatatype:
                                existingKeyword.keyworddatatype || '',
                            defaultvalue: null,
                            ismandatory: existingKeyword.ismandatory ?? false,
                            defaultuibehavior:
                                existingKeyword.defaultuibehavior || 'SHOW',
                            maxrepeatercount: null,
                            keyminvalue: null,
                            keymaxvalue: null,
                            minlength: null,
                            maxlength: null,
                            regex: null,
                            lookupccondition: null,
                            addlcondition: null,
                            addedby: existingKeyword.addedby || '',
                            regcode: existingKeyword.regcode || companycode,
                            companycode,
                            coverageriskcategory: null,
                            coveragecode: null,
                            riskitemcode: null,
                        },
                    ],
                })
            } else {
                // Product flow: use UpsertProductKeywordCustomProperties
                const keywordItem = {
                    keywordid: existingKeyword.keywordid,
                    metadata: JSON.stringify(metadata),
                    keyword: formData.keyword,
                    keywordgroupid: existingKeyword.fkkeywordgroupid || null,
                }

                const payload: ICustomPropertiesSavePayload = {
                    productid: apiFilter.productid
                        ? String(apiFilter.productid)
                        : null,
                    riderid: apiFilter.riderid || null,
                    lob: apiFilter.lob || null,
                    sublob: apiFilter.sublob || null,
                    transactioncode: apiFilter.transactioncode,
                    calcstep: apiFilter.calcstep,
                    prodtype: apiFilter.prodtype || 'PRODUCT',
                    companycode,
                    versionid: String(apiFilter.versionid ?? '1'),
                    fieldsToMatch: ['riderid'],
                    productkeywords: [keywordItem],
                    param: {
                        fieldsToMatch: 'riderid',
                        productkeywords: [keywordItem],
                    },
                }

                await upsertMutation.mutateAsync(payload)
            }
            queryClient.invalidateQueries({ queryKey: keywordQueryKeys.all })

            // Update local tracking of saved keys to match what's now on the server
            setSavedPropertyKeys(new Set(Object.keys(metadata)))
        },
        [
            getParentValues,
            allKeywords,
            apiFilter,
            upsertMutation,
            upsertMasterMutation,
            queryClient,
            isLobFlow,
            t,
        ]
    )

    const handleRemoveRow = useCallback(
        async (index: number) => {
            const currentRows = form.getValues('rows')
            const removedRow = currentRows[index]
            const remainingRows = currentRows.filter((_, i) => i !== index)

            removeRow(index)
            refreshSelectedOptions()

            // Only call save API if the removed row was previously persisted
            const isSavedRow =
                removedRow?.selectedOption &&
                savedPropertyKeys.has(removedRow.selectedOption)
            if (!isSavedRow) return

            try {
                await saveRowsToApi(remainingRows)
                toast.success(
                    t(
                        'config.addInput.customPropDeleted',
                        'Custom property removed successfully.'
                    )
                )
                onSaveSuccess()
            } catch {
                toast.error(
                    t(
                        'config.addInput.customPropDeleteFailed',
                        'Failed to remove custom property.'
                    )
                )
            }
        },
        [
            form,
            removeRow,
            refreshSelectedOptions,
            savedPropertyKeys,
            saveRowsToApi,
            onSaveSuccess,
            t,
        ]
    )

    const handleSave = useCallback(async () => {
        const rows = form.getValues('rows')
        try {
            await saveRowsToApi(rows)
            toast.success(
                t(
                    'config.addInput.customPropsSaved',
                    'Custom properties saved successfully.'
                )
            )
            onSaveSuccess()
        } catch {
            toast.error(
                t(
                    'config.addInput.customPropsSaveFailed',
                    'Failed to save custom properties.'
                )
            )
        }
    }, [form, saveRowsToApi, onSaveSuccess, t])

    return (
        <FormProvider {...form}>
            <fieldset disabled={readOnly}>
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            {t(
                                'config.addInput.customPropsDesc',
                                'Select properties from the dropdown and enter values. These will be saved as metadata.'
                            )}
                        </p>
                        {readOnly ? null : (
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={handleAddRow}
                            >
                                {t(
                                    'config.addInput.addProperty',
                                    'Add Property'
                                )}
                            </Button>
                        )}
                    </div>

                    {fields.length === 0 ? (
                        <div className="text-center py-10 text-sm text-gray-500 dark:text-slate-400">
                            {t(
                                'config.addInput.noCustomProps',
                                'No custom properties yet. Click "Add Property" to start.'
                            )}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {/* Header */}
                            <div
                                className={`grid ${readOnly ? 'grid-cols-[1fr_1fr]' : 'grid-cols-[1fr_1fr_48px]'} gap-3 px-3 text-xs font-medium text-slate-500 dark:text-slate-400`}
                            >
                                <span>
                                    {t(
                                        'config.addInput.metadataProperty',
                                        'Metadata Property'
                                    )}
                                </span>
                                <span>
                                    {t(
                                        'config.addInput.propertyValue',
                                        'Value'
                                    )}
                                </span>
                                {readOnly ? null : <span />}
                            </div>

                            {fields.map((field, index) => {
                                const selectedOption = form.getValues(
                                    `rows.${index}.selectedOption`
                                )
                                const fieldType = getFieldType(selectedOption)
                                return (
                                    <PropertyRowItem
                                        key={field.id}
                                        index={index}
                                        availableOptions={getAvailableOptions(
                                            selectedOption
                                        )}
                                        fieldType={fieldType}
                                        dropdownOptions={
                                            dropdownOptionsMap[selectedOption]
                                        }
                                        onPropertyChange={handlePropertyChange}
                                        onRemove={() => handleRemoveRow(index)}
                                        readOnly={readOnly}
                                    />
                                )
                            })}
                        </div>
                    )}

                    {/* Save Button */}
                    {readOnly
                        ? null
                        : fields.length > 0 && (
                              <div className="flex justify-end pt-2">
                                  <Button
                                      variant="primary"
                                      size="sm"
                                      icon={
                                          upsertMutation.isPending ? (
                                              <Loader2 className="w-4 h-4 animate-spin" />
                                          ) : (
                                              <Save className="w-4 h-4" />
                                          )
                                      }
                                      onClick={handleSave}
                                      disabled={upsertMutation.isPending}
                                  >
                                      {upsertMutation.isPending
                                          ? t('common.saving', 'Saving...')
                                          : t('common.save', 'Save')}
                                  </Button>
                              </div>
                          )}
                </div>
            </fieldset>
        </FormProvider>
    )
}
