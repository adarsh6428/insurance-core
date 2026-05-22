import { useState, useMemo, useCallback, useEffect } from 'react'
import { useSearchParams, useLocation } from 'react-router-dom'

import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import {
    useRateTableViewData,
    useRateTableDependencyData,
    useDeleteRateTableRow,
    useUpsertRateTableRow,
} from '../RateTable/useRateTables'
import type { RateTableData } from '../../types'
import type { RawRateTableDependency } from '../../types/RateTable/SelectTemplateStep.types'

const API_BATCH_SIZE = 500

export function useUWRateTableView() {
    const { t } = useTranslation()
    const [searchParams] = useSearchParams()
    const location = useLocation()
    const { overrideCurrentTitle } = useNavigationBreadcrumb()

    // ============ URL / STATE PARAMS ============
    const ratetablename = searchParams.get('ratetablename') || ''
    const navState = (location.state || {}) as Record<string, string>
    const ratetabletypeuid = navState.ratetabletypeuid || ''
    const ratetabledetailuid = navState.ratetabledetailuid || ''

    // Override breadcrumb title with rate table name
    useEffect(() => {
        if (ratetablename) {
            overrideCurrentTitle(ratetablename)
        }
    }, [ratetablename, overrideCurrentTitle])

    // ============ LIST STATE ============
    const [activeTab, setActiveTab] = useState('DRAFT')
    const [searchTerm, setSearchTerm] = useState('')
    const [apiBatchPage, setApiBatchPage] = useState(1)

    // ============ SELECTION STATE ============
    const [selectedRows, setSelectedRows] = useState<RateTableData[]>([])

    // ============ DELETE STATE ============
    const [deletingRow, setDeletingRow] = useState<RateTableData | null>(null)

    // ============ DATA FETCHING ============
    const {
        data: responseData,
        isLoading,
        isError,
    } = useRateTableViewData(
        ratetabletypeuid,
        ratetabledetailuid,
        apiBatchPage,
        API_BATCH_SIZE,
        !!ratetabletypeuid
    )

    // ============ DEPENDENCY DATA (for column order in upsert) ============
    const { data: dependencyData } = useRateTableDependencyData(
        ratetabletypeuid,
        !!ratetabletypeuid
    )

    const deleteMutation = useDeleteRateTableRow()
    const upsertMutation = useUpsertRateTableRow()

    const allData = useMemo(
        () => responseData?.ratedata || [],
        [responseData?.ratedata]
    )

    // Derive column keys from data (exclude internal fields)
    const columnKeys = useMemo(() => {
        if (allData.length === 0) return []
        return Object.keys(allData[0]).filter((k) => !k.startsWith('_'))
    }, [allData])

    // Find the status key in column keys (case-insensitive)
    const statusKey = useMemo(
        () => columnKeys.find((k) => k.toLowerCase() === 'status') || null,
        [columnKeys]
    )

    // Filter data by active tab status and search term
    const tableData = useMemo(() => {
        let filtered = allData

        // Filter by status tab
        if (statusKey) {
            filtered = filtered.filter(
                (row) =>
                    String(row[statusKey] ?? '').toUpperCase() === activeTab
            )
        }

        // Filter by search term across all visible columns
        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase()
            filtered = filtered.filter((row) =>
                columnKeys.some((key) => {
                    const val = row[key]
                    return (
                        val != null && String(val).toLowerCase().includes(term)
                    )
                })
            )
        }

        return filtered
    }, [allData, statusKey, activeTab, searchTerm, columnKeys])

    // Compute tab counts from all data
    const tabCounts = useMemo(() => {
        if (!statusKey) return {}
        const counts: Record<string, number> = {}
        for (const row of allData) {
            const status = String(row[statusKey] ?? '').toUpperCase()
            counts[status] = (counts[status] || 0) + 1
        }
        return counts
    }, [allData, statusKey])

    // ============ HANDLERS ============
    const handleTabChange = useCallback((tab: string) => {
        setActiveTab(tab)
        setApiBatchPage(1)
        setSelectedRows([])
    }, [])

    const handleDeleteConfirm = useCallback(async () => {
        if (!deletingRow) return

        try {
            await deleteMutation.mutateAsync({
                ratetabledetailuid: String(ratetabledetailuid),
                rowindex: String(deletingRow['rowid'] ?? ''),
            })
            toast.success(
                t('config.rateTables.rowDeleted', 'Row deleted successfully')
            )
            setDeletingRow(null)
        } catch {
            toast.error(
                t('config.rateTables.rowDeleteError', 'Failed to delete row')
            )
        }
    }, [deletingRow, ratetabledetailuid, deleteMutation, t])

    // ============ BULK STATUS CHANGE ============
    const handleBulkStatusChange = useCallback(
        async (newStatus: string) => {
            if (selectedRows.length === 0 || !dependencyData) return

            // Get ordered column keys from dependency data
            const orderedDeps = (dependencyData as RawRateTableDependency[])
                .slice()
                .sort((a, b) => a.colindex - b.colindex)
            const orderedKeys = orderedDeps.map((dep) => dep.columnname)

            const rows = selectedRows.map((row) => {
                const rowdata = orderedKeys.map((key) => {
                    if (key === 'STATUS') return newStatus
                    const val = row[key]
                    return val != null ? String(val) : null
                })
                return {
                    rowindex:
                        row['rowid'] != null ? Number(row['rowid']) : null,
                    rowdata,
                }
            })

            try {
                await upsertMutation.mutateAsync({
                    ratetabledetailuid: String(ratetabledetailuid),
                    editableby: 'UW',
                    rows,
                })
                toast.success(
                    t(
                        'config.uw.bulkStatusChanged',
                        `${selectedRows.length} row(s) updated to ${newStatus}`
                    )
                )
                setSelectedRows([])
            } catch {
                toast.error(
                    t('config.uw.bulkStatusError', 'Failed to update status')
                )
            }
        },
        [selectedRows, dependencyData, ratetabledetailuid, upsertMutation, t]
    )

    return {
        // URL params
        ratetablename,

        // List state
        activeTab,
        searchTerm,
        setSearchTerm,
        handleTabChange,

        // Data
        tableData,
        columnKeys,
        isLoading,
        isError,
        tabCounts,

        // Selection
        selectedRows,
        setSelectedRows,
        handleBulkStatusChange,
        isBulkUpdating: upsertMutation.isPending,

        // Delete
        deletingRow,
        setDeletingRow,
        handleDeleteConfirm,
        isDeleting: deleteMutation.isPending,

        // Pagination
        totalCount: responseData?.totalCount ?? 0,
        apiBatchSize: API_BATCH_SIZE,
        setApiBatchPage,
    }
}
