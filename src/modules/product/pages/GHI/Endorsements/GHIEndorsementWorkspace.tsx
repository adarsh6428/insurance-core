import React, { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Plus, FileText, Filter } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { useGHIEndorsement } from './hooks/useGHIEndorsement'
import { EndorsementRow } from './components/EndorsementRow'
import type {
    GHIEndorsementStatus,
    GHIEndorsementType,
} from '../types/ghiEndorsement.types'

const STATUS_OPTION_KEYS: Array<{
    value: GHIEndorsementStatus | ''
    labelKey: string
    labelFallback: string
}> = [
    {
        value: '',
        labelKey: 'ghi.endorsement.allStatuses',
        labelFallback: 'All Statuses',
    },
    {
        value: 'DRAFT',
        labelKey: 'ghi.endorsement.status.draft',
        labelFallback: 'Draft',
    },
    {
        value: 'SUBMITTED',
        labelKey: 'ghi.endorsement.status.submitted',
        labelFallback: 'Submitted',
    },
    {
        value: 'PENDING_UW',
        labelKey: 'ghi.endorsement.status.pendingUw',
        labelFallback: 'Pending UW',
    },
    {
        value: 'APPROVED',
        labelKey: 'ghi.endorsement.status.approved',
        labelFallback: 'Approved',
    },
    {
        value: 'REJECTED',
        labelKey: 'ghi.endorsement.status.rejected',
        labelFallback: 'Rejected',
    },
    {
        value: 'PROCESSED',
        labelKey: 'ghi.endorsement.status.processed',
        labelFallback: 'Processed',
    },
    {
        value: 'CANCELLED',
        labelKey: 'ghi.endorsement.status.cancelled',
        labelFallback: 'Cancelled',
    },
]

const TYPE_OPTION_KEYS: Array<{
    value: GHIEndorsementType | ''
    labelKey: string
    labelFallback: string
}> = [
    {
        value: '',
        labelKey: 'ghi.endorsement.allTypes',
        labelFallback: 'All Types',
    },
    {
        value: 'ADDITION',
        labelKey: 'ghi.endorsement.type.addition',
        labelFallback: 'Member Addition',
    },
    {
        value: 'DELETION',
        labelKey: 'ghi.endorsement.type.deletion',
        labelFallback: 'Member Deletion',
    },
    {
        value: 'SI_CHANGE',
        labelKey: 'ghi.endorsement.type.siChange',
        labelFallback: 'SI Change',
    },
    {
        value: 'PLAN_CHANGE',
        labelKey: 'ghi.endorsement.type.planChange',
        labelFallback: 'Plan Change',
    },
    {
        value: 'COVERAGE_CHANGE',
        labelKey: 'ghi.endorsement.type.coverageChange',
        labelFallback: 'Coverage Change',
    },
    {
        value: 'CORRECTION',
        labelKey: 'ghi.endorsement.type.correction',
        labelFallback: 'Detail Correction',
    },
]

const EmptyState: React.FC<{ onCreateClick: () => void }> = ({
    onCreateClick,
}) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col items-center justify-center py-16">
            <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
            <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {t('endorsement.noEndorsements', 'No Endorsements')}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                {t(
                    'endorsement.noEndorsementsDesc',
                    'Create a new endorsement to add, remove, or modify members.'
                )}
            </p>
            <button
                type="button"
                onClick={onCreateClick}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors"
            >
                <Plus className="w-4 h-4" />
                {t('endorsement.newEndorsement', 'New Endorsement')}
            </button>
        </div>
    )
}

export const GHIEndorsementWorkspace: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()
    const navigate = useNavigate()
    const {
        isLoading,
        filters,
        filteredEndorsements,
        loadEndorsements,
        setFilters,
    } = useGHIEndorsement()

    useEffect(() => {
        loadEndorsements(groupId || '')
    }, [groupId, loadEndorsements])

    const handleNavigateToCreate = () => {
        navigate(`/product/ghi/endorsement/new/${groupId || 'new'}`)
    }

    const handleNavigateToDetail = (endorsementId: string) => {
        navigate(`/product/ghi/endorsement/${endorsementId}`)
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                        {t(
                            'endorsement.workspace.title',
                            'Endorsement Workspace'
                        )}
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {t(
                            'endorsement.workspace.subtitle',
                            'Manage mid-term policy changes for the group'
                        )}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleNavigateToCreate}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors shadow-sm"
                >
                    <Plus className="w-4 h-4" />
                    {t('endorsement.newEndorsement', 'New Endorsement')}
                </button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
                <Filter className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                <select
                    value={filters.status}
                    onChange={(e) =>
                        setFilters({
                            status: e.target.value as GHIEndorsementStatus | '',
                        })
                    }
                    className="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm py-1.5 px-3 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                    {STATUS_OPTION_KEYS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {t(opt.labelKey, opt.labelFallback)}
                        </option>
                    ))}
                </select>
                <select
                    value={filters.type}
                    onChange={(e) =>
                        setFilters({
                            type: e.target.value as GHIEndorsementType | '',
                        })
                    }
                    className="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm py-1.5 px-3 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                    {TYPE_OPTION_KEYS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {t(opt.labelKey, opt.labelFallback)}
                        </option>
                    ))}
                </select>
                {(filters.status || filters.type) && (
                    <button
                        type="button"
                        onClick={() => setFilters({ status: '', type: '' })}
                        className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                    >
                        {t('common.clearFilters', 'Clear filters')}
                    </button>
                )}
            </div>

            {/* Content */}
            {isLoading ? (
                <SectionLoader size="md" padding="lg" />
            ) : filteredEndorsements.length === 0 ? (
                <EmptyState onCreateClick={handleNavigateToCreate} />
            ) : (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50">
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t('endorsement.column.id', 'ID')}
                                    </th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t('endorsement.column.type', 'Type')}
                                    </th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t(
                                            'endorsement.column.effectiveDate',
                                            'Effective Date'
                                        )}
                                    </th>
                                    <th className="text-center py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t(
                                            'endorsement.column.members',
                                            'Members'
                                        )}
                                    </th>
                                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t(
                                            'endorsement.column.status',
                                            'Status'
                                        )}
                                    </th>
                                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t(
                                            'endorsement.column.premiumImpact',
                                            'Premium Impact'
                                        )}
                                    </th>
                                    <th className="text-center py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t(
                                            'endorsement.column.actions',
                                            'Actions'
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                                {filteredEndorsements.map((endorsement) => (
                                    <EndorsementRow
                                        key={endorsement.endorsementId}
                                        endorsement={endorsement}
                                        onView={handleNavigateToDetail}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}
