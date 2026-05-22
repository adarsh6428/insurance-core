/**
 * Reinsurance Page Header Component
 * Shared header for all reinsurance pages
 */
import type { LucideIcon } from 'lucide-react'
import {
    ArrowLeft,
    Download,
    Filter,
    Plus,
    RefreshCw,
    Search,
    X,
} from 'lucide-react'
import { useState, useMemo } from 'react'
import { Select } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'

interface FilterGroup {
    key: string
    label: string
    options: { label: string; value: string }[]
    value: string
    onChange: (value: string) => void
    placeholder?: string
    isLoading?: boolean
}

interface RiPageHeaderProps {
    title: string
    titleSuffix?: React.ReactNode
    subtitle?: React.ReactNode
    icon?: LucideIcon
    searchPlaceholder?: string
    searchValue?: string
    onSearchChange?: (value: string) => void
    onAdd?: () => void
    addLabel?: string
    onExport?: () => void
    onRefresh?: () => void
    /** @deprecated Use filterGroups instead */
    filterOptions?: { label: string; value: string }[]
    /** @deprecated Use filterGroups instead */
    selectedFilter?: string
    /** @deprecated Use filterGroups instead */
    onFilterChange?: (value: string) => void
    /** @deprecated Use filterGroups instead */
    filterPlaceholder?: string
    /** Multiple filter groups for advanced filtering */
    filterGroups?: FilterGroup[]
    actions?: React.ReactNode
    onBack?: () => void
}

