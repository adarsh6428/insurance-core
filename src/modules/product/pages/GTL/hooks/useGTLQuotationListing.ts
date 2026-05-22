import { useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import { GTL_PRODUCT } from '../constants/gtl'
import { useGTLStore } from '../store/gtlStore'
import type { IGTLQuotationGroup } from '../types/gtl.types'

import { useGTLQuotationGroups } from './queries/useGTLQueries'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface IGTLParsedMetadata {
    lastSavedAt?: string
    lastSavedStep?: number
    lastSavedStepKey?: string
    typeOfBusiness?: string
    totalLives?: number
    totalSA?: number
    groupName?: string
}

export interface IGTLGroupItem {
    quotationgroupid: string
    customerid: string
    quotetype: string
    lob: string
    sublob: string
    status: string
    addeddate: string
    addedby: string
    quotationcount?: number
    lastSavedAt?: string
    lastSavedStep?: number
    lastSavedStepKey?: string
    typeOfBusiness?: string
    totalLives?: number
    totalSA?: number
    groupName?: string
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseMetadata(
    metadata: string | null | undefined
): IGTLParsedMetadata {
    if (!metadata) return {}
    try {
        return JSON.parse(metadata) as IGTLParsedMetadata
    } catch {
        return {}
    }
}

function mapGroupToItem(group: IGTLQuotationGroup): IGTLGroupItem {
    const meta = parseMetadata(group.metadata)
    return {
        quotationgroupid: group.quotationgroupid,
        customerid: group.customerid || '-',
        quotetype: group.quotetype || 'NEW',
        lob: group.lob,
        sublob: group.sublob,
        status: group.status || 'DRAFT',
        addeddate: group.addeddate || '',
        addedby: group.addedby || group.userid || '-',
        quotationcount: group.quotationcount,
        lastSavedAt: meta.lastSavedAt,
        lastSavedStep: meta.lastSavedStep,
        lastSavedStepKey: meta.lastSavedStepKey,
        typeOfBusiness: meta.typeOfBusiness,
        totalLives: meta.totalLives,
        totalSA: meta.totalSA,
        groupName: group.companyname || group.groupname || meta.groupName,
    }
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

interface IUseGTLQuotationListingReturn {
    searchTerm: string
    statusFilter: string
    isLoading: boolean
    allGroups: IGTLGroupItem[]
    groups: IGTLGroupItem[]
    totalCount: number
    handleGroupClick: (group: IGTLGroupItem) => void
    handleNewQuote: () => void
    handleSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void
    handleStatusFilterChange: (e: React.ChangeEvent<HTMLSelectElement>) => void
}

export function useGTLQuotationListing(): IUseGTLQuotationListingReturn {
    const navigate = useNavigate()
    const { setActiveQuotation, workspaceFilters, setWorkspaceFilters } =
        useGTLStore()
    const [searchTerm, setSearchTerm] = useState(workspaceFilters.searchTerm)
    const [statusFilter, setStatusFilter] = useState(
        workspaceFilters.statusFilter
    )

    const { data: groupsData, isLoading } = useGTLQuotationGroups()

    const allGroups: IGTLGroupItem[] = useMemo(() => {
        if (
            !groupsData ||
            !Array.isArray(groupsData) ||
            groupsData.length === 0
        )
            return []
        return groupsData
            .map(mapGroupToItem)
            .sort(
                (a, b) =>
                    new Date(b.addeddate).getTime() -
                    new Date(a.addeddate).getTime()
            )
    }, [groupsData])

    const groups = useMemo(() => {
        let filtered = allGroups

        if (searchTerm) {
            const term = searchTerm.toLowerCase()
            filtered = filtered.filter((g) => {
                return (
                    g.quotationgroupid.toLowerCase().includes(term) ||
                    g.customerid.toLowerCase().includes(term) ||
                    g.addedby.toLowerCase().includes(term) ||
                    (g.groupName && g.groupName.toLowerCase().includes(term))
                )
            })
        }

        if (statusFilter) {
            filtered = filtered.filter((g) => g.status === statusFilter)
        }

        return filtered
    }, [allGroups, searchTerm, statusFilter])

    const handleGroupClick = useCallback(
        (group: IGTLGroupItem) => {
            setActiveQuotation({
                quotationid: group.quotationgroupid,
                quotationgroupid: group.quotationgroupid,
                proposerName: '',
                status: group.status,
            })
            navigate(`/product/gtl/quotation/${group.quotationgroupid}`)
        },
        [navigate, setActiveQuotation]
    )

    const handleNewQuote = useCallback(() => {
        useGTLStore.getState().reset()
        navigate(`/product/quote/LIFE/GTL/${GTL_PRODUCT.PRODUCT_ID}?sublob=GTL`)
    }, [navigate])

    const handleSearchChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const value = e.target.value
            setSearchTerm(value)
            setWorkspaceFilters({ searchTerm: value })
        },
        [setWorkspaceFilters]
    )

    const handleStatusFilterChange = useCallback(
        (e: React.ChangeEvent<HTMLSelectElement>) => {
            const value = e.target.value
            setStatusFilter(value)
            setWorkspaceFilters({ statusFilter: value })
        },
        [setWorkspaceFilters]
    )

    return {
        searchTerm,
        statusFilter,
        isLoading,
        allGroups,
        groups,
        totalCount: allGroups.length,
        handleGroupClick,
        handleNewQuote,
        handleSearchChange,
        handleStatusFilterChange,
    }
}
