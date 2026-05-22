import React, { useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { Users, Download, UserCheck, User, Baby, Heart } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'

import { useMemberCensus } from './hooks/useMemberCensus'
import { MemberCensusFilters } from './components/MemberCensusFilters'
import { MemberCensusTable } from './components/MemberCensusTable'

// ============================================================================
// Skeleton
// ============================================================================

const MemberCensusSkeleton: React.FC = () => (
    <div
        className="space-y-5 p-6 animate-pulse"
        aria-busy="true"
        aria-label="Loading member census"
    >
        {/* Header skeleton */}
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-slate-200 dark:bg-slate-700" />
                <div className="space-y-1.5">
                    <div className="h-4 w-32 rounded-full bg-slate-200 dark:bg-slate-700" />
                    <div className="h-3 w-48 rounded-full bg-slate-100 dark:bg-slate-800" />
                </div>
            </div>
            <div className="h-8 w-24 rounded-lg bg-slate-100 dark:bg-slate-800" />
        </div>
        {/* Summary cards skeleton */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
                <div
                    key={i}
                    className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800"
                >
                    <div className="h-4 w-4 rounded-full bg-slate-200 dark:bg-slate-700" />
                    <div className="space-y-1">
                        <div className="h-2.5 w-16 rounded-full bg-slate-100 dark:bg-slate-700" />
                        <div className="h-3.5 w-8 rounded-full bg-slate-200 dark:bg-slate-600" />
                    </div>
                </div>
            ))}
        </div>
        {/* Table skeleton */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
            <div className="flex gap-4 border-b border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-700/50">
                {[80, 120, 90, 90, 40, 60, 80, 70].map((w, i) => (
                    <div
                        key={i}
                        className="h-3 rounded-full bg-slate-200 dark:bg-slate-600"
                        style={{ width: w }}
                    />
                ))}
            </div>
            {Array.from({ length: 8 }).map((_, rowIdx) => (
                <div
                    key={rowIdx}
                    className="flex gap-4 border-b border-slate-50 px-4 py-3 last:border-0 dark:border-slate-700/60"
                >
                    {[80, 120, 90, 90, 40, 60, 80, 70].map((w, colIdx) => (
                        <div
                            key={colIdx}
                            className="h-3 rounded-full bg-slate-100 dark:bg-slate-700"
                            style={{ width: w }}
                        />
                    ))}
                </div>
            ))}
        </div>
    </div>
)

// ============================================================================
// Summary icon mapping
// ============================================================================

const RELATIONSHIP_SUMMARY_CONFIG: Array<{
    key: 'employees' | 'spouses' | 'children' | 'parents'
    icon: React.ReactNode
    labelKey: string
    labelFallback: string
}> = [
    {
        key: 'employees',
        icon: (
            <UserCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        ),
        labelKey: 'ghi.hrPortal.employees',
        labelFallback: 'Employees',
    },
    {
        key: 'spouses',
        icon: <Heart className="h-4 w-4 text-pink-600 dark:text-pink-400" />,
        labelKey: 'ghi.hrPortal.spouses',
        labelFallback: 'Spouses',
    },
    {
        key: 'children',
        icon: <Baby className="h-4 w-4 text-amber-600 dark:text-amber-400" />,
        labelKey: 'ghi.hrPortal.children',
        labelFallback: 'Children',
    },
    {
        key: 'parents',
        icon: <User className="h-4 w-4 text-violet-600 dark:text-violet-400" />,
        labelKey: 'ghi.hrPortal.parents',
        labelFallback: 'Parents',
    },
]

// ============================================================================
// Component
// ============================================================================

export const MemberCensusPage: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()

    const {
        filteredMembers,
        filters,
        setFilters,
        summary,
        isLoading,
        error,
        relationshipOptions,
        page,
        setPage,
        totalPages,
    } = useMemberCensus(groupId)

    // ---- Export ----
    const handleExport = useCallback(() => {
        logger.info('MemberCensusPage', 'Excel export requested')
        toast.info(
            t(
                'ghi.hrPortal.exportComingSoon',
                'Excel export will be available soon.'
            )
        )
    }, [t])

    // ---- Loading ----
    if (isLoading) {
        return <MemberCensusSkeleton />
    }

    return (
        <div className="space-y-5 p-6">
            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400">
                    {error}
                </div>
            )}

            {/* ---- Header ---- */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/30">
                        <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t('ghi.hrPortal.memberCensus', 'Member Census')}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {summary.total}{' '}
                            {t('ghi.hrPortal.totalMembers', 'total members')} |{' '}
                            {summary.active}{' '}
                            {t('ghi.hrPortal.active', 'active')}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleExport}
                    className={
                        'flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 ' +
                        'text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 ' +
                        'dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700'
                    }
                >
                    <Download className="h-3.5 w-3.5" />
                    {t('ghi.hrPortal.exportExcel', 'Export Excel')}
                </button>
            </div>

            {/* ---- Summary cards ---- */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {RELATIONSHIP_SUMMARY_CONFIG.map((item) => (
                    <div
                        key={item.key}
                        className={
                            'flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 ' +
                            'dark:border-slate-700 dark:bg-slate-800'
                        }
                    >
                        {item.icon}
                        <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t(item.labelKey, item.labelFallback)}
                            </p>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {summary[item.key]}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* ---- Search & Filters ---- */}
            <MemberCensusFilters
                filters={filters}
                relationshipOptions={relationshipOptions}
                onFilterChange={setFilters}
            />

            {/* ---- Table ---- */}
            <MemberCensusTable
                members={filteredMembers}
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
            />
        </div>
    )
}
