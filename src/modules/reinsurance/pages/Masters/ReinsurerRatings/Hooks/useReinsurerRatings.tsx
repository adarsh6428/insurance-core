import { useState, useCallback, useEffect, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import { getTodayApiFormat } from '@/constants/date'
import {
    ratingAuthorityService,
    ratingMasterService,
    reinsurerRatingService,
    reinsurerService,
} from '@/services/reinsurance'
import type {
    LookupOption,
    PaginatedResponse,
    ReinsurerRating,
} from '@/types/reinsurance'
import type { Column, FilterGroup } from '../../../shared'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'

interface RatingFormData {
    id?: string
    reinsurerCode: string
    ratingCode: string
    agencyCode: string
    effectiveFrom: string
    effectiveTo: string
    remarks: string
}

const initialFormData: RatingFormData = {
    reinsurerCode: '',
    ratingCode: '',
    agencyCode: '',
    effectiveFrom: getTodayApiFormat(),
    effectiveTo: '',
    remarks: '',
}

const EMPTY_DATA: PaginatedResponse<ReinsurerRating> = {
    data: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
}

export const useReinsurerRatings = () => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    // Filter states
    const [reinsurerFilter, setReinsurerFilter] = useState<string>('')
    const [agencyFilter, setAgencyFilter] = useState<string>('')
    const [statusFilter, setStatusFilter] = useState<string>('')

    // Filter change handlers that reset page to 1
    const handleReinsurerFilterChange = useCallback((value: string) => {
        setReinsurerFilter(value)
        setPage(1)
    }, [])

    const handleAgencyFilterChange = useCallback((value: string) => {
        setAgencyFilter(value)
        setPage(1)
    }, [])

    const handleStatusFilterChange = useCallback((value: string) => {
        setStatusFilter(value)
        setPage(1)
    }, [])

    // Modal state
    const [showModal, setShowModal] = useState(false)
    const [editingRating, setEditingRating] = useState<ReinsurerRating | null>(
        null
    )
    const [viewingRating, setViewingRating] = useState<ReinsurerRating | null>(
        null
    )
    const [formData, setFormData] = useState<RatingFormData>(initialFormData)
    const [agencies, setAgencies] = useState<LookupOption[]>([])
    const [reinsurers, setReinsurers] = useState<LookupOption[]>([])
    const [ratingCodes, setRatingCodes] = useState<LookupOption[]>([])
    const [isLoadingRatings, setIsLoadingRatings] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})

    // Load lookups for dropdowns
    useEffect(() => {
        const loadLookups = async () => {
            try {
                const [agencyResult, reinsurerResult] = await Promise.all([
                    ratingAuthorityService.lookup(),
                    reinsurerService.lookup(),
                ])
                setAgencies(agencyResult)
                setReinsurers(reinsurerResult)
            } catch (error) {
                console.error('Failed to load lookups:', error)
            }
        }
        loadLookups()
    }, [])

    // Load rating codes when agency changes
    useEffect(() => {
        const loadRatingCodes = async () => {
            if (!formData.agencyCode) {
                setRatingCodes([])
                return
            }
            setIsLoadingRatings(true)
            try {
                const codes = await ratingMasterService.lookup(
                    formData.agencyCode
                )
                setRatingCodes(codes)
            } catch (error) {
                console.error('Failed to load rating codes:', error)
                setRatingCodes([])
            } finally {
                setIsLoadingRatings(false)
            }
        }
        loadRatingCodes()
    }, [formData.agencyCode])

    // Helper to check if a rating is expired (effectiveTo date is in the past)
    const isRatingExpired = useCallback(
        (effectiveTo: string | undefined | null): boolean => {
            if (!effectiveTo) return false // No end date means current
            const today = new Date()
            today.setHours(0, 0, 0, 0)
            const endDate = new Date(effectiveTo)
            endDate.setHours(0, 0, 0, 0)
            return endDate < today
        },
        []
    )

    // Check if any filter is active
    const hasActiveFilters = !!(reinsurerFilter || agencyFilter || statusFilter)

    // List query with client-side filters via select
    // When filters are active, fetch all data and do client-side pagination
    const {
        data = EMPTY_DATA,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: [
            ...queryKeys.reinsurance.reinsurerRatings.list({
                page: hasActiveFilters ? 1 : page,
                pageSize: hasActiveFilters ? 10000 : pageSize, // Fetch all when filtering
                searchTerm,
            }),
            { reinsurerFilter, agencyFilter, statusFilter, page, pageSize },
        ],
        queryFn: () =>
            reinsurerRatingService.list({
                page: hasActiveFilters ? 1 : page,
                pageSize: hasActiveFilters ? 10000 : pageSize, // Fetch all when filtering
                searchTerm,
            }),
        select: (result) => {
            let filtered = result.data

            // Filter by reinsurer
            if (reinsurerFilter) {
                filtered = filtered.filter(
                    (r) => r.reinsurerCode === reinsurerFilter
                )
            }

            // Filter by agency
            if (agencyFilter) {
                filtered = filtered.filter((r) => r.agencyCode === agencyFilter)
            }

            // Filter by status (current/expired)
            // Current: no effectiveTo OR effectiveTo is today or in the future
            // Expired: effectiveTo is in the past
            if (statusFilter === 'current') {
                filtered = filtered.filter(
                    (r) => !isRatingExpired(r.effectiveTo)
                )
            } else if (statusFilter === 'expired') {
                filtered = filtered.filter((r) =>
                    isRatingExpired(r.effectiveTo)
                )
            }

            // If no filters active, return as-is (server already paginated)
            if (!hasActiveFilters) {
                return result
            }

            // Client-side pagination when filters are active
            const totalFiltered = filtered.length
            const startIndex = (page - 1) * pageSize
            const endIndex = startIndex + pageSize
            const paginatedData = filtered.slice(startIndex, endIndex)

            return {
                data: paginatedData,
                total: totalFiltered,
                page,
                pageSize,
                totalPages: Math.ceil(totalFiltered / pageSize),
            }
        },
        ...CACHE_TIMES.STATIC,
    })

    const invalidate = useCallback(
        () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.reinsurance.reinsurerRatings.all,
            }),
        [queryClient]
    )

    // Open view modal
    const openViewModal = (rating: ReinsurerRating) => {
        setViewingRating(rating)
    }

    const closeViewModal = () => {
        setViewingRating(null)
    }

    // Open modal for add/edit
    const openModal = (rating?: ReinsurerRating) => {
        if (rating) {
            setEditingRating(rating)
            setFormData({
                id: rating.id,
                reinsurerCode: rating.reinsurerCode,
                ratingCode: rating.ratingCode,
                agencyCode: rating.agencyCode,
                effectiveFrom: rating.effectiveFrom,
                effectiveTo: rating.effectiveTo || '',
                remarks: rating.remarks || '',
            })
        } else {
            setEditingRating(null)
            setFormData(initialFormData)
        }
        setFormErrors({})
        setShowModal(true)
    }

    const closeModal = () => {
        setShowModal(false)
        setEditingRating(null)
        setFormData(initialFormData)
        setRatingCodes([])
        setFormErrors({})
    }

    // Handle agency change - reset rating code
    const handleAgencyChange = (agencyCode: string) => {
        setFormData({
            ...formData,
            agencyCode,
            ratingCode: '', // Reset rating code when agency changes
        })
    }

    // Validate form
    const validateForm = (): boolean => {
        const errors: Record<string, string> = {}
        if (!formData.reinsurerCode)
            errors.reinsurerCode = 'Reinsurer is required'
        if (!formData.ratingCode) errors.ratingCode = 'Rating code is required'
        if (!formData.agencyCode)
            errors.agencyCode = 'Rating agency is required'
        if (!formData.effectiveFrom)
            errors.effectiveFrom = 'Effective from date is required'
        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }

    // Save rating
    const handleSave = async () => {
        if (!validateForm()) return
        setIsSaving(true)
        try {
            const selectedReinsurer = reinsurers.find(
                (r) => r.value === formData.reinsurerCode
            )
            const selectedAgency = agencies.find(
                (a) => a.value === formData.agencyCode
            )

            const ratingData = {
                reinsurerCode: formData.reinsurerCode,
                reinsurerName:
                    selectedReinsurer?.label || formData.reinsurerCode,
                ratingCode: formData.ratingCode,
                agencyCode: formData.agencyCode,
                agencyName: selectedAgency?.label || formData.agencyCode,
                effectiveFrom: formData.effectiveFrom,
                effectiveTo: formData.effectiveTo || undefined,
                remarks: formData.remarks || undefined,
            }

            if (editingRating) {
                await reinsurerRatingService.update(
                    editingRating.id,
                    ratingData
                )
            } else {
                await reinsurerRatingService.create(
                    ratingData as Omit<ReinsurerRating, 'id'>
                )
            }

            closeModal()
            invalidate()
        } catch (error) {
            console.error('Failed to save credit history:', error)
            alert('Failed to save credit history. Please try again.')
        } finally {
            setIsSaving(false)
        }
    }

    // Handle delete
    const handleDelete = async (item: ReinsurerRating) => {
        if (
            confirm(
                `Are you sure you want to delete rating ${item.ratingCode} for ${item.reinsurerName || item.reinsurerCode}?`
            )
        ) {
            try {
                await reinsurerRatingService.delete(item.id)
                invalidate()
            } catch (error) {
                console.error('Failed to delete credit history:', error)
                alert('Failed to delete credit history. Please try again.')
            }
        }
    }

    // Format date for display
    const formatDate = (dateStr?: string) => {
        if (!dateStr) return '-'
        try {
            return new Date(dateStr).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            })
        } catch {
            return dateStr
        }
    }

    // Helper function to get reinsurer name from lookup if not in API response
    const getReinsurerName = (item: ReinsurerRating): string => {
        if (item.reinsurerName && item.reinsurerName !== item.reinsurerCode) {
            return item.reinsurerName
        }
        const lookup = reinsurers.find((r) => r.value === item.reinsurerCode)
        return lookup?.label || item.reinsurerCode
    }

    // Helper function to get agency name from lookup if not in API response
    const getAgencyName = (item: ReinsurerRating): string => {
        if (item.agencyName && item.agencyName !== item.agencyCode) {
            return item.agencyName
        }
        const lookup = agencies.find((a) => a.value === item.agencyCode)
        return lookup?.label || item.agencyCode
    }

    const columns: Column<ReinsurerRating>[] = [
        {
            key: 'reinsurerCode',
            header: t('reinsurance.tables.headers.reinsurer', 'Reinsurer'),
            sortable: true,
            render: (item) => (
                <div>
                    <p className="text-xs font-medium text-gray-900 dark:text-white">
                        {getReinsurerName(item)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {item.reinsurerCode}
                    </p>
                </div>
            ),
        },
        {
            key: 'ratingCode',
            header: t('reinsurance.tables.headers.rating', 'Rating'),
            width: '100px',
            sortable: true,
            render: (item) => (
                <span className="inline-flex items-center px-2 py-0.5 text-xs font-bold bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-md">
                    {item.ratingCode}
                </span>
            ),
        },
        {
            key: 'agencyCode',
            header: t(
                'reinsurance.tables.headers.ratingAgency',
                'Rating Agency'
            ),
            render: (item) => (
                <div>
                    <p className="text-xs text-gray-900 dark:text-white">
                        {getAgencyName(item)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {item.agencyCode}
                    </p>
                </div>
            ),
        },
        {
            key: 'effectiveFrom',
            header: t(
                'reinsurance.tables.headers.effectiveFrom',
                'Effective From'
            ),
            width: '130px',
            sortable: true,
            render: (item) => (
                <span className="text-xs text-gray-700 dark:text-gray-300">
                    {formatDate(item.effectiveFrom)}
                </span>
            ),
        },
        {
            key: 'effectiveTo',
            header: t('reinsurance.tables.headers.effectiveTo', 'Effective To'),
            width: '130px',
            render: (item) => (
                <span
                    className={`text-xs ${item.effectiveTo ? 'text-gray-700 dark:text-gray-300' : 'text-emerald-600 dark:text-emerald-400 font-medium'}`}
                >
                    {item.effectiveTo
                        ? formatDate(item.effectiveTo)
                        : t(
                              'reinsurance.pages.accountingYears.current',
                              'Current'
                          )}
                </span>
            ),
        },
        {
            key: 'remarks',
            header: t('common.remarks', 'Remarks'),
            render: (item) => (
                <span className="text-xs text-gray-600 dark:text-gray-400 truncate max-w-[200px] block">
                    {item.remarks || '-'}
                </span>
            ),
        },
    ]

    // Build filter groups for modal
    const filterGroups: FilterGroup[] = useMemo(
        () => [
            {
                key: 'reinsurer',
                label: t('reinsurance.tables.headers.reinsurer', 'Reinsurer'),
                options: reinsurers.map((r) => ({
                    label: r.label,
                    value: r.value,
                })),
                value: reinsurerFilter,
                onChange: handleReinsurerFilterChange,
                placeholder: t(
                    'reinsurance.pages.reinsurerRatings.selectReinsurer',
                    'Select Reinsurer'
                ),
            },
            {
                key: 'agency',
                label: t(
                    'reinsurance.tables.headers.ratingAgency',
                    'Rating Agency'
                ),
                options: agencies
                    .filter((a) => a.active)
                    .map((a) => ({
                        label: a.label,
                        value: a.value,
                    })),
                value: agencyFilter,
                onChange: handleAgencyFilterChange,
                placeholder: t(
                    'reinsurance.pages.reinsurerRatings.selectRatingAgency',
                    'Select Rating Agency'
                ),
            },
            {
                key: 'status',
                label: t('reinsurance.tables.headers.status', 'Status'),
                options: [
                    {
                        label: t(
                            'reinsurance.pages.reinsurerRatings.currentRatings',
                            'Current Ratings'
                        ),
                        value: 'current',
                    },
                    {
                        label: t(
                            'reinsurance.pages.reinsurerRatings.expiredRatings',
                            'Expired Ratings'
                        ),
                        value: 'expired',
                    },
                ],
                value: statusFilter,
                onChange: handleStatusFilterChange,
                placeholder: t(
                    'reinsurance.pages.reinsurerRatings.selectStatus',
                    'Select Status'
                ),
            },
        ],
        [
            t,
            reinsurers,
            agencies,
            reinsurerFilter,
            agencyFilter,
            statusFilter,
            handleReinsurerFilterChange,
            handleAgencyFilterChange,
            handleStatusFilterChange,
        ]
    )

    return {
        t,
        data,
        page,
        setPage,
        columns,
        pageSize,
        agencies,
        loadData: refetch,
        isSaving,
        formData,
        isLoading,
        openModal,
        showModal,
        handleSave,
        formErrors,
        closeModal,
        reinsurers,
        searchTerm,
        setFormData,
        ratingCodes,
        setPageSize,
        handleDelete,
        editingRating,
        setSearchTerm,
        filterGroups,
        isLoadingRatings,
        handleAgencyChange,
        viewingRating,
        openViewModal,
        closeViewModal,
        formatDate,
        getReinsurerName,
        getAgencyName,
    }
}
