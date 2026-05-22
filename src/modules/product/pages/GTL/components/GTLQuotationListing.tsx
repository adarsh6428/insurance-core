import { Search, Plus, FolderOpen } from 'lucide-react'
import React, { useMemo, useCallback } from 'react'

import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui'
import { Table } from '@/components/ui/Table'
import { IdCell } from '@/components/ui/TableCells'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import { GTL_PLAN_STATUS_LABELS } from '../constants/gtl'
import { useGTLQuotationListing } from '../hooks/useGTLQuotationListing'
import type { IGTLGroupItem } from '../hooks/useGTLQuotationListing'

import { GTLStatusBadge } from './GTLStatusBadge'

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface IGTLQuotationListingProps {
    showHeader?: boolean
}

export const GTLQuotationListing: React.FC<IGTLQuotationListingProps> = ({
    showHeader = false,
}) => {
    const { t } = useTranslation()
    const {
        searchTerm,
        statusFilter,
        isLoading,
        allGroups,
        handleGroupClick,
        handleNewQuote,
        handleSearchChange,
        handleStatusFilterChange,
    } = useGTLQuotationListing()

    const columns = useMemo(
        () => [
            {
                key: 'quotationgroupid',
                header: t('gtl.workspace.groupId', 'Group ID'),
                render: (group: IGTLGroupItem) => (
                    <IdCell id={group.quotationgroupid} />
                ),
            },
            {
                key: 'groupName',
                header: t('gtl.workspace.companyName', 'Company Name'),
                render: (group: IGTLGroupItem) => (
                    <span className="text-sm text-slate-700 dark:text-slate-300 truncate max-w-[200px] block">
                        {group.groupName || '-'}
                    </span>
                ),
            },
            {
                key: 'status',
                header: t('gtl.workspace.status', 'Status'),
                render: (group: IGTLGroupItem) => (
                    <GTLStatusBadge status={group.status} size="sm" />
                ),
            },
            {
                key: 'addeddate',
                header: t('gtl.workspace.created', 'Created'),
                render: (group: IGTLGroupItem) => (
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(group.addeddate)}
                    </span>
                ),
            },
            {
                key: 'quotationcount',
                header: t('gtl.workspace.plans', 'Plans'),
                render: (group: IGTLGroupItem) => (
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {group.quotationcount ?? '-'}
                    </span>
                ),
            },
        ],
        [t]
    )

    const getSearchableValue = useCallback((group: IGTLGroupItem): string => {
        return `${group.quotationgroupid} ${group.customerid} ${group.groupName || ''}`
    }, [])

    return (
        <div>
            {/* Header */}
            {showHeader && (
                <div className="mb-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                {t('gtl.workspace.title', 'GTL Workspace')}
                            </h1>
                            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'gtl.workspace.subtitle',
                                    'Group Term Life Insurance Quotations'
                                )}
                            </p>
                        </div>

                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Plus />}
                            onClick={handleNewQuote}
                        >
                            {t('gtl.workspace.newQuote', 'New Quotation')}
                        </Button>
                    </div>
                </div>
            )}

            {/* Search and Status Filter */}
            <div className="mb-6 flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={handleSearchChange}
                        placeholder={t(
                            'gtl.workspace.searchPlaceholder',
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
                <select
                    value={statusFilter}
                    onChange={handleStatusFilterChange}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-slate-800
                     border-gray-200 dark:border-slate-700
                     text-gray-900 dark:text-gray-100
                     text-sm transition-colors"
                >
                    <option value="">
                        {t('gtl.workspace.allStatuses', 'All Statuses')}
                    </option>
                    {Object.entries(GTL_PLAN_STATUS_LABELS).map(
                        ([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        )
                    )}
                </select>
            </div>

            {/* Table / Loading / Empty */}
            {isLoading ? (
                <SectionLoader />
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
                        {t('gtl.workspace.empty', 'No quotations found')}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                        {t(
                            'gtl.workspace.emptyHint',
                            'Create a new GTL quotation to get started.'
                        )}
                    </p>
                    <Button
                        variant="primary"
                        icon={<Plus />}
                        onClick={handleNewQuote}
                    >
                        {t('gtl.workspace.newQuote', 'New Quotation')}
                    </Button>
                </div>
            )}
        </div>
    )
}
