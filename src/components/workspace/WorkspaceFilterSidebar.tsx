/**
 * WorkspaceFilterSidebar - SlidePanel with advanced filters (date/amount ranges)
 */
import React from 'react'
import { SlidersHorizontal, RotateCcw, Check, Search } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { Input, Select, DatePicker } from '@/components/ui'
import type { WorkspaceFilterSidebarProps, WorkspaceFilterField } from './types'

export const WorkspaceFilterSidebar: React.FC<WorkspaceFilterSidebarProps> = ({
    isOpen,
    onClose,
    filters,
    filterValues,
    onFilterChange,
    onClearFilters,
    activeFilterCount,
}) => {
    const { t } = useTranslation()

    // Filter to only sidebar filters
    const sidebarFilters = filters.filter((f) => f.inSidebar)

    const renderFilter = (filter: WorkspaceFilterField) => {
        const toKey = filter.toKey || `${filter.key}To`
        const fromValue = filterValues[filter.key] || ''
        const toValue = filterValues[toKey] || ''
        const hasValue = fromValue || toValue

        switch (filter.type) {
            case 'text':
                return (
                    <div key={filter.key} className="space-y-1.5">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {filter.label}
                        </label>
                        <Input
                            value={filterValues[filter.key] || ''}
                            onChange={(e) =>
                                onFilterChange(filter.key, e.target.value)
                            }
                            placeholder={filter.placeholder}
                            leftIcon={<Search className="w-3.5 h-3.5" />}
                        />
                    </div>
                )

            case 'select':
                return (
                    <div key={filter.key} className="space-y-1.5">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {filter.label}
                        </label>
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

            case 'date-range':
                return (
                    <div key={filter.key} className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                {filter.label ||
                                    t('common.dateRange', 'Date Range')}
                            </label>
                            {hasValue && (
                                <Button
                                    variant="link"
                                    size="xs"
                                    onClick={() => {
                                        onFilterChange(filter.key, '')
                                        onFilterChange(toKey, '')
                                    }}
                                >
                                    {t('common.clear', 'Clear')}
                                </Button>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <DatePicker
                                value={null}
                                onChange={() => {}}
                                stringValue={fromValue}
                                onStringChange={(value) =>
                                    onFilterChange(filter.key, value)
                                }
                                placeholder={t('common.from', 'From')}
                                size="sm"
                            />
                            <span className="text-gray-400 dark:text-gray-500">
                                –
                            </span>
                            <DatePicker
                                value={null}
                                onChange={() => {}}
                                stringValue={toValue}
                                onStringChange={(value) =>
                                    onFilterChange(toKey, value)
                                }
                                placeholder={t('common.to', 'To')}
                                size="sm"
                                align="right"
                            />
                        </div>
                    </div>
                )

            case 'amount-range':
                return (
                    <div key={filter.key} className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                {filter.label ||
                                    t('common.amountRange', 'Amount Range')}
                            </label>
                            {hasValue && (
                                <Button
                                    variant="link"
                                    size="xs"
                                    onClick={() => {
                                        onFilterChange(filter.key, '')
                                        onFilterChange(toKey, '')
                                    }}
                                >
                                    {t('common.clear', 'Clear')}
                                </Button>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <Input
                                type="number"
                                value={fromValue}
                                onChange={(e) =>
                                    onFilterChange(filter.key, e.target.value)
                                }
                                placeholder={t('common.min', 'Min')}
                                className="input-sm"
                            />
                            <span className="text-gray-400 dark:text-gray-500">
                                –
                            </span>
                            <Input
                                type="number"
                                value={toValue}
                                onChange={(e) =>
                                    onFilterChange(toKey, e.target.value)
                                }
                                placeholder={t('common.max', 'Max')}
                                className="input-sm"
                            />
                        </div>
                    </div>
                )

            default:
                return null
        }
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t('common.filters', 'Filters')}
            subtitle={
                activeFilterCount > 0
                    ? t('common.filtersActive', '{{count}} filters active', {
                          count: activeFilterCount,
                      })
                    : t('common.noFiltersApplied', 'No filters applied')
            }
            size="md"
            headerIcon={<SlidersHorizontal className="w-5 h-5" />}
            footer={
                <div className="flex gap-3">
                    <Button
                        variant="outline"
                        onClick={() => {
                            onClearFilters()
                            onClose()
                        }}
                        disabled={activeFilterCount === 0}
                        icon={<RotateCcw className="w-4 h-4" />}
                        className="flex-1"
                    >
                        {t('common.clearAll', 'Clear All')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={onClose}
                        icon={<Check className="w-4 h-4" />}
                        className="flex-1"
                    >
                        {t('common.applyFilters', 'Apply Filters')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-6">
                {(() => {
                    const ungrouped = sidebarFilters.filter((f) => !f.group)
                    const groups = sidebarFilters
                        .filter((f) => f.group)
                        .reduce<Record<string, WorkspaceFilterField[]>>(
                            (acc, f) => {
                                const g = f.group!
                                if (!acc[g]) acc[g] = []
                                acc[g].push(f)
                                return acc
                            },
                            {}
                        )

                    return (
                        <>
                            {ungrouped.map(renderFilter)}
                            {Object.entries(groups).map(
                                ([groupName, fields]) => (
                                    <div key={groupName} className="space-y-4">
                                        <div className="flex items-center gap-2">
                                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                                {groupName}
                                            </h4>
                                            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                                        </div>
                                        <div className="space-y-4">
                                            {fields.map(renderFilter)}
                                        </div>
                                    </div>
                                )
                            )}
                        </>
                    )
                })()}
            </div>
        </SlidePanel>
    )
}
