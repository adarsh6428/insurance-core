import React, { useCallback, useEffect, useState } from 'react'

import { Modal } from '@/components/ui/Modal'
import { useLanguage } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import {
    useGetMasterKeywords,
    saveWorkflowCondition,
} from '../../../services/Template/templateService'

import { ConditionBuilder } from './ConditionBuilder'
import type {
    IConditionModalProps,
    IConditionRow,
    IConditionRowErrors,
} from './types'
import type {
    ISaveWorkflowConditionItem,
    ISaveWorkflowConditionPayload,
    IWorkflowCondition,
    IWorkflowConditionMetadata,
} from '../../../types/Template/template.types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const createRow = (): IConditionRow => ({
    id: crypto.randomUUID(),
    logic: 'AND',
    key: '',
    operator: '',
    value: '',
})

const validateRows = (
    rows: IConditionRow[]
): Record<string, IConditionRowErrors> => {
    const errors: Record<string, IConditionRowErrors> = {}
    for (const row of rows) {
        const rowError: IConditionRowErrors = {}
        if (!row.key) rowError.key = 'Key is required'
        if (!row.operator) rowError.operator = 'Operator is required'
        if (!row.value.trim()) rowError.value = 'Value is required'
        if (Object.keys(rowError).length > 0) errors[row.id] = rowError
    }
    return errors
}

const buildConditionItems = (
    rows: IConditionRow[]
): ISaveWorkflowConditionItem[] =>
    rows.map((row, index) => ({
        key: row.key,
        value: row.value,
        operatorsymbol: row.operator,
        conjunction: index === 0 ? null : row.logic,
        sequence: index + 1,
        conditionquery: null,
    }))

