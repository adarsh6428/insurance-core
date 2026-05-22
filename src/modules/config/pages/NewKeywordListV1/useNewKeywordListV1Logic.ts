import { useQueryClient } from '@tanstack/react-query'
import { useState, useMemo, useCallback, useRef } from 'react'
import { useLocation } from 'react-router-dom'

import { getSelectedConfig } from '@/store/authStore'
import toast from '@/utils/toast'

import {
    useProductKeywords,
    useMasterKeywordsListForLob,
    keywordQueryKeys,
    useUpsertProductKeywordBatch,
    useDeleteKeyword,
} from '../../hooks/useKeywords'
import { keywordService } from '../../services/keywordService'
import type { IProductKeywordFilter, ProductKeyword } from '../../types'
import type {
    INewKeywordV1RouteState,
    IUseNewKeywordListV1LogicReturn,
    ISequenceKeyword,
    IUpsertProductKeywordBatchPayload,
} from '../../types/inputKeywords/NewKeywordListV1Types'

// ============================================================================
// Hook
// ============================================================================

const useNewKeywordListV1Logic = (): IUseNewKeywordListV1LogicReturn => {
    const location = useLocation()
    const queryClient = useQueryClient()
    const routeState = (location.state as INewKeywordV1RouteState) || {}
    const upsertBatchMutation = useUpsertProductKeywordBatch()

    const [searchTerm, setSearchTerm] = useState('')
    const [viewMode, setViewMode] = useState<
        'table' | 'grouped' | 'groupedByCoverage'
    >('table')
    const [deletingKeyword, setDeletingKeyword] =
        useState<ProductKeyword | null>(null)
    const [editabilityFilter, setEditabilityFilter] = useState<
        'all' | 'editable' | 'non-editable'
    >('editable')
    const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false)
    const [editingKeyword, setEditingKeyword] = useState<ProductKeyword | null>(
        null
    )
    const [viewingKeyword, setViewingKeyword] = useState<ProductKeyword | null>(
        null
    )
    const [selectedKeywordIds, setSelectedKeywordIds] = useState<Set<string>>(
        new Set()
    )
    const [isBulkDeleting, setIsBulkDeleting] = useState(false)
    const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] =
        useState(false)
    const [isDeleteAllConfirmOpen, setIsDeleteAllConfirmOpen] = useState(false)
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [activeDataTypeFilter, setActiveDataTypeFilter] = useState<
        string | null
    >(null)
    const deleteMutation = useDeleteKeyword()

    // Per-section reorder state
    const [sectionReorderMap, setSectionReorderMap] = useState<
        Record<string, ProductKeyword[]>
    >({})
    const [sectionSavingSet, setSectionSavingSet] = useState<Set<string>>(
        new Set()
    )

    const isLobFlow =
        location.pathname.includes('/config/lob-setup/masters') &&
        (!routeState.keywordgroupid || routeState.keywordgroupid.length === 0)

    // Build API filter payload dynamically from auth store config
    const apiFilter: IProductKeywordFilter = useMemo(() => {
        const authConfig = getSelectedConfig()

        return {
            productid: authConfig.productid || null,
            fieldsToMatch: null,
            riderid: authConfig.riderid ? String(authConfig.riderid) : null,
            lob: authConfig.lob || null,
            transactioncode: authConfig.transactioncode || null,
            calcstep: authConfig.calcstep || null,
            sublob: authConfig.sublob || null,
            prodtype: authConfig.prodtype || null,
            companycode: authConfig.companycode || null,
            versionid: authConfig.versionid || null,
            keywordsection: null,
            keywordgroupid: routeState.keywordgroupid
                ? [routeState.keywordgroupid]
                : null,
            isdependacy: true,
            keyword: null,
            regcode: authConfig.regcode || null,
        }
    }, [])

    // LOB flow: fetch via GetMasterKeywords with lob param
    const masterKeywordsParams = useMemo(
        () => ({
            lob: apiFilter.lob || undefined,
            transactioncode: apiFilter.transactioncode || undefined,
            calcstep: apiFilter.calcstep || undefined,
            sublob: apiFilter.sublob || null,
            prodtype: apiFilter.prodtype || null,
            companycode: apiFilter.companycode,
            regcode: getSelectedConfig().regcode || '',
            keywordsection: null,
            riskitemcode: routeState?.riskitemcode ?? null,
            coveragecode: routeState?.coveragecode ?? null,
        }),
        [apiFilter, routeState?.riskitemcode, routeState?.coveragecode]
    )
    const masterQuery = useMasterKeywordsListForLob(
        masterKeywordsParams,
        isLobFlow
    )
    // Product flow: fetch via GetProductKeyword
    const productQuery = useProductKeywords(apiFilter, !isLobFlow)

    const {
        data: keywords = [],
        isLoading,
        isFetching,
        isError: hasError,
    } = isLobFlow ? masterQuery : productQuery

    // Show sequence from API, default to 0 if not available
    const keywordsWithSequence = useMemo(() => {
        return keywords.map((kw) => ({
            ...kw,
            keysequence: kw.keysequence ?? 0,
        }))
    }, [keywords])

    // When navigated from Settings button (Risk/Coverage/RiskAndCoverage),
    // reorder keywords so matching records appear first
    const currentKeywords = useMemo(() => {
        const fromSource = routeState?.from
        if (!fromSource) return keywordsWithSequence

        const selectedCompany = getSelectedConfig().companycode ?? ''
        const selectedRegcode = getSelectedConfig().regcode ?? ''
        const riskCode = routeState?.riskitemcode
        const covCode = routeState?.coveragecode

        const matchesContext = (kw: ProductKeyword) => {
            const rec = kw as unknown as Record<string, unknown>
            if (fromSource === 'RISK') {
                return (
                    rec?.riskitemcode === riskCode &&
                    rec?.companycode === selectedCompany &&
                    rec?.regcode === selectedRegcode
                )
            }
            if (fromSource === 'COVERAGE') {
                return (
                    rec?.coveragecode === covCode &&
                    rec?.companycode === selectedCompany &&
                    rec?.regcode === selectedRegcode
                )
            }
            if (fromSource === 'RISKANDCOVERAGE') {
                return (
                    rec?.coveragecode === covCode &&
                    rec?.riskitemcode === riskCode &&
                    rec?.companycode === selectedCompany &&
                    rec?.regcode === selectedRegcode
                )
            }
            return false
        }

        const matched = keywordsWithSequence.filter(matchesContext)
        const remaining = keywordsWithSequence.filter(
            (kw) => !matchesContext(kw)
        )
        return [...matched, ...remaining]
    }, [
        keywordsWithSequence,
        routeState?.from,
        routeState?.riskitemcode,
        routeState?.coveragecode,
    ])

    // Editability logic — keyword is editable only when its key fields
    // exactly match the current session configuration.
    // Cache normalized config once to avoid calling getSelectedConfig() + normalize()
    // per keyword on every filter/render pass (~4800 redundant calls for 200 keywords).
    const normalizedConfig = useMemo(() => {
        const config = getSelectedConfig()
        const normalize = (v: string | number | null | undefined) =>
            v == null ? '' : String(v).trim().toLowerCase()
        return {
            regcode: normalize(config.regcode),
            companycode: normalize(config.companycode),
            lob: normalize(config.lob),
            sublob: normalize(config.sublob),
            productid: normalize(config.productid),
            riderid: normalize(config.riderid),
        }
    }, [])

    const isKeywordEditable = useCallback(
        (kw: ProductKeyword) => {
            const normalize = (v: string | number | null | undefined) =>
                v == null ? '' : String(v).trim().toLowerCase()

            // In LOB flow, lob/sublob/productid/riderid come from metadata JSON
            const metaFields: Record<string, string> = {}
            if (isLobFlow && kw.metadata) {
                try {
                    const meta =
                        typeof kw.metadata === 'string'
                            ? JSON.parse(kw.metadata)
                            : kw.metadata
                    metaFields.lob = normalize(meta.lob)
                    metaFields.sublob = normalize(meta.sublob)
                    metaFields.productid = normalize(meta.productid)
                    metaFields.riderid = normalize(meta.riderid)
                } catch {
                    return false
                }
            }

            const lobFlowMetaFields = ['lob', 'sublob', 'productid', 'riderid']

            const getKeywordValue = (field: string) => {
                if (isLobFlow && lobFlowMetaFields.includes(field))
                    return metaFields[field] || ''
                return normalize(kw[field as keyof ProductKeyword] as string)
            }

            const fields: (keyof typeof normalizedConfig)[] = [
                'regcode',
                'companycode',
                'lob',
                'sublob',
                'productid',
                'riderid',
            ]

            // For each session field that has a value, the keyword must match exactly
            return fields.every((field) => {
                const configVal = normalizedConfig[field]
                if (!configVal) return true
                return getKeywordValue(field) === configVal
            })
        },
        [normalizedConfig, isLobFlow]
    )

    // Client-side search + editability filter + data type filter
    const filteredKeywords = useMemo(() => {
        let result = currentKeywords

        // Apply editability filter
        if (editabilityFilter === 'editable') {
            result = result.filter((kw) => isKeywordEditable(kw))
        } else if (editabilityFilter === 'non-editable') {
            result = result.filter((kw) => !isKeywordEditable(kw))
        }

        // Apply data type filter
        if (activeDataTypeFilter) {
            result = result.filter(
                (kw) =>
                    (kw.keywordtype || kw.keyworddatatype) ===
                    activeDataTypeFilter
            )
        }

        // Apply search
        if (searchTerm.trim()) {
            const lower = searchTerm.toLowerCase()
            result = result.filter(
                (kw) =>
                    kw.keyword?.toLowerCase().includes(lower) ||
                    kw.keywordcaption?.toLowerCase().includes(lower) ||
                    kw.keywordsection?.toLowerCase().includes(lower)
            )
        }

        return result
    }, [
        currentKeywords,
        searchTerm,
        editabilityFilter,
        activeDataTypeFilter,
        isKeywordEditable,
    ])

    // Compute paginated subset for current page (mirrors DraggableTable's internal pagination)
    const paginatedKeywords = useMemo(() => {
        const start = (currentPage - 1) * pageSize
        return filteredKeywords.slice(start, start + pageSize)
    }, [filteredKeywords, currentPage, pageSize])

    const handleSearchChange = useCallback((value: string) => {
        setSearchTerm(value)
    }, [])

    const handleEditabilityFilterChange = useCallback(
        (value: 'all' | 'editable' | 'non-editable') => {
            setEditabilityFilter(value)
        },
        []
    )

    // Editability counts (computed from currentKeywords, before editability filter)
    const editabilityCounts = useMemo(() => {
        let editable = 0
        let nonEditable = 0
        for (const kw of currentKeywords) {
            if (isKeywordEditable(kw)) {
                editable++
            } else {
                nonEditable++
            }
        }
        return { all: currentKeywords.length, editable, nonEditable }
    }, [currentKeywords, isKeywordEditable])

    // Stats
    const stats = useMemo(() => {
        const byDatatype: Record<string, number> = {}
        let mandatoryCount = 0
        const sections = new Set<string>()

        for (const kw of filteredKeywords) {
            const dt = kw.keywordtype || kw.keyworddatatype
            byDatatype[dt] = (byDatatype[dt] || 0) + 1
            if (kw.ismandatory) mandatoryCount++
            if (kw.keywordsection) sections.add(kw.keywordsection)
        }

        return {
            total: filteredKeywords.length,
            byDatatype,
            mandatoryCount,
            sectionCount: sections.size,
        }
    }, [filteredKeywords])

    // Grouped data (by section)
    const groupedKeywords = useMemo(() => {
        const groups: Record<string, ProductKeyword[]> = {}
        for (const kw of filteredKeywords) {
            const section = kw.keywordsection || 'Uncategorized'
            if (!groups[section]) groups[section] = []
            groups[section].push(kw)
        }
        return groups
    }, [filteredKeywords])

    // Grouped data (by coverage code)
    const groupedByCoverageCode = useMemo(() => {
        const groups: Record<string, ProductKeyword[]> = {}
        for (const kw of filteredKeywords) {
            const code = kw.coveragecode || 'No Coverage Code'
            if (!groups[code]) groups[code] = []
            groups[code].push(kw)
        }
        return groups
    }, [filteredKeywords])

    // ============================================================================
    // Per-section reorder handlers (for grouped/section view)
    // ============================================================================

    // Keep a ref to groupedKeywords so handleSectionSequenceChange can read
    // the latest value without closing over it (which would destabilise the callback).
    const groupedKeywordsRef = useRef(groupedKeywords)
    groupedKeywordsRef.current = groupedKeywords

    const handleSectionReorder = useCallback(
        (section: string, items: ProductKeyword[]) => {
            const resequenced = items.map((item, idx) => ({
                ...item,
                keysequence: idx + 1,
            }))
            setSectionReorderMap((prev) => ({
                ...prev,
                [section]: resequenced,
            }))
        },
        []
    )

    const handleSectionSequenceChange = useCallback(
        (section: string, keywordId: string, newSequence: number) => {
            // Use functional updater to read latest sectionReorderMap without
            // depending on it — keeps this callback reference stable across reorders.
            setSectionReorderMap((prev) => {
                const source =
                    prev[section] || groupedKeywordsRef.current[section] || []
                const itemIndex = source.findIndex(
                    (kw) => String(kw.keywordid) === keywordId
                )
                if (itemIndex === -1) return prev

                const clampedSeq = Math.max(
                    1,
                    Math.min(newSequence, source.length)
                )
                const targetIndex = clampedSeq - 1

                const item = source[itemIndex]
                const withoutItem = [...source]
                withoutItem.splice(itemIndex, 1)
                withoutItem.splice(targetIndex, 0, item)

                const resequenced = withoutItem.map((kw, idx) => ({
                    ...kw,
                    keysequence: idx + 1,
                }))

                return { ...prev, [section]: resequenced }
            })
        },
        []
    )

    const hasSectionReorderChanges = useCallback(
        (section: string) => !!sectionReorderMap[section],
        [sectionReorderMap]
    )

    const isSectionSaving = useCallback(
        (section: string) => sectionSavingSet.has(section),
        [sectionSavingSet]
    )

    const resetSectionReorder = useCallback((section: string) => {
        setSectionReorderMap((prev) => {
            const next = { ...prev }
            delete next[section]
            return next
        })
    }, [])

    const saveSectionSequence = useCallback(
        async (section: string) => {
            const reordered = sectionReorderMap[section]
            if (!reordered) return

            setSectionSavingSet((prev) => new Set(prev).add(section))
            try {
                const { regcode } = getSelectedConfig()

                // Build a lookup of original sequences to diff against
                const originalKeywords =
                    groupedKeywordsRef.current[section] || []
                const originalSeqMap = new Map(
                    originalKeywords.map((kw) => [
                        kw.keywordid,
                        kw.keysequence ?? 0,
                    ])
                )

                // Only send keywords whose sequence actually changed
                const sequenceKeywords: ISequenceKeyword[] = reordered
                    .filter(
                        (kw) =>
                            (kw.keysequence ?? 0) !==
                            (originalSeqMap.get(kw.keywordid) ?? 0)
                    )
                    .map((kw) => ({
                        keywordid: kw.keywordid,
                        keyword: kw.keyword,
                        keysequence: kw.keysequence ?? 0,
                    }))

                // Nothing actually changed — skip the API call
                if (sequenceKeywords.length === 0) {
                    resetSectionReorder(section)
                    return
                }

                const payload: IUpsertProductKeywordBatchPayload = {
                    productid: apiFilter.productid,
                    riderid: apiFilter.riderid || null,
                    lob: apiFilter.lob,
                    transactioncode: apiFilter.transactioncode,
                    calcstep: apiFilter.calcstep,
                    sublob: apiFilter.sublob,
                    prodtype: apiFilter.prodtype,
                    companycode: apiFilter.companycode,
                    versionid: apiFilter.versionid,
                    regcode: regcode || '',
                    fieldsToMatch: [''],
                    productkeywords: sequenceKeywords,
                }

                await upsertBatchMutation.mutateAsync(payload)
                toast.success(`Sequence for "${section}" saved successfully`)
                resetSectionReorder(section)
                queryClient.invalidateQueries({
                    queryKey: keywordQueryKeys.all,
                })
            } catch {
                toast.error(
                    `Failed to save sequence for "${section}". Please try again.`
                )
            } finally {
                setSectionSavingSet((prev) => {
                    const next = new Set(prev)
                    next.delete(section)
                    return next
                })
            }
        },
        [
            sectionReorderMap,
            queryClient,
            apiFilter,
            upsertBatchMutation,
            resetSectionReorder,
        ]
    )

    // Grouped data with section reorder applied
    const groupedKeywordsWithReorder = useMemo(() => {
        const result: Record<string, ProductKeyword[]> = {}
        for (const [section, kws] of Object.entries(groupedKeywords)) {
            result[section] = sectionReorderMap[section] || kws
        }
        return result
    }, [groupedKeywords, sectionReorderMap])

    // CSV export
    const handleExportCsv = useCallback(() => {
        const headers = [
            'Keyword',
            'Caption',
            'Section',
            'DataType',
            'Mandatory',
            'Sequence',
            'Editable',
        ]
        const rows = filteredKeywords.map((kw) => [
            kw.keyword,
            kw.keywordcaption,
            kw.keywordsection || '',
            kw.keywordtype || kw.keyworddatatype,
            kw.ismandatory ? 'Yes' : 'No',
            String(kw.keysequence),
            isKeywordEditable(kw) ? 'Yes' : 'No',
        ])

        const csv = [headers, ...rows]
            .map((row) => row.map((c) => `"${c}"`).join(','))
            .join('\n')
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `keywords_${routeState.lob || 'product'}_${routeState.sublob || 'all'}_${Date.now()}.csv`
        link.click()
        URL.revokeObjectURL(url)
    }, [filteredKeywords, routeState.lob, routeState.sublob])

    const clearSelection = useCallback(() => {
        setSelectedKeywordIds(new Set())
    }, [])

    const handleBulkDelete = useCallback(async () => {
        if (selectedKeywordIds.size === 0) return
        setIsBulkDeleting(true)
        try {
            if (isLobFlow) {
                // LOB flow: delete each keyword via DeleteMasterKeyword
                const deletePromises = Array.from(selectedKeywordIds).map(
                    (keywordid) =>
                        keywordService.deleteMasterKeyword({
                            productid: null,
                            riderid: null,
                            lob: apiFilter.lob || null,
                            sublob: apiFilter.sublob || null,
                            transactioncode: apiFilter.transactioncode,
                            calcstep: apiFilter.calcstep,
                            versionid: null,
                            fieldsToMatch: [null],
                            prodtype: null,
                            companycode: apiFilter.companycode,
                            keywordid: Number(keywordid),
                        })
                )
                await Promise.all(deletePromises)
            } else {
                await deleteMutation.mutateAsync({
                    productid: apiFilter.productid
                        ? Number(apiFilter.productid)
                        : null,
                    transactioncode: apiFilter.transactioncode,
                    sublob: apiFilter.sublob || null,
                    lob: apiFilter.lob || null,
                    calcstep: apiFilter.calcstep,
                    keywordidslist: Array.from(selectedKeywordIds),
                })
            }
            toast.success(
                `${selectedKeywordIds.size} keyword(s) deleted successfully`
            )
            clearSelection()
            queryClient.invalidateQueries({ queryKey: keywordQueryKeys.all })
        } catch {
            toast.error('Failed to delete selected keywords. Please try again.')
        } finally {
            setIsBulkDeleting(false)
        }
    }, [
        selectedKeywordIds,
        apiFilter,
        deleteMutation,
        clearSelection,
        queryClient,
        isLobFlow,
    ])

    const handlePageChange = useCallback(
        (page: number, newPageSize?: number) => {
            setCurrentPage(page)
            if (newPageSize && newPageSize !== pageSize) {
                setPageSize(newPageSize)
                setCurrentPage(1)
            }
        },
        [pageSize]
    )

    const handleDeleteAll = useCallback(async () => {
        const allEditableIds = filteredKeywords
            .filter((kw) => isKeywordEditable(kw))
            .map((kw) => String(kw.keywordid))
        if (allEditableIds.length === 0) return
        setIsBulkDeleting(true)
        try {
            if (isLobFlow) {
                const deletePromises = allEditableIds.map((keywordid) =>
                    keywordService.deleteMasterKeyword({
                        productid: null,
                        riderid: null,
                        lob: apiFilter.lob || null,
                        sublob: apiFilter.sublob || null,
                        transactioncode: apiFilter.transactioncode,
                        calcstep: apiFilter.calcstep,
                        versionid: null,
                        fieldsToMatch: [null],
                        prodtype: null,
                        companycode: apiFilter.companycode,
                        keywordid: Number(keywordid),
                    })
                )
                await Promise.all(deletePromises)
            } else {
                await deleteMutation.mutateAsync({
                    productid: apiFilter.productid
                        ? Number(apiFilter.productid)
                        : null,
                    transactioncode: apiFilter.transactioncode,
                    sublob: apiFilter.sublob || null,
                    lob: apiFilter.lob || null,
                    calcstep: apiFilter.calcstep,
                    keywordidslist: allEditableIds,
                })
            }
            toast.success(
                `${allEditableIds.length} keyword(s) deleted successfully`
            )
            clearSelection()
            queryClient.invalidateQueries({ queryKey: keywordQueryKeys.all })
        } catch {
            toast.error('Failed to delete all keywords. Please try again.')
        } finally {
            setIsBulkDeleting(false)
            setIsDeleteAllConfirmOpen(false)
        }
    }, [
        filteredKeywords,
        isKeywordEditable,
        apiFilter,
        deleteMutation,
        clearSelection,
        queryClient,
        isLobFlow,
    ])

    const getNotEditableMessage = useCallback(
        (kw: ProductKeyword) => {
            return `You cannot change the input as it has not been set for combination | REGCODE : - ${kw.regcode || 'N/A'} | COMPANYCODE : - ${kw.companycode || routeState.companycode || 'N/A'} | LOB : - ${kw.lob || routeState.lob || 'N/A'} | SUBLOB : - ${kw.sublob || routeState.sublob || 'N/A'} | PRODUCTID : - ${kw.productid || 'N/A'} | RIDERID : - ${kw.riderid || 'N/A'} | TRANSACTIONCODE : - ${kw.transactioncode || routeState.transactioncode || 'N/A'} | CALCSTEP : - ${kw.calcstep || routeState.calcstep || 'N/A'}`
        },
        [routeState]
    )

    return {
        routeState,
        isLobFlow,
        keywords: keywordsWithSequence,
        isLoading,
        isFetching,
        hasError,
        searchTerm,
        setSearchTerm: handleSearchChange,
        filteredKeywords,
        stats,
        viewMode,
        setViewMode,
        handleExportCsv,
        groupedKeywords,
        groupedByCoverageCode,
        deletingKeyword,
        setDeletingKeyword,
        isKeywordEditable,
        getNotEditableMessage,
        editabilityFilter,
        setEditabilityFilter: handleEditabilityFilterChange,
        editabilityCounts,

        isAddDrawerOpen,
        openAddDrawer: () => setIsAddDrawerOpen(true),
        closeAddDrawer: () => setIsAddDrawerOpen(false),

        editingKeyword,
        openEditDrawer: (kw: ProductKeyword) => setEditingKeyword(kw),
        closeEditDrawer: () => setEditingKeyword(null),

        viewingKeyword,
        openViewDrawer: (kw: ProductKeyword) => setViewingKeyword(kw),
        closeViewDrawer: () => setViewingKeyword(null),

        apiFilter,

        selectedKeywordIds,
        setSelectedKeywordIds,
        clearSelection,
        handleBulkDelete,
        isBulkDeleting,
        isBulkDeleteConfirmOpen,
        setIsBulkDeleteConfirmOpen,

        // Delete All
        handleDeleteAll,
        isDeleteAllConfirmOpen,
        setIsDeleteAllConfirmOpen,

        // Pagination tracking (mirrors DraggableTable internal state)
        currentPage,
        pageSize,
        handlePageChange,
        paginatedKeywords,

        // Data type filter
        activeDataTypeFilter,
        setActiveDataTypeFilter,

        // Per-section reorder
        groupedKeywordsWithReorder,
        handleSectionReorder,
        handleSectionSequenceChange,
        hasSectionReorderChanges,
        isSectionSaving,
        resetSectionReorder,
        saveSectionSequence,
    }
}

export { useNewKeywordListV1Logic }
