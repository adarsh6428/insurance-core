/**
 * HRFilterBar Component
 *
 * Filter bar with dropdowns for: Department, Location, Age Band, Date Range.
 * Includes a Clear All button. Follows the ClaimsAnalyticsFilterBar pattern.
 */
import React, { useCallback } from 'react'
import { Filter, X } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import type {
    IClaimsFilterState,
    IClaimsFilterOptions,
} from '../../services/ghiClaimsAnalyticsService'

// ============================================================================
// Types
// ============================================================================

interface IHRFilterBarProps {
    filters: IClaimsFilterState
    filterOptions: IClaimsFilterOptions
    onFilterChange: (update: Partial<IClaimsFilterState>) => void
}

// ============================================================================
// Select helper
// ============================================================================

const FilterSelect: React.FC<{
    label: string
    value: string
    options: string[]
    onChange: (value: string) => void
    placeholder: string
}> = ({ label, value, options, onChange, placeholder }) => (
    <div className="min-w-[140px] flex-1">
        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
            {label}
        </label>
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={
                'w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm ' +
                'text-slate-700 transition-colors ' +
                'focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 ' +
                'dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200'
            }
        >
            <option value="">{placeholder}</option>
            {options.map((opt) => (
                <option key={opt} value={opt}>
                    {opt}
                </option>
            ))}
        </select>
    </div>
)

// ============================================================================
// Date input helper
// ============================================================================

const FilterDateInput: React.FC<{
    label: string
    value: string
    onChange: (value: string) => void
}> = ({ label, value, onChange }) => (
    <div className="min-w-[140px] flex-1">
        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
            {label}
        </label>
        <input
            type="date"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={
                'w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm ' +
                'text-slate-700 transition-colors ' +
                'focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 ' +
                'dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200'
            }
        />
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const HRFilterBar: React.FC<IHRFilterBarProps> = ({
    filters,
    filterOptions,
    onFilterChange,
}) => {
    const { t } = useTranslation()

    const hasActiveFilters = Object.values(filters).some(Boolean)

    const handleClearAll = useCallback(() => {
        onFilterChange({
            department: '',
            location: '',
            ageBand: '',
            dateFrom: '',
            dateTo: '',
        })
    }, [onFilterChange])

    return (
        <div
            className={
                'rounded-xl border border-slate-200 bg-white p-4 shadow-sm ' +
                'dark:border-slate-700 dark:bg-slate-800'
            }
        >
            <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t('ghi.hrAnalytics.filters', 'Filters')}
                    </h3>
                </div>
                {hasActiveFilters && (
                    <button
                        type="button"
                        onClick={handleClearAll}
                        className={
                            'flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ' +
                            'text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 ' +
                            'dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200'
                        }
                    >
                        <X className="h-3 w-3" />
                        {t('ghi.hrAnalytics.clearAll', 'Clear All')}
                    </button>
                )}
            </div>

            <div className="flex flex-wrap items-end gap-3">
                <FilterSelect
                    label={t('ghi.hrAnalytics.department', 'Department')}
                    value={filters.department}
                    options={filterOptions.departments}
                    onChange={(v) => onFilterChange({ department: v })}
                    placeholder={t(
                        'ghi.hrAnalytics.allDepartments',
                        'All Departments'
                    )}
                />

                <FilterSelect
                    label={t('ghi.hrAnalytics.location', 'Location')}
                    value={filters.location}
                    options={filterOptions.locations}
                    onChange={(v) => onFilterChange({ location: v })}
                    placeholder={t(
                        'ghi.hrAnalytics.allLocations',
                        'All Locations'
                    )}
                />

                <FilterSelect
                    label={t('ghi.hrAnalytics.ageBand', 'Age Band')}
                    value={filters.ageBand}
                    options={filterOptions.ageBands}
                    onChange={(v) => onFilterChange({ ageBand: v })}
                    placeholder={t(
                        'ghi.hrAnalytics.allAgeBands',
                        'All Age Bands'
                    )}
                />

                <FilterDateInput
                    label={t('ghi.hrAnalytics.dateFrom', 'From Date')}
                    value={filters.dateFrom}
                    onChange={(v) => onFilterChange({ dateFrom: v })}
                />

                <FilterDateInput
                    label={t('ghi.hrAnalytics.dateTo', 'To Date')}
                    value={filters.dateTo}
                    onChange={(v) => onFilterChange({ dateTo: v })}
                />
            </div>
        </div>
    )
}
