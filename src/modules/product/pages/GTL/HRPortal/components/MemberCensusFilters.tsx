/**
 * MemberCensusFilters Component (GTL)
 *
 * Search input and dropdown filters for the member census.
 */
import { Search, Filter, RotateCcw } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import type { IGTLMemberCensusFilters } from '../hooks/useMemberCensus'

// ============================================================================
// Types
// ============================================================================

interface IMemberCensusFiltersProps {
    filters: IGTLMemberCensusFilters
    onFilterChange: (update: Partial<IGTLMemberCensusFilters>) => void
    departmentOptions: string[]
}

// ============================================================================
// Component
// ============================================================================

export const MemberCensusFilters: React.FC<IMemberCensusFiltersProps> = ({
    filters,
    onFilterChange,
    departmentOptions,
}) => {
    const { t } = useTranslation()
    const hasFilters = !!(
        filters.department ||
        filters.status ||
        filters.occupationClass
    )

    return (
        <div className="space-y-3">
            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                    type="text"
                    placeholder={t(
                        'gtl.hrPortal.searchMembers',
                        'Search by name or employee ID...'
                    )}
                    value={filters.search}
                    onChange={(e) => onFilterChange({ search: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                />
            </div>

            {/* Dropdown filters */}
            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Filter className="h-3.5 w-3.5" />
                    {t('gtl.hrPortal.filters', 'Filters')}
                </div>

                <select
                    value={filters.department}
                    onChange={(e) =>
                        onFilterChange({ department: e.target.value })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                    <option value="">
                        {t('gtl.hrPortal.allDepartments', 'All Departments')}
                    </option>
                    {departmentOptions.map((dept) => (
                        <option key={dept} value={dept}>
                            {dept}
                        </option>
                    ))}
                </select>

                <select
                    value={filters.status}
                    onChange={(e) => onFilterChange({ status: e.target.value })}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                    <option value="">
                        {t('gtl.hrPortal.allStatuses', 'All Statuses')}
                    </option>
                    <option value="ACTIVE">
                        {t('gtl.hrPortal.active', 'Active')}
                    </option>
                    <option value="INACTIVE">
                        {t('gtl.hrPortal.inactive', 'Inactive')}
                    </option>
                    <option value="PENDING">
                        {t('gtl.hrPortal.pending', 'Pending')}
                    </option>
                </select>

                <select
                    value={filters.occupationClass}
                    onChange={(e) =>
                        onFilterChange({ occupationClass: e.target.value })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                    <option value="">
                        {t('gtl.hrPortal.allClasses', 'All Classes')}
                    </option>
                    <option value="Class I">Class I</option>
                    <option value="Class II">Class II</option>
                    <option value="Class III">Class III</option>
                </select>

                {hasFilters && (
                    <Button
                        variant="link"
                        size="sm"
                        onClick={() =>
                            onFilterChange({
                                department: '',
                                status: '',
                                occupationClass: '',
                            })
                        }
                        className="text-xs! text-blue-600! dark:text-blue-400! hover:text-blue-700! dark:hover:text-blue-300!"
                    >
                        <RotateCcw className="h-3 w-3" />
                        {t('common.reset', 'Reset')}
                    </Button>
                )}
            </div>
        </div>
    )
}