export function RiPageHeader({
    title,
    titleSuffix,
    subtitle,
    icon: Icon,
    searchPlaceholder = 'Search...',
    searchValue,
    onSearchChange,
    onAdd,
    addLabel = 'Add New',
    onExport,
    onRefresh,
    filterOptions,
    selectedFilter,
    onFilterChange,
    filterPlaceholder = 'Filter by status...',
    filterGroups,
    actions,
    onBack,
}: RiPageHeaderProps) {
    const { t } = useTranslation()
    const [isFilterModalOpen, setIsFilterModalOpen] = useState(false)

    // Determine if we should use filterGroups or legacy single filter
    const hasMultipleFilters = filterGroups && filterGroups.length > 0
    const hasLegacyFilter = filterOptions && filterOptions.length > 0

    // Count active filters
    const activeFilterCount = useMemo(() => {
        if (!hasMultipleFilters) return 0
        return filterGroups.filter((f) => f.value && f.value !== '').length
    }, [hasMultipleFilters, filterGroups])

    // Clear all filters
    const handleClearAllFilters = () => {
        if (hasMultipleFilters) {
            filterGroups.forEach((filter) => filter.onChange(''))
        }
    }

    // Get label for selected filter value
    const getSelectedLabel = (filter: FilterGroup): string => {
        if (!filter.value) return ''
        const option = filter.options.find((o) => o.value === filter.value)
        return option?.label || filter.value
    }

    return (
        <div className="mb-5">
            {/* Single compact row: icon + title | search + filters + actions */}
            <div className="flex items-center gap-2">
                {/* Left: back button + icon + title */}
                <div className="flex items-center gap-3 min-w-0 mr-auto">
                    {onBack && (
                        <button
                            onClick={onBack}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors shrink-0"
                            title="Back"
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </button>
                    )}
                    {Icon && (
                        <div className="p-2 bg-linear-to-br from-primary-500/20 to-secondary-500/20 dark:from-primary-400/20 dark:to-secondary-400/20 rounded-lg shrink-0">
                            <Icon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>
                    )}
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h1 className="text-lg font-semibold text-gray-900 dark:text-white leading-tight truncate">
                                {title}
                            </h1>
                            {titleSuffix}
                        </div>
                        {subtitle && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 leading-tight truncate">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>

                {/* Search */}
                {onSearchChange && (
                    <div className="relative w-56 shrink-0">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                        <input
                            type="text"
                            value={searchValue ?? ''}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                    </div>
                )}

                {/* Primary Actions */}
                <div className="flex items-center gap-2 shrink-0">
                    {actions}
                    {onAdd && (
                        <Button
                            variant="primary"
                            size="md"
                            icon={<Plus />}
                            onClick={onAdd}
                            className="whitespace-nowrap shrink-0"
                        >
                            {addLabel}
                        </Button>
                    )}

                    {/* Filter Button - Opens Modal */}
                    {hasMultipleFilters && (
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<Filter />}
                            onClick={() => setIsFilterModalOpen(true)}
                        >
                            {t('common.filters', 'Filters')}
                            {activeFilterCount > 0 && (
                                <span className="px-1.5 py-0.5 text-xs font-semibold bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full min-w-[18px] text-center">
                                    {activeFilterCount}
                                </span>
                            )}
                        </Button>
                    )}

                    {/* Clear All Filters Button */}
                    {hasMultipleFilters && activeFilterCount > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            icon={<X />}
                            onClick={handleClearAllFilters}
                        >
                            {t('common.clearAll', 'Clear All')}
                        </Button>
                    )}

                    {/* Active Filter Tags */}
                    {hasMultipleFilters && activeFilterCount > 0 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto">
                            {filterGroups
                                .filter((f) => f.value)
                                .map((filter) => (
                                    <span
                                        key={filter.key}
                                        className="inline-flex items-center gap-1 h-7 px-2 bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-full text-xs text-primary-700 dark:text-primary-300 whitespace-nowrap shrink-0"
                                    >
                                        <span className="text-primary-500 dark:text-primary-400">
                                            {filter.label}:
                                        </span>
                                        <span className="font-medium">
                                            {getSelectedLabel(filter)}
                                        </span>
                                        <button
                                            onClick={() => filter.onChange('')}
                                            className="p-0.5 hover:bg-primary-200 dark:hover:bg-primary-800 rounded-full transition-colors"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </span>
                                ))}
                        </div>
                    )}

                    {/* Legacy Single Filter Dropdown (deprecated) */}
                    {!hasMultipleFilters && hasLegacyFilter && (
                        <Select
                            value={selectedFilter || ''}
                            onChange={(value) =>
                                onFilterChange?.(value as string)
                            }
                            options={filterOptions}
                            placeholder={filterPlaceholder}
                            clearable
                            size="sm"
                            className="w-[160px]"
                        />
                    )}

                    {onRefresh && (
                        <button
                            type="button"
                            onClick={onRefresh}
                            aria-label="Refresh"
                            className="shrink-0 p-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                    )}
                    {onExport && (
                        <button
                            type="button"
                            onClick={onExport}
                            aria-label="Export"
                            className="shrink-0 p-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                        >
                            <Download className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* Filter Modal */}
            {hasMultipleFilters && (
                <Modal
                    isOpen={isFilterModalOpen}
                    onClose={() => setIsFilterModalOpen(false)}
                    title={t('common.filters', 'Filters')}
                    icon={<Filter className="w-5 h-5" />}
                    size="md"
                    footer={
                        <div className="flex items-center justify-between">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleClearAllFilters}
                                disabled={activeFilterCount === 0}
                            >
                                {t(
                                    'common.clearAllFilters',
                                    'Clear All Filters'
                                )}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => setIsFilterModalOpen(false)}
                            >
                                {t('common.applyFilters', 'Apply Filters')}
                            </Button>
                        </div>
                    }
                >
                    <div className="space-y-4">
                        {filterGroups.map((filter) => (
                            <div key={filter.key}>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {filter.label}
                                </label>
                                <Select
                                    value={filter.value}
                                    onChange={(value) =>
                                        filter.onChange(value as string)
                                    }
                                    options={filter.options}
                                    placeholder={
                                        filter.placeholder ||
                                        `${t('common.select', 'Select')} ${filter.label}...`
                                    }
                                    searchable
                                    searchPlaceholder={`${t('common.search', 'Search')} ${filter.label.toLowerCase()}...`}
                                    clearable
                                    disabled={filter.isLoading}
                                    className="w-full"
                                />
                            </div>
                        ))}
                    </div>
                </Modal>
            )}
        </div>
    )
}

export type { FilterGroup }
export default RiPageHeader
