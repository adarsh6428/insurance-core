import { useState, useCallback, useMemo, useEffect } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { useLocation } from 'react-router-dom'

import { getSelectedConfig } from '@/utils/apiClient'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import {
    useRateTableDependencyData,
    useUpsertRateTableRow,
} from '../RateTable/useRateTables'
import { getProductKeywordValueFull } from '../../services/keywordService'
import type { RawRateTableDependency } from '../../types/RateTable/SelectTemplateStep.types'
import type {
    DynamicControlType,
    DynamicField,
    UWAddRowFormData,
} from '../../types/UW/UWAddRow.types'

// ============================================================================
// Dynamic control type resolution (from dynamiccontrolproperties)
// ============================================================================

function resolveControlType(dep: RawRateTableDependency): DynamicControlType {
    if (dep.columnname === 'STATUS') return 'Dropdown'

    switch (dep.keywordtype) {
        case 'String':
            return 'Text'
        case 'Integer':
        case 'Decimal':
            return 'Number'
        case 'List':
            return 'Dropdown'
        case 'Date':
            return 'Date'
        case 'DOB':
            return 'DOB'
        default:
            return 'Text'
    }
}

// STATUS inline options from dynamiccontrolproperties
const STATUS_ALL_OPTIONS = [
    { value: 'DRAFT', label: 'DRAFT' },
    { value: 'ACTV', label: 'ACTV' },
    { value: 'INACTIVE', label: 'INACTIVE' },
    { value: 'DUPLICATE', label: 'DUPLICATE' },
]

const STATUS_DEFAULT_OPTIONS = [
    { value: 'DRAFT', label: 'DRAFT' },
    { value: 'ACTV', label: 'ACTV' },
    { value: 'INACTIVE', label: 'INACTIVE' },
]

function getStatusOptions(
    currentStatus?: string
): { value: string; label: string }[] {
    return currentStatus === 'DUPLICATE'
        ? STATUS_ALL_OPTIONS
        : STATUS_DEFAULT_OPTIONS
}

function resolveLabel(columnname: string): string {
    return columnname.replace(/^COL_/i, '')
}

function resolveDefaultValue(columnname: string): string {
    return columnname === 'STATUS' ? 'DRAFT' : ''
}

function resolveIsDisabled(columnname: string, isEditMode: boolean): boolean {
    if (columnname === 'STATUS') return !isEditMode
    return false
}

function resolveFieldType(datatype: string): string | null {
    return datatype === 'Decimal' ? 'decimal' : null
}

// ============================================================================
// Hook
// ============================================================================

