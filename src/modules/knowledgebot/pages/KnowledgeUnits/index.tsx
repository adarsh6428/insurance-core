/**
 * Knowledge Units Page - Mission Control UX
 *
 * Information Architecture:
 * 1. Header - Status indicator showing verification health
 * 2. Primary Zone - Smart filter presets
 * 3. Insight Zone - Total, verified, pending, low confidence
 * 4. Action Zone - Verify selected, bulk import, export
 * 5. Detail Zone - Category breakdown + table
 */
import React, {
    useState,
    useCallback,
    useMemo,
    lazy,
    Suspense,
    useEffect,
} from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { encryptForUrl, decryptFromUrl } from '@/hooks/useSecureUrl'
import { useListingFilters } from '@/hooks'
import {
    BookOpen,
    Plus,
    RefreshCw,
    Edit2,
    Trash2,
    CheckCircle,
    XCircle,
    CheckSquare,
    Square,
    FileText,
    Eye,
    Download,
    ShieldCheck,
    AlertTriangle,
    Clock,
    FileEdit,
    Search,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Table, MobileListCard } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { Tooltip } from '@/components/ui/Tooltip'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import type { FilterField, ListingAction } from '@/components/ui/ListingHeader'
import {
    ErrorBoundary,
    TableSkeleton,
    ConfirmDialog,
    NoKnowledgeUnitsState,
    PageHeader,
    InsightGrid,
    type InsightGridItem,
    type SystemStatus,
} from '@/modules/knowledgebot/components'
import {
    useKnowledgeUnits,
    useDeleteKnowledgeUnit,
    useBulkDeleteKnowledgeUnits,
    useCategories,
} from '@/modules/knowledgebot/hooks'
import { knowledgeService } from '@/modules/knowledgebot/services/knowledgeBotService'
import { SOURCE_COLORS } from '@/modules/knowledgebot/config'
import { toast } from '@/utils/toast'
import type { KnowledgeUnit } from '@/modules/knowledgebot/types'
import type { Column } from '@/components/ui/Table'

const SaveKnowledgeUnit = lazy(() => import('./SaveKnowledgeUnit'))

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

interface KnowledgeUnitsFilters extends Record<string, string> {
    categorycode: string
    sourceType: string
    status: string
    confidenceMin: string
    confidenceMax: string
    dateFrom: string
    dateTo: string
    verifiedOnly: string
}

