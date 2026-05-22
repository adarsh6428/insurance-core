/**
 * GenSourceFilterSection — Generic GENSOURCE filter section for listing filter sidebars.
 * Also exports FilterGroup and FilterRow for use in other custom filter sections.
 *
 * Usage: Pass via `renderCustomFilters` prop on ListingHeader.
 * Reusable across any banking listing page that supports a gensource filter.
 */
import React, { useState, useMemo, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { ChevronRight, Plus, Trash2 } from 'lucide-react'
import { Input, Select, type SelectOption } from '@/components/ui/form-inputs'

// ===== Collapsible Group =====

interface IFilterGroupProps {
    title: string
    children: React.ReactNode
    defaultExpanded?: boolean
    hasActiveFields?: boolean
}

export const FilterGroup: React.FC<IFilterGroupProps> = ({
    title,
    children,
    defaultExpanded = true,
    hasActiveFields = false,
}) => {
    const [isExpanded, setIsExpanded] = useState(defaultExpanded)

    return (
        <div className="space-y-3">
            <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center gap-2 py-1.5 cursor-pointer hover:opacity-80"
            >
                <div
                    className={clsx(
                        'w-5 h-5 rounded flex items-center justify-center',
                        'bg-slate-100 dark:bg-slate-700',
                        'transition-transform duration-200',
                        isExpanded && 'rotate-90'
                    )}
                >
                    <ChevronRight className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                </div>
                <span
                    className={clsx(
                        'text-xs font-bold uppercase tracking-wider',
                        hasActiveFields
                            ? 'text-primary-600 dark:text-primary-400'
                            : 'text-slate-500 dark:text-slate-400'
                    )}
                >
                    {title}
                </span>
                {hasActiveFields && (
                    <div className="w-1.5 h-1.5 rounded-full bg-primary-500 dark:bg-primary-400" />
                )}
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700 ml-2" />
            </button>
            {isExpanded && <div className="animate-fade-in">{children}</div>}
        </div>
    )
}

// ===== Labeled Field Row =====

interface IFilterRowProps {
    label: string
    isActive: boolean
    children: React.ReactNode
}

export const FilterRow: React.FC<IFilterRowProps> = ({
    label,
    isActive,
    children,
}) => (
    <div
        className={clsx(
            'rounded-xl transition-all duration-200 overflow-hidden',
            isActive
                ? 'bg-linear-to-r from-primary-50/80 to-primary-25/40 dark:from-slate-700 dark:to-slate-800 ring-1 ring-primary-200/60 dark:ring-slate-600'
                : 'bg-slate-50/50 dark:bg-slate-800/30 hover:bg-slate-100/50 dark:hover:bg-slate-700/30'
        )}
    >
        <div className="flex items-center gap-3 px-3 py-2.5">
            <div className="flex items-center gap-2 shrink-0 min-w-[100px]">
                <div
                    className={clsx(
                        'w-1.5 h-1.5 rounded-full transition-all duration-200',
                        isActive
                            ? 'bg-primary-500 dark:bg-primary-400'
                            : 'bg-slate-300 dark:bg-slate-600'
                    )}
                />
                <label
                    className={clsx(
                        'text-xs font-semibold uppercase tracking-wide transition-colors duration-150',
                        isActive
                            ? 'text-primary-700 dark:text-primary-300'
                            : 'text-slate-500 dark:text-slate-400'
                    )}
                >
                    {label}
                </label>
            </div>
            <div className="flex-1 min-w-0">{children}</div>
        </div>
    </div>
)

// ===== Generic GenSource Filter Section =====

const DEFAULT_EXCLUDE_KEYS = ['IPADDRESS']

interface IGenSourceFilterSectionProps {
    localValues: Record<string, string>
    onLocalChange: (id: string, value: string) => void
    /** Options from getOptions('GENSOURCE') */
    sourceOptions: SelectOption[]
    /** Keys to hide from the source type dropdown. Defaults to ['IPADDRESS']. */
    excludeKeys?: string[]
    /** Section header title. Defaults to translated 'Source'. */
    title?: string
    /**
     * The key in localValues where the JSON map is stored.
     * Defaults to 'gensource'. Override to reuse this component for other keyword filters.
     */
    filterKey?: string
}

export const GenSourceFilterSection: React.FC<IGenSourceFilterSectionProps> = ({
    localValues,
    onLocalChange,
    sourceOptions,
    excludeKeys = DEFAULT_EXCLUDE_KEYS,
    title,
    filterKey = 'gensource',
}) => {
    const { t } = useTranslation()
    const [selectedSourceTypes, setSelectedSourceTypes] = useState<string[]>([])

    const sectionTitle = title ?? t('common.gensource', 'Gensource')

    const gensourceRaw = localValues[filterKey]
    const gensource: Record<string, string> = useMemo(() => {
        try {
            return gensourceRaw ? JSON.parse(gensourceRaw) : {}
        } catch {
            return {}
        }
    }, [gensourceRaw])

    const addedSourceKeys = useMemo(() => Object.keys(gensource), [gensource])

    const excludeKeysLower = useMemo(
        () => excludeKeys.map((k) => k.toLowerCase()),
        [excludeKeys]
    )

    const availableSourceOptions = useMemo(
        () =>
            sourceOptions.filter(
                (opt) =>
                    !excludeKeysLower.includes(
                        String(opt.value).toLowerCase()
                    ) && !addedSourceKeys.includes(String(opt.value))
            ),
        [sourceOptions, excludeKeysLower, addedSourceKeys]
    )

    const updateGensource = useCallback(
        (updated: Record<string, string>) => {
            const hasEntries = Object.keys(updated).length > 0
            onLocalChange(filterKey, hasEntries ? JSON.stringify(updated) : '')
        },
        [onLocalChange, filterKey]
    )

    const handleAddSource = useCallback(() => {
        if (selectedSourceTypes.length === 0) return
        const updated = { ...gensource }
        selectedSourceTypes.forEach((type) => {
            updated[type] = ''
        })
        updateGensource(updated)
        setSelectedSourceTypes([])
    }, [selectedSourceTypes, gensource, updateGensource])

    const handleSourceValueChange = useCallback(
        (key: string, value: string) => {
            updateGensource({ ...gensource, [key]: value })
        },
        [gensource, updateGensource]
    )

    const handleRemoveSource = useCallback(
        (key: string) => {
            const { [key]: _, ...rest } = gensource
            updateGensource(rest)
        },
        [gensource, updateGensource]
    )

    const getSourceLabel = useCallback(
        (key: string) => {
            const opt = sourceOptions.find((o) => o.value === key)
            return opt?.label ?? key
        },
        [sourceOptions]
    )

    const hasSourceValues = addedSourceKeys.length > 0

    return (
        <FilterGroup
            title={sectionTitle}
            defaultExpanded={hasSourceValues}
            hasActiveFields={hasSourceValues}
        >
            <div className="space-y-3">
                {/* Dropdown + Add button */}
                <div className="flex items-end gap-2">
                    <div className="flex-1">
                        <Select
                            value={selectedSourceTypes}
                            onChange={(val) =>
                                setSelectedSourceTypes(val as string[])
                            }
                            options={availableSourceOptions}
                            placeholder={t(
                                'common.selectSourceTypes',
                                'Select source types...'
                            )}
                            size="sm"
                            multiSelect
                            disabled={availableSourceOptions.length === 0}
                            searchable={availableSourceOptions.length > 6}
                        />
                    </div>
                    <button
                        type="button"
                        onClick={handleAddSource}
                        disabled={selectedSourceTypes.length === 0}
                        className={clsx(
                            'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                            selectedSourceTypes.length > 0
                                ? 'bg-primary-600 hover:bg-primary-700 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                        )}
                    >
                        <Plus className="w-4 h-4" />
                        {t('common.add', 'Add')}
                    </button>
                </div>

                {/* Added source key-value rows */}
                {addedSourceKeys.map((key) => (
                    <div
                        key={key}
                        className="flex items-center gap-3 p-3 rounded-lg bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 border-l-4 border-l-primary-500"
                    >
                        <span className="text-sm font-semibold text-primary-700 dark:text-primary-300 min-w-[80px] shrink-0">
                            {getSourceLabel(key)}
                        </span>
                        <div className="flex-1 min-w-0">
                            <Input
                                value={gensource[key] ?? ''}
                                onChange={(e) =>
                                    handleSourceValueChange(key, e.target.value)
                                }
                                placeholder={t(
                                    'common.enterValue',
                                    'Enter value...'
                                )}
                                size="sm"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => handleRemoveSource(key)}
                            className="p-1.5 text-primary-400 hover:text-rose-500 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                            title={t('common.remove', 'Remove')}
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                ))}
            </div>
        </FilterGroup>
    )
}
