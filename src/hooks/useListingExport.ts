import { useState, useCallback, useMemo } from 'react'
import { exportToCsv, exportToExcel } from '@/utils/exportUtils'
import { streamExport } from '@/services/exportService'
import type { ExportColumn } from '@/utils/exportUtils'
import type { ExportColumnConfig } from '@/services/exportService'
import type { Column } from '@/components/ui/Table'
import { useUIStore } from '@/store'
import { useTranslation } from '@/context/LanguageContext'

export type ExportFormat = 'csv' | 'excel'

interface ExportState {
    isOpen: boolean
    isExporting: boolean
}

interface UseListingExportOptions<T> {
    /** File name without extension */
    filename: string
    /** Table columns — auto-mapped to ExportColumn (excluding `excludeKeys`) */
    columns: Column<T>[]
    /** Explicit export columns (overrides auto-mapping) */
    exportColumns?: ExportColumn<T>[]
    /** Column keys to exclude from auto-mapping (default: ['actions', 'select']) */
    excludeKeys?: string[]
    /** Sheet name for Excel export */
    sheetName?: string
    /** Entity name for backend streaming export (e.g., 'receipts', 'cashdeposits') */
    entity?: string
}

interface UseListingExportReturn<T> {
    exportState: ExportState
    toggleDropdown: () => void
    closeDropdown: () => void
    /** Client-side export (for small datasets already loaded in memory) */
    handleExport: (format: ExportFormat, data: T[]) => void
    /** Backend streaming export (for large datasets - fetches all filtered data from server) */
    handleStreamExport: (
        format: ExportFormat,
        filters: Record<string, unknown>
    ) => Promise<void>
    exportColumns: ExportColumn<T>[]
}

/**
 * Hook for listing page CSV/Excel export.
 * Maps table Column<T>[] to ExportColumn<T>[] and handles dropdown state + export execution.
 *
 * Supports two export modes:
 * 1. Client-side export (handleExport) - For small datasets already loaded
 * 2. Backend streaming export (handleStreamExport) - For large datasets (10k+ rows)
 */
export function useListingExport<T>({
    filename,
    columns,
    exportColumns: explicitColumns,
    excludeKeys = ['actions', 'select'],
    sheetName,
    entity,
}: UseListingExportOptions<T>): UseListingExportReturn<T> {
    const [exportState, setExportState] = useState<ExportState>({
        isOpen: false,
        isExporting: false,
    })

    const { showToast } = useUIStore()
    const { t } = useTranslation()

    const toggleDropdown = useCallback(() => {
        setExportState((prev) => ({ ...prev, isOpen: !prev.isOpen }))
    }, [])

    const closeDropdown = useCallback(() => {
        setExportState((prev) => ({ ...prev, isOpen: false }))
    }, [])

    // Helper to get export config from Column's export object
    const getExportKey = (col: Column<T>): string =>
        (col.export?.key || col.key) as string

    const getExportHeader = (col: Column<T>): string =>
        col.export?.header ||
        (typeof col.header === 'string' ? col.header : col.key)

    const getExportValue = (col: Column<T>) => col.export?.value

    const isExcluded = (col: Column<T>): boolean => col.export?.exclude || false

    // Auto-map table columns to export columns using Column's export properties
    const exportColumns = useMemo<ExportColumn<T>[]>(() => {
        if (explicitColumns) return explicitColumns

        return columns
            .filter((col) => !isExcluded(col) && !excludeKeys.includes(col.key))
            .map((col) => {
                const valueFn = getExportValue(col)
                return {
                    key: getExportKey(col) as keyof T | string,
                    header: getExportHeader(col),
                    format: valueFn
                        ? (_value: unknown, row: T) => {
                              const result = valueFn(row)
                              return result == null ? '' : String(result)
                          }
                        : undefined,
                }
            })
    }, [columns, explicitColumns, excludeKeys])

    // Build column config for backend streaming export
    const streamExportColumns = useMemo<ExportColumnConfig[]>(() => {
        // Use explicit export columns if provided
        if (explicitColumns) {
            return explicitColumns.map((col) => ({
                path: col.key as string,
                header: col.header,
            }))
        }
        // Otherwise, derive from table columns
        return columns
            .filter((col) => !isExcluded(col) && !excludeKeys.includes(col.key))
            .map((col) => ({
                path: getExportKey(col),
                header: getExportHeader(col),
            }))
    }, [columns, explicitColumns, excludeKeys])

    // Client-side export (for small datasets)
    const handleExport = useCallback(
        async (format: ExportFormat, data: T[]) => {
            setExportState((prev) => ({
                ...prev,
                isOpen: false,
                isExporting: true,
            }))

            // Yield to browser so the spinner renders before the synchronous export work
            await new Promise((resolve) => setTimeout(resolve, 50))

            try {
                const options = {
                    filename,
                    columns: exportColumns,
                    data,
                    sheetName: sheetName || filename,
                }

                if (format === 'csv') {
                    await exportToCsv(options)
                } else {
                    await exportToExcel(options)
                }

                showToast(
                    t(
                        'export.exportedRows',
                        'Exported {{count}} rows to {{format}}',
                        { count: data.length, format: format.toUpperCase() }
                    ),
                    'success'
                )
            } catch (error) {
                showToast(
                    t('export.failed', 'Export failed. Please try again.'),
                    'error'
                )
            } finally {
                setExportState((prev) => ({ ...prev, isExporting: false }))
            }
        },
        [filename, exportColumns, sheetName, showToast, t]
    )

    // Backend streaming export (for large datasets)
    const handleStreamExport = useCallback(
        async (format: ExportFormat, filters: Record<string, unknown>) => {
            if (!entity) {
                showToast(
                    t(
                        'export.entityNotConfigured',
                        'Entity not configured for streaming export'
                    ),
                    'error'
                )
                return
            }

            setExportState((prev) => ({
                ...prev,
                isOpen: false,
                isExporting: true,
            }))

            try {
                const result = await streamExport({
                    entity,
                    filters,
                    columns: streamExportColumns,
                    format,
                })

                // Show warning if some columns were skipped
                if (result.skippedColumns.length > 0) {
                    showToast(
                        t(
                            'export.completedWithSkipped',
                            'Export completed. {{count}} column(s) skipped: {{columns}}',
                            {
                                count: result.skippedColumns.length,
                                columns: result.skippedColumns.join(', '),
                            }
                        ),
                        'warning'
                    )
                } else {
                    showToast(
                        t(
                            'export.completedSuccessfully',
                            'Export completed successfully'
                        ),
                        'success'
                    )
                }
            } catch (error) {
                const message =
                    error instanceof Error
                        ? error.message
                        : t('export.failed', 'Export failed')
                showToast(message, 'error')
            } finally {
                setExportState((prev) => ({ ...prev, isExporting: false }))
            }
        },
        [entity, streamExportColumns, showToast, t]
    )

    return {
        exportState,
        toggleDropdown,
        closeDropdown,
        handleExport,
        handleStreamExport,
        exportColumns,
    }
}