// Convert existing API conditions to row format using metadata
const parseMetadataToRows = (
    condition: IWorkflowCondition
): IConditionRow[] => {
    if (!condition.metadata) {
        return [createRow()]
    }

    try {
        const metadataItems: IWorkflowConditionMetadata[] = JSON.parse(
            condition.metadata
        )

        if (!Array.isArray(metadataItems) || metadataItems.length === 0) {
            return [createRow()]
        }

        // Sort by sequence to maintain order
        const sortedItems = [...metadataItems].sort(
            (a, b) => a.sequence - b.sequence
        )

        return sortedItems.map((item) => ({
            id: crypto.randomUUID(),
            logic: (item.conjunction as 'AND' | 'OR') ?? 'AND',
            key: item.key ?? '',
            operator: item.operatorsymbol ?? '',
            value: item.value ?? '',
        }))
    } catch {
        return [createRow()]
    }
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ConditionModal: React.FC<IConditionModalProps> = ({
    isOpen,
    onClose,
    context,
    companycode,
    templateId,
    refetch,
}) => {
    const { t } = useLanguage()

    const [rows, setRows] = useState<IConditionRow[]>(() => [createRow()])
    const [isExpression, setIsExpression] = useState(false)
    const [expressionText, setExpressionText] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const [rowErrors, setRowErrors] = useState<
        Record<string, IConditionRowErrors>
    >({})
    const [expressionError, setExpressionError] = useState('')
    const [hasExistingConditions, setHasExistingConditions] = useState(false)

    const { keyOptions, isLoadingKeys } = useGetMasterKeywords(
        companycode,
        isOpen
    )

    // Reset state when modal opens - populate with existing conditions if available
    useEffect(() => {
        if (isOpen && context) {
            const existingConditions = context.existingConditions ?? []

            // Check if expression mode: metadata has conditionquery with empty key/value
            const expressionCondition = existingConditions.find((c) => {
                if (!c.metadata || c.metadata.trim() === '') return false
                try {
                    const items = JSON.parse(c.metadata)
                    if (Array.isArray(items) && items.length > 0) {
                        // Expression mode: first item has conditionquery but empty key/value/operator
                        const firstItem = items[0]
                        return (
                            firstItem.conditionquery &&
                            firstItem.conditionquery.trim() !== '' &&
                            (!firstItem.key || firstItem.key === '') &&
                            (!firstItem.value || firstItem.value === '') &&
                            (!firstItem.operatorsymbol ||
                                firstItem.operatorsymbol === '')
                        )
                    }
                } catch {
                    return false
                }
                return false
            })
            const hasExpression = !!expressionCondition

            // Find condition with metadata for row builder mode (has key/value data)
            const metadataCondition = existingConditions.find((c) => {
                if (!c.metadata || c.metadata.trim() === '') return false
                try {
                    const items = JSON.parse(c.metadata)
                    if (Array.isArray(items) && items.length > 0) {
                        // Row builder mode: first item has key/value populated
                        const firstItem = items[0]
                        return firstItem.key && firstItem.key !== ''
                    }
                } catch {
                    return false
                }
                return false
            })
            const hasMetadata = !!metadataCondition

            if (hasExpression && expressionCondition) {
                // Use expression mode - extract conditionquery from metadata
                try {
                    const items = JSON.parse(expressionCondition.metadata!)
                    setIsExpression(true)
                    setExpressionText(items[0]?.conditionquery ?? '')
                    setRows([createRow()])
                    setHasExistingConditions(true)
                } catch {
                    setRows([createRow()])
                    setIsExpression(false)
                    setExpressionText('')
                    setHasExistingConditions(false)
                }
            } else if (hasMetadata && metadataCondition) {
                // Use row builder mode with parsed metadata
                setIsExpression(false)
                setExpressionText('')
                setRows(parseMetadataToRows(metadataCondition))
                setHasExistingConditions(true)
            } else {
                // No existing conditions - start fresh
                setRows([createRow()])
                setIsExpression(false)
                setExpressionText('')
                setHasExistingConditions(false)
            }

            setRowErrors({})
            setExpressionError('')
        }
    }, [isOpen, context])

    const handleRowChange = useCallback(
        (id: string, field: keyof IConditionRow, value: string) => {
            setRows((prev) =>
                prev.map((row) =>
                    row.id === id ? { ...row, [field]: value } : row
                )
            )
            // Clear error for this field on change
            setRowErrors((prev) => {
                if (!prev[id]) return prev
                const updated = { ...prev[id] }
                delete updated[field as keyof IConditionRowErrors]
                const next = { ...prev }
                if (Object.keys(updated).length === 0) {
                    delete next[id]
                } else {
                    next[id] = updated
                }
                return next
            })
        },
        []
    )

    const handleAddRow = useCallback(() => {
        setRows((prev) => [...prev, createRow()])
    }, [])

    const handleRemoveRow = useCallback((id: string) => {
        setRows((prev) => {
            if (prev.length <= 1) {
                // Last row — clear values instead of removing
                return prev.map((row) =>
                    row.id === id
                        ? { ...row, key: '', operator: '', value: '' }
                        : row
                )
            }
            return prev.filter((row) => row.id !== id)
        })
        setRowErrors((prev) => {
            const next = { ...prev }
            delete next[id]
            return next
        })
    }, [])

    const handleSave = useCallback(async () => {
        if (!context) return

        // Validate only for new conditions, skip for edit mode
        if (!hasExistingConditions) {
            if (isExpression) {
                if (!expressionText.trim()) {
                    setExpressionError(
                        t(
                            'config.template.sequencing.expressionRequired',
                            'Expression is required'
                        )
                    )
                    return
                }
                setExpressionError('')
            } else {
                const errors = validateRows(rows)
                if (Object.keys(errors).length > 0) {
                    setRowErrors(errors)
                    return
                }
                setRowErrors({})
            }
        }

        const user = useAuthStore.getState().user
        const conditiontype: ISaveWorkflowConditionPayload['conditiontype'] =
            context.type === 'node' ? 'STEP' : 'TRANSITION'

        const multipleconditions: ISaveWorkflowConditionItem[] = isExpression
            ? [
                  {
                      key: '',
                      value: '',
                      operatorsymbol: '',
                      conjunction: null,
                      sequence: 1,
                      conditionquery: expressionText,
                  },
              ]
            : buildConditionItems(rows)

        // Check if all conditions are empty (user deleted everything)
        const allConditionsEmpty = isExpression
            ? !expressionText.trim()
            : rows.every(
                  (row) =>
                      !row.key.trim() &&
                      !row.value.trim() &&
                      !row.operator.trim()
              )

        const payload: ISaveWorkflowConditionPayload = {
            templateid: templateId,
            conditiontype,
            referencecode: context.id,
            multipleconditions,
            addedby: user?.email ?? '',
            ...(hasExistingConditions &&
                allConditionsEmpty && { isdeleted: true }),
            info: {
                inforequired: 'WORKFLOWCONDITIONMASTER',
            },
        }

        setIsSaving(true)
        try {
            await saveWorkflowCondition(payload)
            refetch?.()
            onClose()
        } finally {
            setIsSaving(false)
        }
    }, [
        context,
        isExpression,
        expressionText,
        rows,
        templateId,
        onClose,
        t,
        hasExistingConditions,
    ])

    if (!context) return null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={context.label}
            size="2xl"
            closeOnBackdropClick={false}
        >
            <ConditionBuilder
                rows={rows}
                isExpression={isExpression}
                expressionText={expressionText}
                keyOptions={keyOptions}
                isLoadingKeys={isLoadingKeys}
                rowErrors={rowErrors}
                expressionError={expressionError}
                hasExistingConditions={hasExistingConditions}
                onRowChange={handleRowChange}
                onAddRow={handleAddRow}
                onRemoveRow={handleRemoveRow}
                onExpressionToggle={setIsExpression}
                onExpressionTextChange={setExpressionText}
                onSave={handleSave}
                isSaving={isSaving}
            />
        </Modal>
    )
}
