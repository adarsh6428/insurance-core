/**
 * ClaimsAnalyticsFilterBar
 *
 * Filter bar for the Claims Analytics Dashboard.
 * Filters: Department, Location, Cause of Death, Claim Type, Date Range.
 * All filter options are derived from the mock claims data.
 */
import { Filter, RotateCcw } from 'lucide-react'
import React, { useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import { MOCK_GTL_CLAIMS } from '../data/mockClaimsData'

// ============================================================================
// Types
// ============================================================================

export interface IClaimsAnalyticsFilters {
    department: string
    causeOfDeath: string
    claimType: string
    status: string
}

interface IClaimsAnalyticsFilterBarProps {
    filters: IClaimsAnalyticsFilters
    onFilterChange: (filters: Partial<IClaimsAnalyticsFilters>) => void
}

// ============================================================================
// Derive filter options from mock data
// ============================================================================

const DEPARTMENT_OPTIONS = [
    'Operations',
    'Sales',
    'Engineering',
    'Manufacturing',
    'HR',
    'Finance',
    'Marketing',
    'IT',
    'Legal',
    'Admin',
]

const CAUSE_OPTIONS = [
    { value: 'Natural', label: 'Natural' },
    { value: 'Accidental', label: 'Accidental' },
    { value: 'Suicide', label: 'Suicide' },
]

const STATUS_OPTIONS = [
    { value: 'PAID', label: 'Paid' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'OUTSTANDING', label: 'Outstanding' },
    { value: 'UNDER_REVIEW', label: 'Under Review' },
    { value: 'DENIED', label: 'Denied' },
    { value: 'INVESTIGATION', label: 'Investigation' },
]

const TYPE_OPTIONS = [
    { value: 'Death', label: 'Death Benefit' },
    { value: 'ADB', label: 'Accidental Death' },
    { value: 'CI', label: 'Critical Illness' },
]

// ============================================================================
// Component
// ============================================================================

export const ClaimsAnalyticsFilterBar: React.FC<
    IClaimsAnalyticsFilterBarProps
> = ({ filters, onFilterChange }) => {
    const { t } = useTranslation()

    const hasFilters = Object.values(filters).some(Boolean)

    const selectClasses =
        'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300'

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Filter className="h-3.5 w-3.5" />
                    {t('gtl.claimsAnalytics.filters', 'Filters')}
                </div>

                <select
                    value={filters.department}
                    onChange={(e) =>
                        onFilterChange({ department: e.target.value })
                    }
                    className={selectClasses}
                >
                    <option value="">
                        {t(
                            'gtl.claimsAnalytics.allDepartments',
                            'All Departments'
                        )}
                    </option>
                    {DEPARTMENT_OPTIONS.map((dept) => (
                        <option key={dept} value={dept}>
                            {dept}
                        </option>
                    ))}
                </select>

                <select
                    value={filters.causeOfDeath}
                    onChange={(e) =>
                        onFilterChange({ causeOfDeath: e.target.value })
                    }
                    className={selectClasses}
                >
                    <option value="">
                        {t('gtl.claimsAnalytics.allCauses', 'All Causes')}
                    </option>
                    {CAUSE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>

                <select
                    value={filters.claimType}
                    onChange={(e) =>
                        onFilterChange({ claimType: e.target.value })
                    }
                    className={selectClasses}
                >
                    <option value="">
                        {t('gtl.claimsAnalytics.allTypes', 'All Claim Types')}
                    </option>
                    {TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>

                <select
                    value={filters.status}
                    onChange={(e) => onFilterChange({ status: e.target.value })}
                    className={selectClasses}
                >
                    <option value="">
                        {t('gtl.claimsAnalytics.allStatuses', 'All Statuses')}
                    </option>
                    {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>

                {hasFilters && (
                    <Button
                        variant="link"
                        size="sm"
                        icon={<RotateCcw />}
                        onClick={() =>
                            onFilterChange({
                                department: '',
                                causeOfDeath: '',
                                claimType: '',
                                status: '',
                            })
                        }
                        className="text-xs! text-blue-600! hover:text-blue-700! dark:text-blue-400! dark:hover:text-blue-300!"
                    >
                        {t('common.reset', 'Reset')}
                    </Button>
                )}
            </div>
        </div>
    )
}
