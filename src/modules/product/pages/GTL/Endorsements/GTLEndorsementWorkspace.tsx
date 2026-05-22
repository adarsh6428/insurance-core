/**
 * GTLEndorsementWorkspace - Lists all endorsements for a GTL policy
 * Features: filter by status/type, endorsement table, empty state, create button
 */
import { Plus, FileText, Filter } from 'lucide-react'
import React, { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

import type { GTLEndorsementType } from '../types/gtl.types'

import { EndorsementRow } from './components/EndorsementRow'
import { useGTLEndorsement } from './hooks/useGTLEndorsement'
import type { GTLEndorsementStatus } from './hooks/useGTLEndorsement'

// ============================================================================
// Filter Options
// ============================================================================

const STATUS_OPTIONS: Array<{
    value: GTLEndorsementStatus | ''
    labelKey: string
    labelFallback: string
}> = [
    {
        value: '',
        labelKey: 'gtl.endorsement.allStatuses',
        labelFallback: 'All Statuses',
    },
    {
        value: 'DRAFT',
        labelKey: 'gtl.endorsement.status.draft',
        labelFallback: 'Draft',
    },
    {
        value: 'SUBMITTED',
        labelKey: 'gtl.endorsement.status.submitted',
        labelFallback: 'Submitted',
    },
    {
        value: 'PENDING_UW',
        labelKey: 'gtl.endorsement.status.pendingUw',
        labelFallback: 'Pending UW',
    },
    {
        value: 'APPROVED',
        labelKey: 'gtl.endorsement.status.approved',
        labelFallback: 'Approved',
    },
    {
        value: 'REJECTED',
        labelKey: 'gtl.endorsement.status.rejected',
        labelFallback: 'Rejected',
    },
    {
        value: 'PROCESSED',
        labelKey: 'gtl.endorsement.status.processed',
        labelFallback: 'Processed',
    },
    {
        value: 'CANCELLED',
        labelKey: 'gtl.endorsement.status.cancelled',
        labelFallback: 'Cancelled',
    },
]

const TYPE_OPTIONS: Array<{
    value: GTLEndorsementType | ''
    labelKey: string
    labelFallback: string
}> = [
    {
        value: '',
        labelKey: 'gtl.endorsement.allTypes',
        labelFallback: 'All Types',
    },
    {
        value: 'MEMBER_ADDITION',
        labelKey: 'gtl.endorsement.type.memberAddition',
        labelFallback: 'Member Addition',
    },
    {
        value: 'MEMBER_DELETION',
        labelKey: 'gtl.endorsement.type.memberDeletion',
        labelFallback: 'Member Deletion',
    },
    {
        value: 'SALARY_REVISION',
        labelKey: 'gtl.endorsement.type.salaryRevision',
        labelFallback: 'Salary Revision',
    },
    {
        value: 'NOMINATION_CHANGE',
        labelKey: 'gtl.endorsement.type.nominationChange',
        labelFallback: 'Nomination Change',
    },
    {
        value: 'SCHEME_CHANGE',
        labelKey: 'gtl.endorsement.type.schemeChange',
        labelFallback: 'Scheme Change',
    },
    {
        value: 'OCCUPATION_RECLASS',
        labelKey: 'gtl.endorsement.type.occupationReclass',
        labelFallback: 'Occupation Reclass',
    },
]

// ============================================================================
// Sub-components
// ============================================================================

const EmptyState: React.FC<{ onCreateClick: () => void }> = ({
    onCreateClick,
}) => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col items-center justify-center py-16">
            <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
            <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {t('gtl.endorsement.noEndorsements', 'No Endorsements')}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                {t(
                    'gtl.endorsement.noEndorsementsDesc',
                    'Create a new endorsement to add, remove, or modify members.'
                )}
            </p>
            <Button
                variant="primary"
                size="sm"
                icon={<Plus />}
                onClick={onCreateClick}
            >
                {t('gtl.endorsement.newEndorsement', 'New Endorsement')}
            </Button>
        </div>
    )
}

// ============================================================================
// Component
// ============================================================================

export const GTLEndorsementWorkspace: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()
    const navigate = useNavigate()
    const {
        isLoading,
        filters,
        filteredEndorsements,
        loadEndorsements,
        setFilters,
    } = useGTLEndorsement()

    useEffect(() => {
        loadEndorsements(groupId || '')
    }, [groupId, loadEndorsements])

    const handleNavigateToCreate = () => {
        navigate(`/product/gtl/endorsement/new/${groupId || 'new'}`)
    }

    const handleNavigateToDetail = (endorsementId: string) => {
        navigate(`/product/gtl/endorsement/${endorsementId}`)
    }

    return (
        <ErrorBoundary label="GTL Endorsement Workspace">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                            {t(
                                'gtl.endorsement.workspace.title',
                                'GTL Endorsement Workspace'
                            )}
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {t(
                                'gtl.endorsement.workspace.subtitle',
                                'Manage mid-term policy changes for Group Term Life'
                            )}
                        </p>
                    </div>
                    <Button
                        variant="primary"
                        size="sm"
                        icon={<Plus />}
                        onClick={handleNavigateToCreate}
                    >
                        {t('gtl.endorsement.newEndorsement', 'New Endorsement')}
                    </Button>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 mb-4">
                    <Filter className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                    <select
                        value={filters.status}
                        onChange={(e) =>
                            setFilters({
                                status: e.target.value as
                                    | GTLEndorsementStatus
                                    | '',
                            })
                        }
                        className="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm py-1.5 px-3 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    >
                        {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {t(opt.labelKey, opt.labelFallback)}
                            </option>
                        ))}
                    </select>
                    <select
                        value={filters.type}
                        onChange={(e) =>
                            setFilters({
                                type: e.target.value as GTLEndorsementType | '',
                            })
                        }
                        className="rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm py-1.5 px-3 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    >
                        {TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {t(opt.labelKey, opt.labelFallback)}
                            </option>
                        ))}
                    </select>
                    {(filters.status || filters.type) && (
                        <Button
                            variant="link"
                            size="sm"
                            onClick={() => setFilters({ status: '', type: '' })}
                            className="text-xs! text-primary-600! dark:text-primary-400!"
                        >
                            {t('common.clearFilters', 'Clear filters')}
                        </Button>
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
                                            {t(
                                                'gtl.endorsement.column.id',
                                                'ID'
                                            )}
                                        </th>
                                        <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'gtl.endorsement.column.type',
                                                'Type'
                                            )}
                                        </th>
                                        <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'gtl.endorsement.column.effectiveDate',
                                                'Effective Date'
                                            )}
                                        </th>
                                        <th className="text-center py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'gtl.endorsement.column.members',
                                                'Members'
                                            )}
                                        </th>
                                        <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'gtl.endorsement.column.status',
                                                'Status'
                                            )}
                                        </th>
                                        <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'gtl.endorsement.column.premiumImpact',
                                                'Premium Impact'
                                            )}
                                        </th>
                                        <th className="text-center py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'gtl.endorsement.column.actions',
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
        </ErrorBoundary>
    )
}