export function useUWAddRowForm(
    isOpen: boolean,
    onClose: () => void,
    editingRow?: Record<string, unknown> | null
) {
    const { t } = useTranslation()
    const location = useLocation()
    const navState = (location.state || {}) as Record<string, string>
    const ratetabletypeuid = navState.ratetabletypeuid || ''
    const ratetabledetailuid = navState.ratetabledetailuid || ''

    // ============ DEPENDENCY DATA (FDDT) ============
    const { data: dependencyData, isLoading: isDependencyLoading } =
        useRateTableDependencyData(
            ratetabletypeuid,
            isOpen && !!ratetabletypeuid
        )

    // ============ DROPDOWN OPTIONS STATE ============
    const [dropdownOptions, setDropdownOptions] = useState<
        Record<string, { value: string; label: string }[]>
    >({})
    const [loadingKeywords, setLoadingKeywords] = useState<Set<string>>(
        new Set()
    )

    // Fetch GPKV options for List-type fields
    useEffect(() => {
        if (!dependencyData || !isOpen) return

        const listFields = dependencyData.filter(
            (dep) => dep.keywordtype === 'List'
        )
        if (listFields.length === 0) return

        const config = getSelectedConfig()

        listFields.forEach(async (dep) => {
            const keyword = dep.keyword
            if (dropdownOptions[keyword]) return

            setLoadingKeywords((prev) => new Set([...prev, keyword]))

            try {
                const values = await getProductKeywordValueFull(
                    {
                        productid: config.productid ?? 0,
                        riderid: config.riderid ?? null,
                        lob: config.lob || null,
                        sublob: config.sublob || null,
                        transactioncode: config.transactioncode || '',
                        calcstep: config.calcstep || '',
                        versionid: config.versionid || '',
                        fieldsToMatch: null,
                        prodtype: config.prodtype || 'PRODUCT',
                        companycode: config.companycode || '',
                        keywordsection: null,
                        keywordgroupid: null,
                        isdependacy: true,
                        keyword: null,
                    },
                    keyword,
                    true
                )

                const options = (values || []).map((v) => ({
                    value: v.keyvalue,
                    label: v.keytext || v.keyvalue,
                }))

                setDropdownOptions((prev) => ({
                    ...prev,
                    [keyword]: options,
                }))
            } catch {
                // Silently fail, dropdown will show empty
            } finally {
                setLoadingKeywords((prev) => {
                    const next = new Set(prev)
                    next.delete(keyword)
                    return next
                })
            }
        })
    }, [dependencyData, isOpen])

    // ============ FORM ============
    const isEditMode = !!editingRow
    const currentStatus = isEditMode ? String(editingRow?.STATUS ?? '') : ''

    // ============ DYNAMIC FIELDS CONFIG ============
    const dynamicFields: DynamicField[] = useMemo(() => {
        if (!dependencyData) return []

        return dependencyData
            .slice()
            .sort((a, b) => a.colindex - b.colindex)
            .map((dep) => {
                const isStatus = dep.columnname === 'STATUS'
                return {
                    controlId: dep.columnname,
                    keyword: dep.keyword,
                    label: resolveLabel(dep.columnname),
                    sequence: dep.colindex,
                    controlType: resolveControlType(dep),
                    fieldSize: 4,
                    defaultValue: resolveDefaultValue(dep.columnname),
                    isDisabled: resolveIsDisabled(dep.columnname, isEditMode),
                    isVisible: true,
                    fieldType: resolveFieldType(dep.datatype),
                    options: isStatus
                        ? getStatusOptions(currentStatus)
                        : dropdownOptions[dep.keyword] || [],
                    isLoadingOptions: isStatus
                        ? false
                        : loadingKeywords.has(dep.keyword),
                }
            })
    }, [
        dependencyData,
        dropdownOptions,
        loadingKeywords,
        isEditMode,
        currentStatus,
    ])

    const form = useForm<UWAddRowFormData>({
        defaultValues: { rows: [] },
    })

    const { fields } = useFieldArray({
        control: form.control,
        name: 'rows',
    })

    // Create empty row from dynamic fields with default values
    const createEmptyRow = useCallback((): Record<string, string> => {
        const row: Record<string, string> = {}
        dynamicFields.forEach((field) => {
            row[field.controlId] = field.defaultValue
        })
        return row
    }, [dynamicFields])

    // Create row from editing data
    const createEditRow = useCallback((): Record<string, string> => {
        if (!editingRow) return createEmptyRow()
        const row: Record<string, string> = {}
        dynamicFields.forEach((field) => {
            const val = editingRow[field.controlId]
            row[field.controlId] =
                val != null ? String(val) : field.defaultValue
        })
        return row
    }, [dynamicFields, editingRow, createEmptyRow])

    // Reset form when panel opens
    useEffect(() => {
        if (isOpen && dynamicFields.length > 0) {
            const row = isEditMode ? createEditRow() : createEmptyRow()
            form.reset({ rows: [row] })
        }
    }, [isOpen, dynamicFields.length])

    // ============ SAVE ============
    const upsertMutation = useUpsertRateTableRow()

    const handleTesting = useCallback(() => {
        const data = form.getValues()
        const orderedKeys = dynamicFields.map((f) => f.controlId)

        const rows = data.rows.map((row) => {
            const { id: _id, ...rest } = row as Record<string, string>
            const rowdata = orderedKeys.map((key) => rest[key] ?? null)
            const rowindex =
                isEditMode && editingRow?.rowindex != null
                    ? Number(editingRow.rowindex)
                    : null
            return { rowindex, rowdata }
        })

        const payload = {
            ratetabledetailuid: String(ratetabledetailuid),
            editableby: 'UW',
            rows,
        }

        console.log('Testing payload:', payload)
    }, [form, dynamicFields, ratetabledetailuid, isEditMode, editingRow])

    const handleSave = useCallback(async () => {
        await form.handleSubmit(async (data) => {
            const orderedKeys = dynamicFields.map((f) => f.controlId)

            const rows = data.rows.map((row) => {
                const { id: _id, ...rest } = row as Record<string, string>
                const rowdata = orderedKeys.map((key) => rest[key] ?? null)
                const rowindex =
                    isEditMode && editingRow?.rowid != null
                        ? Number(editingRow.rowid)
                        : null
                return { rowindex, rowdata }
            })

            try {
                await upsertMutation.mutateAsync({
                    ratetabledetailuid: String(ratetabledetailuid),
                    editableby: 'UW',
                    rows,
                })
                toast.success(
                    isEditMode
                        ? t('config.uw.rowUpdated', 'Row updated successfully')
                        : t('config.uw.rowsAdded', 'Row(s) added successfully')
                )
                onClose()
            } catch {
                toast.error(t('config.uw.rowsAddError', 'Failed to add row(s)'))
            }
        })()
    }, [form, dynamicFields, ratetabledetailuid, upsertMutation, t, onClose])

    return {
        // Dynamic fields config
        dynamicFields,
        isDependencyLoading,
        isEditMode,

        // Form
        form,
        fields,

        // Actions
        handleSave,
        handleTesting,
        isSaving: upsertMutation.isPending,
    }
}
