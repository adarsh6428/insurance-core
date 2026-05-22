/**
 * ClaimsAnalyticsFilterBar — Filter bar for claims analytics.
 */
import React from 'react'
import { Filter, X } from 'lucide-react'
import type { IClaimsFilters } from '../../services/ghiClaimsAnalyticsService'

interface ClaimsAnalyticsFilterBarProps {
    filters: IClaimsFilters
    onFiltersChange: (filters: IClaimsFilters) => void
    filterOptions: {
        statuses: string[]
        claimTypes: string[]
        relationships: string[]
        genders: string[]
    }
    activeFilterCount: number
    onClearAll: () => void
}

const MultiSelect: React.FC<{
    label: string
    options: string[]
    selected: string[]
    onChange: (selected: string[]) => void
}> = ({ label, options, selected, onChange }) => {
    if (options.length === 0) return null

    return (
        <div className="relative">
            <select
                value=""
                onChange={(e) => {
                    const val = e.target.value
                    if (val && !selected.includes(val)) {
                        onChange([...selected, val])
                    }
                }}
                className="text-xs border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 min-w-[100px]"
            >
                <option value="">
                    {label}
                    {selected.length > 0 ? ` (${selected.length})` : ''}
                </option>
                {options
                    .filter((o) => !selected.includes(o))
                    .map((opt) => (
                        <option key={opt} value={opt}>
                            {opt}
                        </option>
                    ))}
            </select>
            {selected.length > 0 && (
                <div className="flex items-center gap-1 mt-1 flex-wrap">
                    {selected.map((s) => (
                        <span
                            key={s}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300"
                        >
                            {s}
                            <button
                                type="button"
                                onClick={() =>
                                    onChange(selected.filter((v) => v !== s))
                                }
                                className="hover:text-red-500 transition-colors"
                            >
                                <X className="w-2.5 h-2.5" />
                            </button>
                        </span>
                    ))}
                </div>
            )}
        </div>
    )
}

export const ClaimsAnalyticsFilterBar: React.FC<
    ClaimsAnalyticsFilterBarProps
> = ({
    filters,
    onFiltersChange,
    filterOptions,
    activeFilterCount,
    onClearAll,
}) => {
    return (
        <div className="flex items-start gap-3 flex-wrap p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 pt-1">
                <Filter className="w-3.5 h-3.5" />
                Filters
            </div>

            <MultiSelect
                label="Status"
                options={filterOptions.statuses}
                selected={filters.status}
                onChange={(status) => onFiltersChange({ ...filters, status })}
            />

            <MultiSelect
                label="Claim Type"
                options={filterOptions.claimTypes}
                selected={filters.claimType}
                onChange={(claimType) =>
                    onFiltersChange({ ...filters, claimType })
                }
            />

            <MultiSelect
                label="Relationship"
                options={filterOptions.relationships}
                selected={filters.relationship}
                onChange={(relationship) =>
                    onFiltersChange({ ...filters, relationship })
                }
            />

            <MultiSelect
                label="Gender"
                options={filterOptions.genders}
                selected={filters.gender}
                onChange={(gender) => onFiltersChange({ ...filters, gender })}
            />

            {activeFilterCount > 0 && (
                <button
                    type="button"
                    onClick={onClearAll}
                    className="text-xs text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors pt-1"
                >
                    Clear All ({activeFilterCount})
                </button>
            )}
        </div>
    )
}
