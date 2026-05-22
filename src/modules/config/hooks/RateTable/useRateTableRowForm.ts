import { useCallback, useEffect } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { RateTableData } from '../../types'
import type { UseRateTableRowFormParams } from '../../types/RateTable/RateTableRowModal.types'
import {
    rateTableRowSchema,
    type RateTableRowFormData,
} from '../../schemas/rateTableRow.schema'

// Helper to create an empty row object based on column keys
const createEmptyRow = (columnKeys: string[]): Record<string, string> => {
    const row: Record<string, string> = {}
    columnKeys.forEach((key) => {
        row[key] = ''
    })
    return row
}

// Helper to convert existing row data into form data format
const rowFromData = (
    columnKeys: string[],
    data: RateTableData
): Record<string, string> => {
    const row: Record<string, string> = {}
    columnKeys.forEach((key) => {
        row[key] = data[key] != null ? String(data[key]) : ''
    })
    return row
}

export function useRateTableRowForm({
    isOpen,
    columnKeys,
    mode,
    editingRow,
    onSave,
}: UseRateTableRowFormParams) {
    const form = useForm<RateTableRowFormData>({
        resolver: zodResolver(rateTableRowSchema),
        defaultValues: { rows: [] },
    })

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: 'rows',
    })

    // Initialize form rows when modal opens or when editing row changes
    useEffect(() => {
        if (isOpen) {
            if (mode === 'edit' && editingRow) {
                form.reset({ rows: [rowFromData(columnKeys, editingRow)] })
            } else {
                form.reset({ rows: [createEmptyRow(columnKeys)] })
            }
        }
    }, [isOpen, mode, editingRow, columnKeys])

    const addRow = useCallback(() => {
        append(createEmptyRow(columnKeys))
    }, [append, columnKeys])

    const removeRow = useCallback(
        (index: number) => {
            remove(index)
        },
        [remove]
    )

    // Strip the RHF-internal id field from each row before passing to onSave
    const handleSave = form.handleSubmit((data) => {
        const cleanRows = data.rows.map((row) => {
            const { id: _id, ...rest } = row as Record<string, string>
            return rest
        })
        return onSave(cleanRows)
    })

    const isAddMode = mode === 'add'

    return { form, fields, isAddMode, addRow, removeRow, handleSave }
}
