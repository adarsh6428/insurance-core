import { useCallback, type Dispatch, type SetStateAction } from 'react'

// ============================================================================
// useDraggableTableActions
// ============================================================================

/**
 * Internal hook used by DraggableTable to handle add row, remove row,
 * cell change, Excel download, and Excel upload — all working directly
 * with the table's internal state (setInternalData).
 *
 * Rows are expected to have a `_id: string` field for stable identity.
 */
export function useDraggableTableActions<T>(
    columns: { key: string }[],
    setData: Dispatch<SetStateAction<T[]>>,
    onDataChange?: (newData: T[]) => void,
    downloadFileName = 'table-data.xlsx',
    sheetName = 'Sheet1'
) {
    // Helper: update internal state and optionally notify parent
    const updateData = useCallback(
        (updater: (prev: T[]) => T[]) => {
            setData((prev) => {
                const next = updater(prev)
                onDataChange?.(next)
                return next
            })
        },
        [setData, onDataChange]
    )

    // Add a new empty row with a unique _id
    const addRow = useCallback(() => {
        updateData((prev) => {
            const empty: Record<string, string> = { _id: crypto.randomUUID() }
            for (const col of columns) {
                empty[col.key] = ''
            }
            return [...prev, empty as unknown as T]
        })
    }, [columns, updateData])

    // Remove a row by _id; if only one row left, clear its content instead of removing
    const removeRow = useCallback(
        (item: T) => {
            const itemRecord = item as unknown as Record<string, string>
            updateData((prev) => {
                if (prev.length <= 1) {
                    const empty: Record<string, string> = {
                        _id: itemRecord._id,
                    }
                    for (const key of Object.keys(item as object)) {
                        if (key !== '_id') empty[key] = ''
                    }
                    return [empty as unknown as T]
                }
                return prev.filter(
                    (row) =>
                        (row as unknown as Record<string, string>)._id !==
                        itemRecord._id
                )
            })
        },
        [updateData]
    )

    // Handle cell changes by _id and column key
    const handleCellChange = useCallback(
        (item: T, key: string, newValue: string) => {
            const itemId = (item as unknown as Record<string, string>)._id
            updateData((prev) =>
                prev.map((row) =>
                    (row as unknown as Record<string, string>)._id === itemId
                        ? { ...row, [key]: newValue }
                        : row
                )
            )
        },
        [updateData]
    )

    // Download current table data as Excel file
    const download = useCallback(async () => {
        if (columns.length === 0) return
        // Read current data via a one-off state read
        let currentData: T[] = []
        setData((prev) => {
            currentData = prev
            return prev
        })
        const ExcelJS = await import('exceljs')
        const workbook = new ExcelJS.Workbook()
        const worksheet = workbook.addWorksheet(sheetName)
        worksheet.columns = columns.map((col) => ({
            header: col.key,
            key: col.key,
            width: Math.max(col.key.length + 5, 15),
        }))
        for (const row of currentData) {
            const rowData: Record<string, string> = {}
            for (const col of columns) {
                rowData[col.key] =
                    (row as unknown as Record<string, string>)[col.key] ?? ''
            }
            worksheet.addRow(rowData)
        }
        const buffer = await workbook.xlsx.writeBuffer()
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = downloadFileName
        link.style.display = 'none'
        document.body.appendChild(link)
        link.click()
        setTimeout(() => {
            document.body.removeChild(link)
            URL.revokeObjectURL(url)
        }, 100)
    }, [columns, setData, downloadFileName, sheetName])

    // Upload Excel file and replace table data
    const upload = useCallback(
        async (file: File) => {
            if (columns.length === 0) return
            const ExcelJS = await import('exceljs')
            const buffer = await file.arrayBuffer()
            const workbook = new ExcelJS.Workbook()
            await workbook.xlsx.load(buffer)
            const worksheet = workbook.worksheets[0]
            if (!worksheet) return

            const headerRow = worksheet.getRow(1)
            const colMap: Record<number, string> = {}
            headerRow.eachCell((cell, colNumber) => {
                const header = String(cell.value ?? '').trim()
                const matched = columns.find(
                    (c) => c.key.toLowerCase() === header.toLowerCase()
                )
                if (matched) colMap[colNumber] = matched.key
            })

            const rows: T[] = []
            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber === 1) return
                const r: Record<string, string> = {
                    _id: crypto.randomUUID(),
                }
                for (const col of columns) {
                    r[col.key] = ''
                }
                row.eachCell((cell, colNumber) => {
                    const key = colMap[colNumber]
                    if (key) r[key] = String(cell.value ?? '')
                })
                rows.push(r as unknown as T)
            })

            if (rows.length > 0) {
                setData(rows)
                onDataChange?.(rows)
            }
        },
        [columns, setData, onDataChange]
    )

    return { addRow, removeRow, handleCellChange, download, upload }
}
