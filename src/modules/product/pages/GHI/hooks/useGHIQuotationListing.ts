import { useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useGHIQuotationGroups } from '../hooks/queries/useGHIQueries'
import { useGHIStore } from '../store/ghiStore'
import { storage } from '@/hooks/useStorage'
import { getAllGHIQuotations } from '../services'
import { GHI_RECORD_STATUS } from '../constants/ghi'
import type { IGHIQuotationGroup } from '../types/ghi.types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface IGHIParsedMetadata {
    lastSavedAt?: string
    lastSavedStep?: number
    lastSavedStepKey?: string
    typeOfBusiness?: string
}

export interface IGHIGroupItem {
    quotationgroupid: string
    customerid: string
    quotetype: string
    lob: string
    sublob: string
    addeddate: string
    addedby: string
    productid: number
    lastSavedAt?: string
    lastSavedStep?: number
    lastSavedStepKey?: string
    typeOfBusiness?: string
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseMetadata(
    metadata: string | null | undefined
): IGHIParsedMetadata {
    if (!metadata) return {}
    try {
        return JSON.parse(metadata) as IGHIParsedMetadata
    } catch {
        return {}
    }
}

function mapGroupToItem(group: IGHIQuotationGroup): IGHIGroupItem {
    const meta = parseMetadata(group.metadata)
    return {
        quotationgroupid: group.quotationgroupid,
        customerid: group.customerid || '-',
        quotetype: group.quotetype || 'NEW',
        lob: group.lob,
        sublob: group.sublob,
        addeddate: group.addeddate || '',
        addedby: group.addedby || group.userid || '-',
        productid: group.productid,
        lastSavedAt: meta.lastSavedAt,
        lastSavedStep: meta.lastSavedStep,
        lastSavedStepKey: meta.lastSavedStepKey,
        typeOfBusiness: meta.typeOfBusiness,
    }
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

interface IUseGHIQuotationListingReturn {
    searchTerm: string
    isLoading: boolean
    allGroups: IGHIGroupItem[]
    groups: IGHIGroupItem[]
    totalCount: number
    handleGroupClick: (group: IGHIGroupItem) => void
    handleNewQuote: () => void
    handleSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void
}

export function useGHIQuotationListing(): IUseGHIQuotationListingReturn {
    const navigate = useNavigate()
    const { navigateSecure } = useSecureNavigate()
    const [searchTerm, setSearchTerm] = useState('')

    const { data: groupsData, isLoading } = useGHIQuotationGroups()

    const allGroups: IGHIGroupItem[] = useMemo(() => {
        if (!groupsData || groupsData.length === 0) return []
        return groupsData
            .map(mapGroupToItem)
            .sort(
                (a, b) =>
                    new Date(b.addeddate).getTime() -
                    new Date(a.addeddate).getTime()
            )
    }, [groupsData])

    const groups = useMemo(() => {
        if (!searchTerm) return allGroups
        const term = searchTerm.toLowerCase()
        return allGroups.filter((g) => {
            return (
                g.quotationgroupid.toLowerCase().includes(term) ||
                g.customerid.toLowerCase().includes(term) ||
                g.addedby.toLowerCase().includes(term)
            )
        })
    }, [allGroups, searchTerm])

    const handleGroupClick = useCallback(
        async (group: IGHIGroupItem) => {
            const { quotationgroupid, lastSavedStepKey } = group
            try {
                const response = await getAllGHIQuotations(quotationgroupid)
                const quotations = response.data?.response || []
                const active = quotations.filter(
                    (q) => q.status !== GHI_RECORD_STATUS.INACTIVE
                )
                const primaryId =
                    active.find((q) => q.quotationtype === 'QUOTATION')
                        ?.quotationid ||
                    active[0]?.quotationid ||
                    null

                // Use saved step key from group metadata to land exactly where user left off.
                // With the new resume-step semantics, lastSavedStepKey already points to the
                // step the user should land on (not the one they completed).
                const targetStepKey = lastSavedStepKey || undefined

                useGHIStore.getState().reset()
                // Always set forceStepKey and typeOfBusiness explicitly (even as null)
                // to prevent stale values from a previously-opened group persisting
                // through updateObject's merge behavior.
                storage.updateObject('selectedConfig', {
                    quotationgroupid,
                    quotationid: primaryId,
                    proposalid: null,
                    forceStepKey: targetStepKey || null,
                    typeOfBusiness: group.typeOfBusiness || null,
                    productid: group.productid,
                })
            } catch {
                useGHIStore.getState().reset()
                storage.updateObject('selectedConfig', {
                    quotationgroupid,
                    quotationid: null,
                    proposalid: null,
                })
            }
            await navigateSecure(
                '/product/quote/GHI/GMC',
                String(group.productid)
            )
        },
        [navigateSecure]
    )

    const handleNewQuote = useCallback(() => {
        useGHIStore.getState().reset()
        storage.updateObject('selectedConfig', {
            quotationgroupid: null,
            quotationid: null,
            proposalid: null,
        })
        navigate('/product/products')
    }, [navigate])

    const handleSearchChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            setSearchTerm(e.target.value)
        },
        []
    )

    return {
        searchTerm,
        isLoading,
        allGroups,
        groups,
        totalCount: allGroups.length,
        handleGroupClick,
        handleNewQuote,
        handleSearchChange,
    }
}
