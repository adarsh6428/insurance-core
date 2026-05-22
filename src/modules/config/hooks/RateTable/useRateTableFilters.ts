import { useState, useMemo, useCallback } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { RateTableConfig } from '../../types'

const SORT_FIELD_MAP: Record<string, keyof RateTableConfig> = {
    RATETABLENAME: 'ratetablename',
    STATUS: 'status',
    FROMEFFECTIVEDATE: 'fromeffectivedate',
    TOEFFECTIVEDATE: 'toeffectivedate',
}

export function useRateTableFilters(rateTables: RateTableConfig[]) {
    const { t } = useTranslation()

    // State
    const [searchTerm, setSearchTerm] = useState('')
    const [sortColumn, setSortColumn] = useState<string>('')
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
    const [filterValues, setFilterValues] = useState<Record<string, string>>({
        status: '',
        ratetype: '',
        editableby: '',
    })

    // Derive filter dropdown options from data
    const statusOptions = useMemo(() => {
        const statuses = new Set(
            rateTables.map((rt) => rt.status).filter(Boolean)
        )
        return Array.from(statuses).map((s) => ({ value: s, label: s }))
    }, [rateTables])

    const rateTypeOptions = useMemo(() => {
        const types = new Set(
            rateTables.map((rt) => rt.ratetablename).filter(Boolean)
        )
        return Array.from(types).map((name) => ({ value: name, label: name }))
    }, [rateTables])

    // "Editable By" options
    const editableByOptions = useMemo(
        () => [
            {
                value: 'All',
                label: t('config.rateTables.editableByAll', 'All'),
            },
            { value: 'UW', label: t('config.rateTables.editableByUW', 'UW') },
        ],
        [t]
    )

    // Filter field configs for ListingHeader
    const filterFields = useMemo(
        () => [
            {
                id: 'status',
                label: t('config.rateTables.status.title', 'Status'),
                type: 'select' as const,
                placeholder: t(
                    'config.rateTables.filterByStatus',
                    'All Statuses'
                ),
                options: statusOptions,
            },
            {
                id: 'ratetype',
                label: t('config.rateTables.rateType', 'Rate Table Name'),
                type: 'select' as const,
                placeholder: t(
                    'config.rateTables.filterByRateType',
                    'All Rate Tables'
                ),
                options: rateTypeOptions,
            },
            {
                id: 'editableby',
                label: t('config.rateTables.editableBy', 'Editable By'),
                type: 'select' as const,
                placeholder: t('config.rateTables.filterByEditableBy', 'All'),
                options: editableByOptions,
            },
        ],
        [t, statusOptions, rateTypeOptions, editableByOptions]
    )

    // Handlers
    const handleFilterChange = useCallback((id: string, value: string) => {
        setFilterValues((prev) => ({ ...prev, [id]: value }))
    }, [])

    const handleFilterClear = useCallback(() => {
        setFilterValues({ status: '', ratetype: '', editableby: '' })
    }, [])

    const handleSortChange = useCallback(
        (column: string, direction: 'asc' | 'desc') => {
            setSortColumn(column)
            setSortDirection(direction)
        },
        []
    )

    // Filtered data
    const filteredRateTables = useMemo(() => {
        return rateTables.filter((rt) => {
            if (searchTerm.trim()) {
                const term = searchTerm.toLowerCase()
                const matchesSearch =
                    rt.ratetablename.toLowerCase().includes(term) ||
                    (rt.status && rt.status.toLowerCase().includes(term)) ||
                    (rt.addedby && rt.addedby.toLowerCase().includes(term))
                if (!matchesSearch) return false
            }
            if (filterValues.status && rt.status !== filterValues.status)
                return false
            if (
                filterValues.ratetype &&
                rt.ratetablename !== filterValues.ratetype
            )
                return false
            if (filterValues.editableby && filterValues.editableby !== 'All') {
                if (rt.editableby !== filterValues.editableby) return false
            }
            return true
        })
    }, [rateTables, searchTerm, filterValues])

    // Sorted data
    const sortedRateTables = useMemo(() => {
        if (!sortColumn) return filteredRateTables

        return [...filteredRateTables].sort((a, b) => {
            const key =
                SORT_FIELD_MAP[sortColumn] ||
                (sortColumn as keyof RateTableConfig)
            let aValue: any = a[key]
            let bValue: any = b[key]

            if (sortColumn.includes('date')) {
                aValue = aValue ? new Date(aValue).getTime() : 0
                bValue = bValue ? new Date(bValue).getTime() : 0
            }

            if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1
            if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1
            return 0
        })
    }, [filteredRateTables, sortColumn, sortDirection])

    return {
        // Search
        searchTerm,
        setSearchTerm,
        // Filter
        filterFields,
        filterValues,
        handleFilterChange,
        handleFilterClear,
        // Sort
        sortColumn,
        sortDirection,
        handleSortChange,
        // Data
        sortedRateTables,
    }
}
