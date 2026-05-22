/**
 * WorkspaceFilters - Inline filter bar with search and dropdowns
 *
 * Renders search input, select dropdowns, and a "More Filters" button
 * for opening the filter sidebar.
 */
import React from 'react'
import { Search, Filter } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { Input, Select } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import type { WorkspaceFiltersProps, WorkspaceFilterField } from './types'

export const WorkspaceFilters: React.FC<WorkspaceFiltersProps> = ({
    filters,
    filterValues,
    onFilterChange,
    sidebarFilterCount = 0,
    onOpenSidebar,
    className,
}) => {
    const { t } = useTranslation()

    // Filter to only inline filters (not sidebar)
    const inlineFilters = filters.filter((f) => !f.inSidebar)

    const renderFilter = (filter: WorkspaceFilterField) => {
        switch (filter.type) {
            case 'search':
                return (
                    <div key={filter.key} className="flex-1 min-w-[200px]">
                        <Input
                            placeholder={
                                filter.placeholder ||
                                t('common.search', 'Search...')
                            }
                            value={filterValues[filter.key] || ''}
                            onChange={(e) =>
                                onFilterChange(filter.key, e.target.value)
                            }
                            leftIcon={<Search className="w-4 h-4" />}
                        />
                    </div>
                )

            case 'select': {
                const hasValue = !!filterValues[filter.key]
                return (
                    <div key={filter.key} className="w-full sm:w-48 relative">
                        {filter.label && (
                            <span
                                className={clsx(
                                    'absolute -top-2 left-2.5 z-10 px-1.5 text-2xs font-medium rounded',
                                    'bg-white dark:bg-slate-800 transition-colors duration-150',
                                    hasValue
                                        ? 'text-primary-600 dark:text-primary-400'
                                        : 'text-slate-400 dark:text-slate-500'
                                )}
                            >
                                {filter.label}
                            </span>
                        )}
                        <Select
                            value={filterValues[filter.key] || ''}
                            onChange={(value) =>
                                onFilterChange(filter.key, String(value ?? ''))
                            }
                            options={[
                                {
                                    value: '',
                                    label:
                                        filter.placeholder ||
                                        t('common.all', 'All'),
                                },
                                ...(filter.options || []),
                            ]}
                        />
                    </div>
                )
            }

            default:
                return null
        }
    }

    return (
        <div
            className={clsx(
                'flex flex-col sm:flex-row gap-3 items-stretch sm:items-center',
                'p-4 bg-linear-to-b from-gray-50 to-white dark:from-slate-800 dark:to-slate-800/50',
                'border-b border-gray-100 dark:border-slate-700',
                className
            )}
        >
            {/* Inline filters */}
            {inlineFilters.map(renderFilter)}

            {/* More Filters button */}
            {onOpenSidebar && (
                <Button
                    variant={sidebarFilterCount > 0 ? 'primary' : 'outline'}
                    size="sm"
                    onClick={onOpenSidebar}
                    icon={<Filter className="w-4 h-4" />}
                    className={clsx(
                        sidebarFilterCount > 0 && 'ring-2 ring-primary-500-30'
                    )}
                >
                    {t('common.filters', 'Filters')}
                    {sidebarFilterCount > 0 && (
                        <span className="ml-1.5 px-1.5 py-0.5 text-xs font-semibold rounded-full bg-white/20">
                            {sidebarFilterCount}
                        </span>
                    )}
                </Button>
            )}
        </div>
    )
}
