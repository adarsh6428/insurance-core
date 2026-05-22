/**
 * SourcePicker - Multi-select category/unit tree for workspace
 * Allows selecting categories and individual units as context sources
 */
import React, { useState, useCallback, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    FolderTree,
    BookOpen,
    ChevronRight,
    ChevronDown,
    Search,
    Check,
    Filter,
    X,
    RefreshCw,
} from 'lucide-react'
import { SectionLoader } from '@/components/ui'
import type { Category, KnowledgeUnit } from '@/modules/knowledgebot/types'

export interface SelectedSource {
    type: 'category' | 'unit'
    id: string | number
    name: string
    count?: number
}

interface SourcePickerProps {
    /** Available categories */
    categories: Category[]
    /** Available units (for "All Units" option or unit search) */
    units?: KnowledgeUnit[]
    /** Currently selected sources */
    selectedSources: SelectedSource[]
    /** Callback when selection changes */
    onSelectionChange: (sources: SelectedSource[]) => void
    /** Whether categories are loading */
    isLoading?: boolean
    /** Whether units are loading */
    isLoadingUnits?: boolean
    /** Callback to refresh categories */
    onRefresh?: () => void
    /** Hide internal header (when parent provides its own) */
    hideHeader?: boolean
    className?: string
}

// Category tree item component
const CategoryTreeItem: React.FC<{
    category: Category
    level: number
    isSelected: boolean
    onToggle: (category: Category) => void
    expandedCategories: Set<string>
    onExpandToggle: (categoryCode: string) => void
    selectedSources: SelectedSource[]
}> = ({
    category,
    level,
    isSelected,
    onToggle,
    expandedCategories,
    onExpandToggle,
    selectedSources,
}) => {
    const hasChildren = category.children && category.children.length > 0
    const isExpanded = expandedCategories.has(category.code)

    // Check if any child is selected
    const hasSelectedChild = useMemo(() => {
        const checkChildren = (cat: Category): boolean => {
            if (
                selectedSources.some(
                    (s) => s.type === 'category' && s.id === cat.code
                )
            ) {
                return true
            }
            if (cat.children) {
                return cat.children.some(checkChildren)
            }
            return false
        }
        return category.children?.some(checkChildren) || false
    }, [category, selectedSources])

    return (
        <div>
            <div
                className={`flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                    isSelected
                        ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300'
                }`}
                style={{ paddingLeft: `${level * 16 + 8}px` }}
            >
                {/* Expand/Collapse */}
                {hasChildren ? (
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            onExpandToggle(category.code)
                        }}
                        className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded"
                    >
                        {isExpanded ? (
                            <ChevronDown className="w-4 h-4" />
                        ) : (
                            <ChevronRight className="w-4 h-4" />
                        )}
                    </button>
                ) : (
                    <span className="w-5" />
                )}

                {/* Checkbox */}
                <button
                    onClick={() => onToggle(category)}
                    className={`w-4 h-4 rounded border shrink-0 flex items-center justify-center transition-colors ${
                        isSelected
                            ? 'bg-primary-500 border-primary-500 text-white'
                            : hasSelectedChild
                              ? 'bg-primary-200 dark:bg-primary-800 border-primary-300 dark:border-primary-700'
                              : 'border-slate-300 dark:border-slate-600'
                    }`}
                >
                    {isSelected && <Check className="w-3 h-3" />}
                </button>

                {/* Icon and Name */}
                <div
                    onClick={() => onToggle(category)}
                    className="flex items-center gap-2 flex-1 min-w-0"
                >
                    <FolderTree className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-medium truncate">
                        {category.displayname}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                        ({category.knowledgeunitcount})
                    </span>
                </div>
            </div>

            {/* Children */}
            {hasChildren && isExpanded && (
                <div>
                    {category.children!.map((child) => (
                        <CategoryTreeItem
                            key={child.code}
                            category={child}
                            level={level + 1}
                            isSelected={selectedSources.some(
                                (s) =>
                                    s.type === 'category' && s.id === child.code
                            )}
                            onToggle={onToggle}
                            expandedCategories={expandedCategories}
                            onExpandToggle={onExpandToggle}
                            selectedSources={selectedSources}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}

export const SourcePicker: React.FC<SourcePickerProps> = ({
    categories,
    units = [],
    selectedSources,
    onSelectionChange,
    isLoading = false,
    isLoadingUnits = false,
    onRefresh,
    hideHeader = false,
    className = '',
}) => {
    const { t } = useTranslation()
    const [searchQuery, setSearchQuery] = useState('')
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
        new Set()
    )
    const [activeTab, setActiveTab] = useState<'categories' | 'units'>(
        'categories'
    )

    // Filter categories by search
    const filteredCategories = useMemo(() => {
        if (!searchQuery.trim()) return categories
        const query = searchQuery.toLowerCase()

        const filterCategory = (cat: Category): Category | null => {
            const matches =
                cat.displayname.toLowerCase().includes(query) ||
                cat.name.toLowerCase().includes(query)
            const filteredChildren = cat.children
                ?.map(filterCategory)
                .filter(Boolean) as Category[]

            if (matches || (filteredChildren && filteredChildren.length > 0)) {
                return {
                    ...cat,
                    children: filteredChildren,
                }
            }
            return null
        }

        return categories.map(filterCategory).filter(Boolean) as Category[]
    }, [categories, searchQuery])

    // Filter units by search
    const filteredUnits = useMemo(() => {
        if (!searchQuery.trim()) return units
        const query = searchQuery.toLowerCase()
        return units.filter(
            (unit) =>
                unit.title.toLowerCase().includes(query) ||
                (unit.categorycode &&
                    unit.categorycode.toLowerCase().includes(query))
        )
    }, [units, searchQuery])

    // Toggle category selection
    const toggleCategory = useCallback(
        (category: Category) => {
            const isSelected = selectedSources.some(
                (s) => s.type === 'category' && s.id === category.code
            )
            if (isSelected) {
                onSelectionChange(
                    selectedSources.filter(
                        (s) =>
                            !(s.type === 'category' && s.id === category.code)
                    )
                )
            } else {
                const newSource: SelectedSource = {
                    type: 'category',
                    id: category.code,
                    name: category.displayname,
                    count: category.knowledgeunitcount,
                }
                onSelectionChange([...selectedSources, newSource])
            }
        },
        [selectedSources, onSelectionChange]
    )

    // Toggle unit selection
    const toggleUnit = useCallback(
        (unit: KnowledgeUnit) => {
            const isSelected = selectedSources.some(
                (s) => s.type === 'unit' && s.id === unit.id
            )
            if (isSelected) {
                onSelectionChange(
                    selectedSources.filter(
                        (s) => !(s.type === 'unit' && s.id === unit.id)
                    )
                )
            } else {
                const newSource: SelectedSource = {
                    type: 'unit',
                    id: unit.id,
                    name: unit.title,
                }
                onSelectionChange([...selectedSources, newSource])
            }
        },
        [selectedSources, onSelectionChange]
    )

    // Toggle expand category
    const toggleExpand = useCallback((categoryCode: string) => {
        setExpandedCategories((prev) => {
            const next = new Set(prev)
            if (next.has(categoryCode)) {
                next.delete(categoryCode)
            } else {
                next.add(categoryCode)
            }
            return next
        })
    }, [])

    // Select all / Deselect all
    const handleSelectAll = useCallback(() => {
        const allCategorySources: SelectedSource[] = categories.map((cat) => ({
            type: 'category' as const,
            id: cat.code,
            name: cat.displayname,
            count: cat.knowledgeunitcount,
        }))
        onSelectionChange(allCategorySources)
    }, [categories, onSelectionChange])

    const handleDeselectAll = useCallback(() => {
        onSelectionChange([])
    }, [onSelectionChange])

    // Calculate totals
    const totalUnitsSelected = useMemo(() => {
        return selectedSources.reduce((acc, s) => acc + (s.count || 1), 0)
    }, [selectedSources])

    return (
        <div
            className={`flex flex-col min-h-0 bg-white dark:bg-slate-900 ${className}`}
        >
            {/* Header */}
            <div className="shrink-0 p-3 border-b border-slate-200 dark:border-slate-700">
                {!hideHeader && (
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <Filter className="w-4 h-4 text-primary-500" />
                            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {t(
                                    'knowledgehub.sourcePicker.title',
                                    'Sources'
                                )}
                            </h3>
                        </div>
                        {onRefresh && (
                            <button
                                onClick={onRefresh}
                                aria-label={t('common.refresh', 'Refresh')}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            >
                                <RefreshCw className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                )}

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t(
                            'knowledgehub.sourcePicker.search',
                            'Search...'
                        )}
                        className="w-full pl-8 pr-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>

                {/* Tabs */}
                <div className="flex mt-3 gap-1">
                    <button
                        onClick={() => setActiveTab('categories')}
                        className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                            activeTab === 'categories'
                                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        {t(
                            'knowledgehub.sourcePicker.categories',
                            'Categories'
                        )}
                    </button>
                    <button
                        onClick={() => setActiveTab('units')}
                        className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                            activeTab === 'units'
                                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        {t('knowledgehub.sourcePicker.units', 'Units')}
                    </button>
                </div>
            </div>

            {/* Selection Summary */}
            {selectedSources.length > 0 && (
                <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-slate-700 bg-primary-50/50 dark:bg-primary-900/10">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-primary-700 dark:text-primary-300 font-medium">
                            {selectedSources.length}{' '}
                            {t(
                                'knowledgehub.sourcePicker.selected',
                                'selected'
                            )}
                            {totalUnitsSelected > 0 &&
                                ` (${totalUnitsSelected} units)`}
                        </span>
                        <button
                            onClick={handleDeselectAll}
                            className="text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            {t('common.clearAll', 'Clear all')}
                        </button>
                    </div>
                </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
                {isLoading ? (
                    <SectionLoader size="md" padding="md" />
                ) : activeTab === 'categories' ? (
                    <div className="p-2">
                        {/* Select All */}
                        <button
                            onClick={handleSelectAll}
                            className="w-full flex items-center gap-2 px-2 py-1.5 mb-1 text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                        >
                            <Check className="w-3.5 h-3.5" />
                            {t(
                                'knowledgehub.sourcePicker.selectAll',
                                'Select all categories'
                            )}
                        </button>

                        {/* Category Tree */}
                        {filteredCategories.length === 0 ? (
                            <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'knowledgehub.sourcePicker.noCategories',
                                    'No categories found'
                                )}
                            </div>
                        ) : (
                            filteredCategories.map((category) => (
                                <CategoryTreeItem
                                    key={category.code}
                                    category={category}
                                    level={0}
                                    isSelected={selectedSources.some(
                                        (s) =>
                                            s.type === 'category' &&
                                            s.id === category.code
                                    )}
                                    onToggle={toggleCategory}
                                    expandedCategories={expandedCategories}
                                    onExpandToggle={toggleExpand}
                                    selectedSources={selectedSources}
                                />
                            ))
                        )}
                    </div>
                ) : (
                    <div className="p-2">
                        {isLoadingUnits ? (
                            <SectionLoader size="sm" padding="sm" />
                        ) : filteredUnits.length === 0 ? (
                            <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'knowledgehub.sourcePicker.noUnits',
                                    'No units found'
                                )}
                            </div>
                        ) : (
                            <div className="space-y-1">
                                {filteredUnits.slice(0, 50).map((unit) => {
                                    const isSelected = selectedSources.some(
                                        (s) =>
                                            s.type === 'unit' &&
                                            s.id === unit.id
                                    )
                                    return (
                                        <button
                                            key={unit.id}
                                            onClick={() => toggleUnit(unit)}
                                            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${
                                                isSelected
                                                    ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                                    : 'hover:bg-slate-100 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300'
                                            }`}
                                        >
                                            <div
                                                className={`w-4 h-4 rounded border shrink-0 flex items-center justify-center ${
                                                    isSelected
                                                        ? 'bg-primary-500 border-primary-500 text-white'
                                                        : 'border-slate-300 dark:border-slate-600'
                                                }`}
                                            >
                                                {isSelected && (
                                                    <Check className="w-3 h-3" />
                                                )}
                                            </div>
                                            <BookOpen className="w-4 h-4 shrink-0 text-slate-400" />
                                            <span className="text-sm truncate">
                                                {unit.title}
                                            </span>
                                        </button>
                                    )
                                })}
                                {filteredUnits.length > 50 && (
                                    <p className="text-xs text-center text-slate-500 dark:text-slate-400 py-2">
                                        +{filteredUnits.length - 50}{' '}
                                        {t('common.more', 'more')}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default SourcePicker
