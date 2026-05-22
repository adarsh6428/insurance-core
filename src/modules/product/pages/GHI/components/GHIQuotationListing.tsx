import React, { useMemo, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Search, Plus, FolderOpen } from 'lucide-react'

import { Table } from '@/components/ui/Table'
import { IdCell } from '@/components/ui/TableCells'
import { StatusBadge } from '@/components/ui/Badge'
import { formatDate } from '@/utils/formatters'
import { useGHIQuotationListing } from '../hooks/useGHIQuotationListing'
import type { IGHIGroupItem } from '../hooks/useGHIQuotationListing'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const STEP_LABELS: Record<number, string> = {
    1: 'Proposer',
    2: 'Coverage',
    3: 'Review',
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

const GHIListingSkeleton: React.FC = () => (
    <div
        className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 animate-pulse"
        aria-busy="true"
        aria-label="Loading quotation list"
    >
        {/* Header row */}
        <div className="flex gap-4 border-b border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-700/50">
            {[120, 160, 80, 100, 100, 80].map((w, i) => (
                <div
                    key={i}
                    className="h-3 rounded-full bg-slate-200 dark:bg-slate-600"
                    style={{ width: w }}
                />
            ))}
        </div>
        {/* Data rows */}
        {Array.from({ length: 7 }).map((_, rowIdx) => (
            <div
                key={rowIdx}
                className="flex gap-4 border-b border-slate-50 px-4 py-3.5 last:border-0 dark:border-slate-700/60"
            >
                {[120, 160, 80, 100, 100, 80].map((w, colIdx) => (
                    <div
                        key={colIdx}
                        className="h-3 rounded-full bg-slate-100 dark:bg-slate-700"
                        style={{ width: w, opacity: 0.7 + rowIdx * 0.04 }}
                    />
                ))}
            </div>
        ))}
    </div>
)

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface IGHIQuotationListingProps {
    showHeader?: boolean
}

export const GHIQuotationListing: React.FC<IGHIQuotationListingProps> = ({
    showHeader = false,
}) => {
    const { t } = useTranslation()
    const {
        searchTerm,
        isLoading,
        allGroups,
        handleGroupClick,
        handleNewQuote,
        handleSearchChange,
    } = useGHIQuotationListing()

    const columns = useMemo(
        () => [
            {
                key: 'quotationgroupid',
                header: t('ghi.workspace.groupId', 'Group ID'),
                render: (group: IGHIGroupItem) => (
                    <IdCell id={group.quotationgroupid} />
                ),
            },
            {
                key: 'customerid',
                header: t('ghi.workspace.customer', 'Customer'),
                className:
                    'text-sm font-medium text-slate-700 dark:text-slate-300',
            },
            {
                key: 'sublob',
                header: t('ghi.workspace.subLob', 'Sub-LOB'),
                render: (group: IGHIGroupItem) => (
                    <StatusBadge
                        label={group.sublob}
                        variant="primary"
                        showDot={false}
                    />
                ),
            },
            {
                key: 'addeddate',
                header: t('ghi.workspace.created', 'Created'),
                render: (group: IGHIGroupItem) => (
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(group.addeddate)}
                    </span>
                ),
            },
            {
                key: 'addedby',
                header: t('ghi.workspace.createdBy', 'Created By'),
                className: 'text-sm text-slate-500 dark:text-slate-400',
            },
            {
                key: 'lastSavedStep',
                header: t('ghi.workspace.lastStep', 'Last Step'),
                render: (group: IGHIGroupItem) => (
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {group.lastSavedStep !== undefined
                            ? STEP_LABELS[group.lastSavedStep] ||
                              `Step ${group.lastSavedStep}`
                            : '-'}
                    </span>
                ),
            },
        ],
        [t]
    )

    const getSearchableValue = useCallback((group: IGHIGroupItem): string => {
        return `${group.quotationgroupid} ${group.customerid} ${group.addedby}`
    }, [])

    return (
        <div>
            {/* Header */}
            {showHeader && (
                <div className="mb-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                {t('ghi.workspace.title', 'GHI Workspace')}
                            </h1>
                            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'ghi.workspace.subtitle',
                                    'Manage Group Health Insurance quotations'
                                )}
                            </p>
                        </div>

                        <button
                            onClick={handleNewQuote}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                         bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600
                         text-white font-medium text-sm transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            {t('ghi.workspace.newQuote', 'New Quote')}
                        </button>
                    </div>
                </div>
            )}

            {/* Search bar */}
            <div className="mb-6">
                <div className="relative max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={handleSearchChange}
                        placeholder={t(
                            'ghi.workspace.searchPlaceholder',
                            'Search by group ID, customer, or user...'
                        )}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border
                       bg-white dark:bg-slate-800
                       border-gray-200 dark:border-slate-700
                       text-gray-900 dark:text-gray-100
                       placeholder-gray-400 dark:placeholder-gray-500
                       focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400
                       focus:border-primary-500 dark:focus:border-primary-400
                       text-sm transition-colors"
                    />
                </div>
            </div>

            {/* Table / Loading / Empty */}
            {isLoading ? (
                <GHIListingSkeleton />
            ) : allGroups.length > 0 ? (
                <Table
                    columns={columns}
                    data={allGroups}
                    keyField="quotationgroupid"
                    onRowClick={handleGroupClick}
                    clientSearch={searchTerm}
                    getSearchableValue={getSearchableValue}
                    hoverable
                    size="sm"
                    variant="default"
                />
            ) : (
                /* Empty State */
                <div className="flex flex-col items-center justify-center py-20">
                    <div
                        className="w-16 h-16 rounded-full flex items-center justify-center mb-4
                          bg-gray-100 dark:bg-slate-800"
                    >
                        <FolderOpen className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">
                        {t(
                            'ghi.workspace.noQuotations',
                            'No quotation groups found'
                        )}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                        {t(
                            'ghi.workspace.noQuotationsDesc',
                            'Create a new quotation to get started.'
                        )}
                    </p>
                    <button
                        onClick={handleNewQuote}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                       bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600
                       text-white font-medium text-sm transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        {t('ghi.workspace.newQuote', 'New Quote')}
                    </button>
                </div>
            )}
        </div>
    )
}
