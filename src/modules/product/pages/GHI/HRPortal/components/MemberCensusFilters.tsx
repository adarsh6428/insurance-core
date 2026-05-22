import React from 'react'
import { Search } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// Types
// ============================================================================

interface IMemberCensusFilters {
    search: string
    relationship: string
    status: string
}

interface IMemberCensusFiltersProps {
    filters: IMemberCensusFilters
    relationshipOptions: string[]
    onFilterChange: (updates: Partial<IMemberCensusFilters>) => void
}

// ============================================================================
// Component
// ============================================================================

export const MemberCensusFilters: React.FC<IMemberCensusFiltersProps> = ({
    filters,
    relationshipOptions,
    onFilterChange,
}) => {
    const { t } = useTranslation()

    return (
        <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                    type="text"
                    placeholder={t(
                        'ghi.hrPortal.searchMembers',
                        'Search by name or employee ID...'
                    )}
                    value={filters.search}
                    onChange={(e) => onFilterChange({ search: e.target.value })}
                    className={
                        'w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm ' +
                        'text-slate-900 placeholder-slate-400 shadow-sm ' +
                        'focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 ' +
                        'dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-900/30'
                    }
                />
            </div>
            <select
                value={filters.relationship}
                onChange={(e) =>
                    onFilterChange({ relationship: e.target.value })
                }
                className={
                    'rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 ' +
                    'shadow-sm focus:border-blue-400 focus:outline-none ' +
                    'dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
                }
            >
                <option value="">
                    {t('ghi.hrPortal.allRelationships', 'All Relationships')}
                </option>
                {relationshipOptions.map((rel) => (
                    <option key={rel} value={rel}>
                        {rel}
                    </option>
                ))}
            </select>
            <select
                value={filters.status}
                onChange={(e) => onFilterChange({ status: e.target.value })}
                className={
                    'rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 ' +
                    'shadow-sm focus:border-blue-400 focus:outline-none ' +
                    'dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
                }
            >
                <option value="">
                    {t('ghi.hrPortal.allStatuses', 'All Statuses')}
                </option>
                <option value="ACTIVE">
                    {t('ghi.hrPortal.statusActive', 'Active')}
                </option>
                <option value="INACTIVE">
                    {t('ghi.hrPortal.statusInactive', 'Inactive')}
                </option>
                <option value="PENDING">
                    {t('ghi.hrPortal.statusPending', 'Pending')}
                </option>
            </select>
        </div>
    )
}