const KnowledgeUnitsContent: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()

    const {
        filters,
        setFilter,
        setFilters,
        currentPage,
        setCurrentPage,
        pageSize,
        resetAll,
    } = useListingFilters<KnowledgeUnitsFilters>({
        initialFilters: {
            categorycode: '',
            sourceType: '',
            status: '',
            confidenceMin: '0',
            confidenceMax: '100',
            dateFrom: '',
            dateTo: '',
            verifiedOnly: '',
        },
        initialTab: 'all',
        pageSize: 25,
        persist: 'none',
    })

    useEffect(() => {
        const encryptedQuery = searchParams.get('q')
        if (encryptedQuery) {
            decryptFromUrl(encryptedQuery).then((decrypted) => {
                const params = new URLSearchParams(String(decrypted || ''))
                const categoryCode = params.get('categorycode') || ''
                if (categoryCode !== filters.categorycode) {
                    setFilters({ categorycode: categoryCode })
                }
            })
        } else if (filters.categorycode && !encryptedQuery) {
            setFilters({ categorycode: '' })
        }
    }, [searchParams])

    const [quickSearch, setQuickSearch] = useState('')
    const [selectedUnit, setSelectedUnit] = useState<KnowledgeUnit | null>(null)
    const [showModal, setShowModal] = useState(false)
    const [isNewUnit, setIsNewUnit] = useState(false)
    const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
    const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false)
    const [exporting, setExporting] = useState(false)
    const [exportDropdownOpen, setExportDropdownOpen] = useState(false)
    const [regeneratingIds, setRegeneratingIds] = useState<Set<number>>(
        new Set()
    )
    const [verifyingBulk, setVerifyingBulk] = useState(false)

    const {
        data: units = [],
        isLoading,
        isRefetching,
        refetch,
    } = useKnowledgeUnits({
        categorycode: filters.categorycode || undefined,
        page: currentPage,
        pageSize,
    })

    const { data: categories = [] } = useCategories()
    const deleteUnitMutation = useDeleteKnowledgeUnit()
    const bulkDeleteMutation = useBulkDeleteKnowledgeUnits()

    // Client-side filtering
    const filteredUnits = useMemo(() => {
        let result = units.filter((unit) => {
            if (
                filters.sourceType &&
                (unit.sourcetype || 'text') !== filters.sourceType
            )
                return false
            if (
                filters.status === 'NEEDS_REVIEW' &&
                unit.status !== 'DRAFT' &&
                unit.status !== 'PROCESSING'
            )
                return false
            else if (
                filters.status &&
                filters.status !== 'NEEDS_REVIEW' &&
                unit.status !== filters.status
            )
                return false
            const confidence = (unit.confidencescore || 0) * 100
            const minConf = parseInt(filters.confidenceMin) || 0
            const maxConf = parseInt(filters.confidenceMax) || 100
            if (confidence < minConf || confidence > maxConf) return false
            if (
                filters.dateFrom &&
                unit.addeddate &&
                new Date(unit.addeddate) < new Date(filters.dateFrom)
            )
                return false
            if (
                filters.dateTo &&
                unit.addeddate &&
                new Date(unit.addeddate) >
                    new Date(filters.dateTo + 'T23:59:59')
            )
                return false
            if (filters.verifiedOnly === 'true' && unit.status !== 'ACTIVE')
                return false
            return true
        })

        if (quickSearch.trim()) {
            const searchLower = quickSearch.toLowerCase().trim()
            result = result.filter(
                (unit) =>
                    unit.id?.toString().includes(searchLower) ||
                    unit.title?.toLowerCase().includes(searchLower) ||
                    unit.summary?.toLowerCase().includes(searchLower) ||
                    unit.categorycode?.toLowerCase().includes(searchLower) ||
                    unit.sourcetype?.toLowerCase().includes(searchLower)
            )
        }

        return result
    }, [units, filters, quickSearch])

    const hasActiveFilters = useMemo(
        () =>
            filters.sourceType !== '' ||
            filters.status !== '' ||
            (parseInt(filters.confidenceMin) || 0) > 0 ||
            (parseInt(filters.confidenceMax) || 100) < 100 ||
            filters.dateFrom !== '' ||
            filters.dateTo !== '' ||
            filters.verifiedOnly === 'true',
        [filters]
    )

    // Stats for Mission Control
    const stats = useMemo(() => {
        const verified = units.filter((u) => u.status === 'ACTIVE').length
        const pending = units.filter(
            (u) => u.status === 'DRAFT' || u.status === 'PROCESSING'
        ).length
        const lowConfidence = units.filter(
            (u) => (u.confidencescore || 0) < 0.5
        ).length
        const total = units.length
        const verifiedPercent =
            total > 0 ? Math.round((verified / total) * 100) : 0

        // Category breakdown
        const byCategory: Record<string, number> = {}
        units.forEach((u) => {
            const cat = u.categorycode || 'Uncategorized'
            byCategory[cat] = (byCategory[cat] || 0) + 1
        })

        return {
            verified,
            pending,
            lowConfidence,
            total,
            verifiedPercent,
            byCategory,
        }
    }, [units])

    // Verification health status
    const verificationHealth: SystemStatus = useMemo(() => {
        if (stats.lowConfidence > stats.total * 0.1) return 'degraded' // >10% low confidence
        if (stats.pending > stats.verified) return 'degraded' // More pending than verified
        if (stats.verifiedPercent >= 80) return 'healthy'
        return 'degraded'
    }, [stats])

    const healthLabel = useMemo(() => {
        if (stats.verifiedPercent >= 80)
            return t('knowledgehub.units.healthGood', '{{pct}}% verified', {
                pct: stats.verifiedPercent,
            })
        if (stats.lowConfidence > 0)
            return t(
                'knowledgehub.units.healthLowConf',
                '{{count}} need review',
                { count: stats.lowConfidence }
            )
        return t('knowledgehub.units.healthPending', '{{count}} pending', {
            count: stats.pending,
        })
    }, [t, stats])

    // Insight Cards
    const insights: InsightGridItem[] = useMemo(
        () => [
            {
                label: t('knowledgehub.units.totalUnits', 'Total Units'),
                value: stats.total,
                subtext: t(
                    'knowledgehub.units.categoriesCount',
                    '{{count}} categories',
                    { count: Object.keys(stats.byCategory).length }
                ),
                icon: <BookOpen className="w-5 h-5" />,
                status: 'neutral',
            },
            {
                label: t('knowledgehub.units.verified', 'Verified'),
                value: stats.verified,
                subtext: `${stats.verifiedPercent}%`,
                icon: <ShieldCheck className="w-5 h-5" />,
                status: stats.verifiedPercent >= 80 ? 'good' : 'warning',
            },
            {
                label: t('knowledgehub.units.pendingReview', 'Pending Review'),
                value: stats.pending,
                subtext:
                    stats.pending > 0
                        ? t(
                              'knowledgehub.units.awaitingVerification',
                              'Awaiting verification'
                          )
                        : t('knowledgehub.units.allVerified', 'All verified'),
                icon: <Clock className="w-5 h-5" />,
                status: stats.pending > 0 ? 'warning' : 'good',
                onClick:
                    stats.pending > 0
                        ? () => setFilter('status', 'NEEDS_REVIEW')
                        : undefined,
            },
            {
                label: t('knowledgehub.units.lowConfidence', 'Low Confidence'),
                value: stats.lowConfidence,
                subtext:
                    stats.lowConfidence > 0
                        ? t('knowledgehub.units.belowThreshold', 'Below 50%')
                        : t('knowledgehub.units.allGood', 'All good'),
                icon: <AlertTriangle className="w-5 h-5" />,
                status: stats.lowConfidence > 0 ? 'error' : 'good',
                onClick:
                    stats.lowConfidence > 0
                        ? () => {
                              setFilter('confidenceMin', '0')
                              setFilter('confidenceMax', '50')
                          }
                        : undefined,
            },
        ],
        [t, stats, setFilter]
    )

    // Quick filter presets
    const quickFilters = useMemo(
        () => [
            {
                key: 'all',
                label: t('knowledgehub.units.allUnits', 'All Units'),
                onClick: () => resetAll(),
                active: !hasActiveFilters,
            },
            {
                key: 'needsReview',
                label: t('knowledgehub.units.needsReview', 'Needs Review'),
                count: stats.pending,
                onClick: () => {
                    resetAll()
                    setFilter('status', 'NEEDS_REVIEW')
                },
                active: filters.status === 'NEEDS_REVIEW',
            },
            {
                key: 'verified',
                label: t('knowledgehub.units.verifiedOnly', 'Verified'),
                count: stats.verified,
                onClick: () => {
                    resetAll()
                    setFilter('verifiedOnly', 'true')
                },
                active: filters.verifiedOnly === 'true',
            },
            {
                key: 'recent',
                label: t('knowledgehub.units.recentlyAdded', 'Recent'),
                onClick: () => {
                    resetAll()
                    const week = new Date()
                    week.setDate(week.getDate() - 7)
                    setFilter('dateFrom', week.toISOString().split('T')[0])
                },
                active: !!filters.dateFrom,
            },
        ],
        [t, stats, hasActiveFilters, filters, resetAll, setFilter]
    )

    const resetFilters = useCallback(() => {
        resetAll()
        setQuickSearch('')
    }, [resetAll])

    // Export handler
    const handleExport = useCallback(
        async (format: 'json' | 'csv' | 'excel' | 'pdf') => {
            setExportDropdownOpen(false)
            if (format === 'excel' || format === 'pdf') {
                toast.info(
                    t(
                        'common.formatNotSupported',
                        'This format is not yet supported'
                    )
                )
                return
            }
            setExporting(true)
            try {
                const blob = await knowledgeService.exportKnowledgeUnits(
                    format,
                    filters.categorycode || undefined
                )
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = `knowledge-units.${format}`
                document.body.appendChild(a)
                a.click()
                document.body.removeChild(a)
                URL.revokeObjectURL(url)
                toast.success(
                    t(
                        'knowledgehub.units.exportSuccess',
                        'Export downloaded successfully'
                    )
                )
            } catch {
                toast.error(
                    t(
                        'knowledgehub.units.exportFailed',
                        'Failed to export knowledge units'
                    )
                )
            } finally {
                setExporting(false)
            }
        },
        [filters.categorycode, t]
    )

    // Handlers
    const handleRefresh = useCallback(() => refetch(), [refetch])

    const handleView = useCallback(
        async (unit: KnowledgeUnit) => {
            const encryptedId = await encryptForUrl(unit.id)
            navigate(`/knowledgehub/units/${encodeURIComponent(encryptedId)}`)
        },
        [navigate]
    )

    const handleEdit = useCallback((unit: KnowledgeUnit) => {
        setSelectedUnit(unit)
        setIsNewUnit(false)
        setShowModal(true)
    }, [])

    const handleCreate = useCallback(() => {
        setSelectedUnit(null)
        setIsNewUnit(true)
        setShowModal(true)
    }, [])

    const handleSave = useCallback(() => {
        setShowModal(false)
        toast.success(
            isNewUnit
                ? t(
                      'knowledgehub.units.created',
                      'Knowledge unit created successfully'
                  )
                : t(
                      'knowledgehub.units.updated',
                      'Knowledge unit updated successfully'
                  )
        )
        refetch()
    }, [refetch, isNewUnit, t])

    const handleDeleteConfirm = useCallback(async () => {
        if (deleteConfirmId === null) return
        try {
            await deleteUnitMutation.mutateAsync(deleteConfirmId)
            toast.success(
                t(
                    'knowledgehub.units.deleted',
                    'Knowledge unit deleted successfully'
                )
            )
        } catch {
            toast.error(
                t(
                    'knowledgehub.units.deleteFailed',
                    'Failed to delete knowledge unit'
                )
            )
        } finally {
            setDeleteConfirmId(null)
        }
    }, [deleteConfirmId, deleteUnitMutation, t])

    // Bulk operations
    const handleSelectAll = useCallback(() => {
        if (selectedIds.size === filteredUnits.length) setSelectedIds(new Set())
        else setSelectedIds(new Set(filteredUnits.map((u) => u.id)))
    }, [filteredUnits, selectedIds.size])

    const handleSelectUnit = useCallback((id: number) => {
        setSelectedIds((prev) => {
            const newSet = new Set(prev)
            if (newSet.has(id)) newSet.delete(id)
            else newSet.add(id)
            return newSet
        })
    }, [])

    const handleBulkDeleteConfirm = useCallback(async () => {
        if (selectedIds.size === 0) return
        try {
            await bulkDeleteMutation.mutateAsync(Array.from(selectedIds))
            toast.success(
                t(
                    'knowledgehub.units.bulkDeleted',
                    '{{count}} knowledge unit(s) deleted successfully',
                    { count: selectedIds.size }
                )
            )
            setSelectedIds(new Set())
        } catch {
            toast.error(
                t(
                    'knowledgehub.units.bulkDeleteFailed',
                    'Failed to delete some knowledge units'
                )
            )
        } finally {
            setShowBulkDeleteConfirm(false)
        }
    }, [selectedIds, bulkDeleteMutation, t])

    const handleClearSelection = useCallback(
        () => setSelectedIds(new Set()),
        []
    )

    const handleBulkVerify = useCallback(async () => {
        if (selectedIds.size === 0) return
        setVerifyingBulk(true)
        try {
            const selectedUnits = units.filter((u) => selectedIds.has(u.id))
            const CONCURRENCY_LIMIT = 5
            const results: PromiseSettledResult<unknown>[] = []

            for (let i = 0; i < selectedUnits.length; i += CONCURRENCY_LIMIT) {
                const batch = selectedUnits.slice(i, i + CONCURRENCY_LIMIT)
                const batchResults = await Promise.allSettled(
                    batch.map((unit) =>
                        knowledgeService.saveKnowledgeUnit({
                            id: unit.id,
                            title: unit.title,
                            summary: unit.summary,
                            content: unit.content,
                            status: 'verified',
                        })
                    )
                )
                results.push(...batchResults)
            }

            const successCount = results.filter(
                (r) => r.status === 'fulfilled'
            ).length
            const failedCount = results.filter(
                (r) => r.status === 'rejected'
            ).length

            if (failedCount === 0)
                toast.success(
                    t(
                        'knowledgehub.units.bulkVerified',
                        '{{count}} unit(s) verified successfully',
                        { count: successCount }
                    )
                )
            else if (successCount > 0)
                toast.warning(
                    t(
                        'knowledgehub.units.bulkVerifyPartial',
                        '{{success}} verified, {{failed}} failed',
                        { success: successCount, failed: failedCount }
                    )
                )
            else
                toast.error(
                    t(
                        'knowledgehub.units.bulkVerifyFailed',
                        'Failed to verify some units'
                    )
                )

            setSelectedIds(new Set())
            refetch()
        } catch {
            toast.error(
                t(
                    'knowledgehub.units.bulkVerifyFailed',
                    'Failed to verify some units'
                )
            )
        } finally {
            setVerifyingBulk(false)
        }
    }, [selectedIds, units, refetch, t])

    const handleRegenerateEmbedding = useCallback(
        async (unitId: number, title: string) => {
            if (regeneratingIds.has(unitId)) return
            setRegeneratingIds((prev) => new Set(prev).add(unitId))
            try {
                await knowledgeService.regenerateUnitEmbedding(unitId)
                toast.success(
                    t(
                        'knowledgehub.units.embeddingRegenerated',
                        'Embedding regenerated for "{{title}}"',
                        { title }
                    )
                )
            } catch {
                toast.error(
                    t(
                        'knowledgehub.units.embeddingRegenerateFailed',
                        'Failed to regenerate embedding'
                    )
                )
            } finally {
                setRegeneratingIds((prev) => {
                    const next = new Set(prev)
                    next.delete(unitId)
                    return next
                })
            }
        },
        [regeneratingIds, t]
    )

    // Table columns
    const columns: Column<KnowledgeUnit>[] = useMemo(
        () => [
            {
                key: 'select',
                header: (
                    <button
                        onClick={handleSelectAll}
                        aria-label={
                            selectedIds.size === filteredUnits.length
                                ? t('common.deselectAll', 'Deselect all')
                                : t('common.selectAll', 'Select all')
                        }
                        className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    >
                        {selectedIds.size === filteredUnits.length &&
                        filteredUnits.length > 0 ? (
                            <CheckSquare className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                        ) : (
                            <Square className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                        )}
                    </button>
                ),
                render: (item) => (
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            handleSelectUnit(item.id)
                        }}
                        aria-label={
                            selectedIds.has(item.id)
                                ? `${t('common.deselect', 'Deselect')} ${item.title}`
                                : `${t('common.select', 'Select')} ${item.title}`
                        }
                        className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    >
                        {selectedIds.has(item.id) ? (
                            <CheckSquare className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                        ) : (
                            <Square className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                        )}
                    </button>
                ),
            },
            {
                key: 'id',
                header: t('knowledgehub.units.id', 'ID'),
                sortable: true,
                render: (item) => (
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                        {item.id}
                    </span>
                ),
            },
            {
                key: 'title',
                header: t('knowledgehub.units.title', 'Title'),
                sortable: true,
                render: (item) => (
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-primary-50 dark:bg-slate-700">
                            <FileText className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                        </div>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                            {item.title}
                        </span>
                        <Tooltip content={item.status || 'Draft'}>
                            {item.status === 'ACTIVE' ? (
                                <CheckCircle className="w-4 h-4 text-emerald-500" />
                            ) : item.status === 'PROCESSING' ? (
                                <Clock className="w-4 h-4 text-amber-500" />
                            ) : (
                                <FileEdit className="w-4 h-4 text-slate-400" />
                            )}
                        </Tooltip>
                    </div>
                ),
            },
            {
                key: 'summary',
                header: t('knowledgehub.units.summary', 'Summary'),
                render: (item) => (
                    <span className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
                        {item.summary || '-'}
                    </span>
                ),
            },
            {
                key: 'category',
                header: t('knowledgehub.units.category', 'Category'),
                render: (item) => (
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        {item.categorycode || '-'}
                    </span>
                ),
            },
            {
                key: 'sourcetype',
                header: t('knowledgehub.units.source', 'Source'),
                render: (item) => {
                    const source = item.sourcetype || 'text'
                    const colors =
                        SOURCE_COLORS[source.toLowerCase()] ||
                        SOURCE_COLORS.text
                    return (
                        <span
                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors.bg} ${colors.color}`}
                        >
                            {source.charAt(0).toUpperCase() +
                                source.slice(1).toLowerCase()}
                        </span>
                    )
                },
            },
            // TODO: temporarily hidden
            // {
            //   key: 'confidence',
            //   header: t('knowledgehub.units.confidence', 'Confidence'),
            //   render: (item) => {
            //     const confidence = (item.confidencescore || 0) * 100;
            //     return <span className={`text-sm font-medium ${getConfidenceColor(confidence)}`}>{confidence.toFixed(0)}%</span>;
            //   },
            // },
            {
                key: 'actions',
                header: '',
                render: (item) => (
                    <div
                        className="flex items-center justify-end gap-1"
                        role="group"
                        aria-label={t('common.actions', 'Actions')}
                    >
                        <Tooltip content={t('common.view', 'View')}>
                            <button
                                onClick={() => handleView(item)}
                                aria-label={`${t('common.view', 'View')} ${item.title}`}
                                className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            >
                                <Eye className="w-4 h-4" />
                            </button>
                        </Tooltip>
                        <Tooltip content={t('common.edit', 'Edit')}>
                            <button
                                onClick={() => handleEdit(item)}
                                aria-label={`${t('common.edit', 'Edit')} ${item.title}`}
                                className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            >
                                <Edit2 className="w-4 h-4" />
                            </button>
                        </Tooltip>
                        <Tooltip
                            content={t(
                                'knowledgehub.units.regenerateEmbedding',
                                'Regenerate Embedding'
                            )}
                        >
                            <button
                                onClick={() =>
                                    handleRegenerateEmbedding(
                                        item.id,
                                        item.title
                                    )
                                }
                                disabled={regeneratingIds.has(item.id)}
                                aria-label={`${t('knowledgehub.units.regenerateEmbedding', 'Regenerate Embedding')} ${item.title}`}
                                className="p-1.5 text-slate-500 hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-900/30 rounded-lg transition-colors disabled:opacity-50"
                            >
                                <RefreshCw
                                    className={`w-4 h-4 ${regeneratingIds.has(item.id) ? 'animate-spin' : ''}`}
                                />
                            </button>
                        </Tooltip>
                        <Tooltip content={t('common.delete', 'Delete')}>
                            <button
                                onClick={() => setDeleteConfirmId(item.id)}
                                aria-label={`${t('common.delete', 'Delete')} ${item.title}`}
                                className="p-1.5 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [
            handleEdit,
            handleView,
            handleSelectAll,
            handleSelectUnit,
            selectedIds,
            filteredUnits.length,
            t,
            handleRegenerateEmbedding,
            regeneratingIds,
        ]
    )

    const filterFields = useMemo<FilterField[]>(
        () => [
            {
                id: 'categorycode',
                label: t('knowledgehub.units.category', 'Category'),
                type: 'select',
                placeholder: t(
                    'knowledgehub.units.allCategories',
                    'All Categories'
                ),
                options: categories.map((c) => ({
                    value: c.code,
                    label: c.displayname,
                })),
            },
            {
                id: 'sourceType',
                label: t('knowledgehub.units.sourceType', 'Source Type'),
                type: 'select',
                placeholder: t('common.all', 'All'),
                options: [
                    { value: 'text', label: 'Text' },
                    { value: 'document', label: 'Document' },
                    { value: 'audio', label: 'Audio' },
                    { value: 'video', label: 'Video' },
                ],
            },
            {
                id: 'status',
                label: t('knowledgehub.units.status', 'Status'),
                type: 'select',
                placeholder: t('common.all', 'All'),
                options: [
                    { value: 'DRAFT', label: 'Draft' },
                    { value: 'PROCESSING', label: 'Processing' },
                    { value: 'ACTIVE', label: 'Active' },
                ],
            },
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('knowledgehub.units.dateFrom', 'From Date'),
                toLabel: t('knowledgehub.units.dateTo', 'To Date'),
            },
            {
                id: 'verifiedOnly',
                label: t('knowledgehub.units.approvedOnly', 'Approved Only'),
                type: 'select',
                placeholder: t('common.all', 'All'),
                options: [{ value: 'true', label: 'Yes' }],
            },
        ],
        [t, categories]
    )

    const handleFilterChange = useCallback(
        (id: string, value: string) =>
            setFilter(id as keyof KnowledgeUnitsFilters, value),
        [setFilter]
    )

    const displayFilterValues = useMemo(
        () => ({
            categorycode: filters.categorycode,
            sourceType: filters.sourceType,
            status: filters.status,
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo,
            verifiedOnly: filters.verifiedOnly,
        }),
        [filters]
    )

    const actions = useMemo<ListingAction[]>(
        () => [
            {
                key: 'refresh',
                label: t('common.refresh', 'Refresh'),
                icon: (
                    <RefreshCw
                        className={`w-4 h-4 ${isRefetching ? 'animate-spin' : ''}`}
                    />
                ),
                onClick: handleRefresh,
                loading: isRefetching,
            },
            {
                key: 'export',
                label: t('common.export', 'Export'),
                icon: (
                    <Download
                        className={`w-4 h-4 ${exporting ? 'animate-pulse' : ''}`}
                    />
                ),
                onClick: () => setExportDropdownOpen(!exportDropdownOpen),
                hideOnMobile: true,
                render: () => (
                    <div className="relative">
                        <ExportDropdown
                            isOpen={exportDropdownOpen}
                            onToggle={() =>
                                setExportDropdownOpen(!exportDropdownOpen)
                            }
                            onClose={() => setExportDropdownOpen(false)}
                            onExport={handleExport}
                            isExporting={exporting}
                        />
                    </div>
                ),
            },
            {
                key: 'add',
                label: t('knowledgehub.units.addUnit', 'Add Unit'),
                icon: <Plus className="w-4 h-4" />,
                onClick: handleCreate,
                variant: 'secondary',
            },
        ],
        [
            t,
            isRefetching,
            handleRefresh,
            exporting,
            exportDropdownOpen,
            handleExport,
            handleCreate,
        ]
    )

    const mobileCardRender = useCallback(
        ({ item }: { item: KnowledgeUnit }) => {
            const confidence = (item.confidencescore || 0) * 100
            const isVerified = item.status === 'ACTIVE'
            return (
                <MobileListCard
                    id={item.title}
                    typeBadge={
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 capitalize">
                            {item.sourcetype || 'text'}
                        </span>
                    }
                    statusBadge={
                        <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${isVerified ? 'bg-emerald-100 dark:bg-slate-600 text-emerald-700 dark:text-emerald-400' : 'bg-amber-100 dark:bg-slate-600 text-amber-700 dark:text-amber-400'}`}
                        >
                            {isVerified ? (
                                <>
                                    <CheckCircle className="w-3 h-3" />{' '}
                                    {t(
                                        'knowledgehub.units.verified',
                                        'Verified'
                                    )}
                                </>
                            ) : (
                                <>
                                    <XCircle className="w-3 h-3" />{' '}
                                    {t('knowledgehub.units.pending', 'Pending')}
                                </>
                            )}
                        </span>
                    }
                    amount={
                        <span
                            className={`font-medium ${confidence >= 80 ? 'text-emerald-600 dark:text-emerald-400' : confidence >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}
                        >
                            {confidence.toFixed(0)}%
                        </span>
                    }
                    secondaryAmount={
                        item.categorycode ? (
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-primary-100 dark:bg-slate-600 text-primary-700 dark:text-primary-300">
                                {item.categorycode}
                            </span>
                        ) : undefined
                    }
                    onClick={() => handleView(item)}
                />
            )
        },
        [handleView, t]
    )

    return (
        <div
            className="space-y-6"
            role="main"
            aria-label={t(
                'knowledgehub.units.pageTitle',
                'Knowledge Units Management'
            )}
        >
            <Breadcrumb className="mb-2" />

            {/* Header with Status */}
            <PageHeader
                title={t('knowledgehub.units.title', 'Knowledge Units')}
                subtitle={t(
                    'knowledgehub.units.subtitle',
                    'Manage knowledge base entries for the AI assistant'
                )}
                icon={<BookOpen className="w-7 h-7 text-white" />}
                gradient="from-primary-600 via-primary-700 to-indigo-800"
                status={{ type: verificationHealth, label: healthLabel }}
                onRefresh={handleRefresh}
                isRefreshing={isRefetching}
            />

            {/* Insight Zone */}
            <InsightGrid insights={insights} loading={isLoading} />

            {/* Quick Filter Presets */}
            <div className="flex flex-wrap items-center gap-2">
                {quickFilters.map((qf) => (
                    <Button
                        key={qf.key}
                        variant={qf.active ? 'primary' : 'outline'}
                        size="sm"
                        onClick={qf.onClick}
                    >
                        {qf.label}
                        {qf.count !== undefined && qf.count > 0 && (
                            <span
                                className={`ml-1.5 px-1.5 py-0.5 text-xs rounded-full ${qf.active ? 'bg-white/25 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}
                            >
                                {qf.count}
                            </span>
                        )}
                    </Button>
                ))}
            </div>

            {/* Main Content */}
            <div className="space-y-4">
                {/* Search and Advanced Filters */}
                <ListingHeader
                    title=""
                    actions={actions}
                    searchValue={quickSearch}
                    onSearchChange={setQuickSearch}
                    searchPlaceholder={t(
                        'knowledgehub.units.quickSearch',
                        'Search units...'
                    )}
                    filters={filterFields}
                    filterValues={displayFilterValues}
                    onFilterChange={handleFilterChange}
                    onFilterClear={resetFilters}
                    filterMode="sidebar"
                />

                {/* Selection info bar */}
                {selectedIds.size > 0 && (
                    <div
                        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3 px-3 sm:px-5 py-3 bg-linear-to-r from-primary-50 to-primary-100 dark:from-slate-700 dark:to-slate-800 rounded-xl border border-primary-200 dark:border-slate-600"
                        role="status"
                        aria-live="polite"
                    >
                        <div className="flex items-center gap-3">
                            <CheckSquare className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                            <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
                                {t(
                                    'knowledgehub.units.itemsSelected',
                                    '{{count}} item(s) selected',
                                    { count: selectedIds.size }
                                )}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleClearSelection}
                                className="text-primary-600 dark:text-primary-400"
                            >
                                {t('common.clearSelection', 'Clear')}
                            </Button>
                            <Button
                                variant="success"
                                size="sm"
                                onClick={handleBulkVerify}
                                disabled={verifyingBulk}
                                icon={
                                    verifyingBulk ? (
                                        <RefreshCw className="animate-spin" />
                                    ) : (
                                        <ShieldCheck />
                                    )
                                }
                            >
                                {verifyingBulk
                                    ? t(
                                          'knowledgehub.units.verifying',
                                          'Verifying...'
                                      )
                                    : t(
                                          'knowledgehub.units.verifySelected',
                                          'Verify'
                                      )}
                            </Button>
                            <Button
                                variant="danger"
                                size="sm"
                                onClick={() => setShowBulkDeleteConfirm(true)}
                                icon={<Trash2 />}
                            >
                                {t('common.delete', 'Delete')}
                            </Button>
                        </div>
                    </div>
                )}

                {/* Table */}
                <Card
                    padding="none"
                    className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 overflow-hidden"
                >
                    {isLoading ? (
                        <TableSkeleton rows={3} columns={5} />
                    ) : filteredUnits.length === 0 ? (
                        hasActiveFilters ? (
                            <div className="p-10 text-center">
                                <Search className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
                                    {t(
                                        'knowledgehub.units.noFilterResults',
                                        'No units match your filters'
                                    )}
                                </p>
                                <Button
                                    variant="link"
                                    size="sm"
                                    onClick={resetFilters}
                                >
                                    {t(
                                        'knowledgehub.units.clearFilters',
                                        'Clear filters'
                                    )}
                                </Button>
                            </div>
                        ) : (
                            <NoKnowledgeUnitsState onAdd={handleCreate} />
                        )
                    ) : (
                        <>
                            <Table
                                columns={columns}
                                data={filteredUnits}
                                keyField="id"
                                emptyMessage={t(
                                    'knowledgehub.units.noUnitsFound',
                                    'No knowledge units found'
                                )}
                                hoverable
                                mobileCardRender={mobileCardRender}
                                aria-label={t(
                                    'knowledgehub.units.tableLabel',
                                    'Knowledge units table'
                                )}
                            />
                            <Pagination
                                currentPage={currentPage}
                                pageSize={pageSize}
                                currentPageItemCount={units.length}
                                onPageChange={setCurrentPage}
                                pageSizeOptions={PAGE_SIZE_OPTIONS}
                                className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50"
                            />
                        </>
                    )}
                </Card>
            </div>

            {/* Modals */}
            {showModal && (
                <Suspense fallback={null}>
                    <SaveKnowledgeUnit
                        unit={selectedUnit}
                        isNew={isNewUnit}
                        categories={categories}
                        onClose={() => setShowModal(false)}
                        onSave={handleSave}
                    />
                </Suspense>
            )}

            <ConfirmDialog
                isOpen={deleteConfirmId !== null}
                onClose={() => setDeleteConfirmId(null)}
                onConfirm={handleDeleteConfirm}
                title={t(
                    'knowledgehub.units.deleteTitle',
                    'Delete Knowledge Unit'
                )}
                description={t(
                    'knowledgehub.units.deleteDescription',
                    'Are you sure you want to delete this knowledge unit? This action cannot be undone.'
                )}
                confirmLabel={t('common.delete', 'Delete')}
                variant="danger"
                isLoading={deleteUnitMutation.isPending}
            />

            <ConfirmDialog
                isOpen={showBulkDeleteConfirm}
                onClose={() => setShowBulkDeleteConfirm(false)}
                onConfirm={handleBulkDeleteConfirm}
                title={t(
                    'knowledgehub.units.bulkDeleteTitle',
                    'Delete {{count}} Knowledge Unit(s)',
                    { count: selectedIds.size }
                )}
                description={t(
                    'knowledgehub.units.bulkDeleteDescription',
                    'Are you sure you want to delete {{count}} selected knowledge unit(s)? This action cannot be undone.',
                    { count: selectedIds.size }
                )}
                confirmLabel={t(
                    'knowledgehub.units.deleteItems',
                    'Delete {{count}} Item(s)',
                    { count: selectedIds.size }
                )}
                variant="danger"
                isLoading={bulkDeleteMutation.isPending}
            />
        </div>
    )
}

export const KnowledgeUnits: React.FC = () => (
    <ErrorBoundary>
        <KnowledgeUnitsContent />
    </ErrorBoundary>
)

export default KnowledgeUnits
