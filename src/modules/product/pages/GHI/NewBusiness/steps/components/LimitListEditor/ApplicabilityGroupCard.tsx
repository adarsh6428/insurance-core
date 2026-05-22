/**
 * ApplicabilityGroupCard
 * Collapsible card representing one applicability group.
 * Shows criteria summary in header, limit values grid when expanded.
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Check, ChevronDown, Copy, X } from 'lucide-react'
import clsx from 'clsx'
import { formatCurrency } from '@/constants/currency'
import type {
    LimitListSchema,
    LimitGroupState,
    ResolvedGroupingAxis,
} from './types'
import { LimitTypeSelector } from './LimitTypeSelector'
import { LimitValuesGrid } from './LimitValuesGrid'
import { VariabilitySelector } from './VariabilitySelector'

interface ApplicabilityGroupCardProps {
    schema: LimitListSchema
    group: LimitGroupState
    groupIndex: number
    totalGroups: number
    onLimitTypesChange: (types: string[]) => void
    onValueChange: (
        rowId: string,
        fieldKeyword: string,
        value: number | string | null
    ) => void
    onToggleExpansion: () => void
    onCopyFromAbove?: () => void
    onRemove?: () => void
    /** Active dimensions for grid rendering (from VARIAB dropdown + custom params) */
    activeDimensions?: LimitListSchema['variationDimensions']
    /** Whether to show number-of-lives input (CUSTOM applicability only) */
    showNumberOfLives?: boolean
    /** Current numberOfLives value for this group */
    numberOfLives?: number
    /** Handler for numberOfLives changes */
    onNumberOfLivesChange?: (value: number) => void
    /** Resolved grouping axes for chip selectors */
    resolvedAxes?: ResolvedGroupingAxis[]
    /** Handler for axis value changes */
    onAxisValuesChange?: (axisKey: string, values: string[]) => void
    /** Available variation dimensions from schema (for per-group variability) */
    variationDimensions?: LimitListSchema['variationDimensions']
    /** Handler for per-group variability changes */
    onVariabilityChange?: (dimensions: string[]) => void
    /** Full formData for field dependency resolution in value grid */
    formData?: Record<string, unknown>
    readOnly?: boolean
}

/**
 * Format criteria into a readable summary string.
 * Prefers compact display from selectedAxisValues when available.
 */
function getCriteriaSummary(
    group: LimitGroupState,
    resolvedAxes?: ResolvedGroupingAxis[]
): string {
    const parts: string[] = []

    // Show axis selections (compact)
    if (resolvedAxes?.length) {
        for (const axis of resolvedAxes) {
            const selected = group.selectedAxisValues?.[axis.key]
            if (!selected?.length) continue
            const labels = selected.map((v) => {
                const opt = axis.options.find((o) => o.value === v)
                return opt?.label ?? v
            })
            parts.push(labels.join(', '))
        }
    }

    if (parts.length > 0) return parts.join(' | ')

    // Fallback for old data / ALL / CUSTOM
    if (!group.criteria?.length) return 'All members'

    for (const c of group.criteria) {
        const items: string[] = []
        if (c.PR_SI !== undefined) items.push(`SI: ${formatCurrency(c.PR_SI)}`)
        if (c.INSUREDRELATIONSHIP)
            items.push(
                String(c.DISPLAY_INSUREDRELATIONSHIP || c.INSUREDRELATIONSHIP)
            )
        if (c.NOLIVES !== undefined) items.push(`${c.NOLIVES} lives`)
        if (c.MEMBERTYPE) items.push(String(c.MEMBERTYPE))
        if (items.length > 0) parts.push(items.join(', '))
    }

    return parts.join(' | ') || 'All members'
}

export const ApplicabilityGroupCard: React.FC<ApplicabilityGroupCardProps> = ({
    schema,
    group,
    groupIndex,
    totalGroups,
    onLimitTypesChange,
    onValueChange,
    onToggleExpansion,
    onCopyFromAbove,
    onRemove,
    activeDimensions,
    showNumberOfLives = false,
    numberOfLives,
    onNumberOfLivesChange,
    resolvedAxes,
    onAxisValuesChange,
    variationDimensions,
    onVariabilityChange,
    formData,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const criteriaSummary = getCriteriaSummary(group, resolvedAxes)

    return (
        <div
            className={clsx(
                'rounded-lg border overflow-hidden transition-all duration-200',
                'border-l-4 border-l-primary-400 dark:border-l-primary-500',
                group.isExpanded
                    ? 'border-gray-200 dark:border-slate-600'
                    : 'border-gray-100 dark:border-slate-700'
            )}
        >
            {/* Group Header - clickable to expand/collapse */}
            <div
                className={clsx(
                    'flex items-center justify-between px-4 py-2.5 cursor-pointer select-none',
                    group.isExpanded
                        ? 'bg-gray-50 dark:bg-slate-700'
                        : 'bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-750'
                )}
                onClick={onToggleExpansion}
            >
                <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold text-gray-400 dark:text-slate-500 w-6 text-center shrink-0">
                        {totalGroups > 1 ? `#${groupIndex + 1}` : ''}
                    </span>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
                        {criteriaSummary}
                    </span>
                    {/* Number of lives input (CUSTOM applicability only) */}
                    {showNumberOfLives && (
                        <div className="flex items-center gap-1.5 ml-2 shrink-0">
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                {t('ghi.limits.lives', 'Lives')}:
                            </span>
                            <input
                                type="number"
                                min={0}
                                value={numberOfLives ?? ''}
                                onChange={(e) => {
                                    e.stopPropagation()
                                    onNumberOfLivesChange?.(
                                        parseInt(e.target.value, 10) || 0
                                    )
                                }}
                                onClick={(e) => e.stopPropagation()}
                                disabled={readOnly}
                                placeholder="0"
                                className="w-20 h-7 px-2 text-xs rounded-md border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary-500 dark:focus:ring-primary-400"
                            />
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                    {/* Remove button (UW only, custom strategy) */}
                    {onRemove && !readOnly && totalGroups > 1 && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation()
                                onRemove()
                            }}
                            className="p-1 text-gray-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 rounded transition-colors"
                            title={t('common.delete', 'Delete')}
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                    <ChevronDown
                        className={clsx(
                            'w-4 h-4 text-gray-400 dark:text-slate-500 transition-transform duration-200',
                            group.isExpanded && 'rotate-180'
                        )}
                    />
                </div>
            </div>

            {/* Expanded Content */}
            {group.isExpanded && (
                <div className="px-4 py-3 bg-white dark:bg-slate-800 space-y-3">
                    {/* Row 1: Variability + Limit Type on same line */}
                    {(variationDimensions?.length ||
                        schema.availableLimitTypes.length > 0) && (
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                            {/* Variability selector - per group */}
                            {variationDimensions &&
                                variationDimensions.length > 0 && (
                                    <VariabilitySelector
                                        options={variationDimensions.map(
                                            (d) => ({
                                                value: d.keyword,
                                                label: d.label,
                                            })
                                        )}
                                        selectedValues={
                                            group.selectedVariabilityDimensions ??
                                            []
                                        }
                                        onChange={(values) =>
                                            onVariabilityChange?.(values)
                                        }
                                        label={t(
                                            'ghi.limits.variability',
                                            'Variability'
                                        )}
                                        readOnly={readOnly}
                                    />
                                )}

                            {/* Limit type selector - inline */}
                            <LimitTypeSelector
                                availableTypes={schema.availableLimitTypes}
                                selectedTypes={group.selectedLimitTypes}
                                onChange={onLimitTypesChange}
                                isMultiSelect={schema.isLimitTypeMultiSelect}
                                readOnly={readOnly}
                            />
                        </div>
                    )}

                    {/* Row 2: Axis chip selectors (e.g., Sum Insured) - inline layout */}
                    {resolvedAxes?.map((axis) => {
                        const selectedValues =
                            group.selectedAxisValues?.[axis.key] ?? []
                        return (
                            <div
                                key={axis.key}
                                className="flex items-center gap-2 flex-wrap"
                            >
                                <span className="text-xs font-medium text-gray-600 dark:text-gray-300 whitespace-nowrap bg-gray-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                                    {t(
                                        axis.config.labelKey,
                                        axis.config.defaultLabel
                                    )}
                                </span>
                                {axis.options.length === 0 ? (
                                    <p className="text-xs text-gray-400 dark:text-gray-500 italic">
                                        {t(
                                            'ghi.limits.noOptionsConfigured',
                                            'No options configured'
                                        )}
                                    </p>
                                ) : (
                                    <div className="flex flex-wrap gap-1.5">
                                        {axis.options.map((opt) => {
                                            const isSelected =
                                                selectedValues.includes(
                                                    opt.value
                                                )
                                            return (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    disabled={readOnly}
                                                    onClick={() => {
                                                        if (
                                                            readOnly ||
                                                            !onAxisValuesChange
                                                        )
                                                            return
                                                        const next = isSelected
                                                            ? selectedValues.filter(
                                                                  (v) =>
                                                                      v !==
                                                                      opt.value
                                                              )
                                                            : [
                                                                  ...selectedValues,
                                                                  opt.value,
                                                              ]
                                                        onAxisValuesChange(
                                                            axis.key,
                                                            next
                                                        )
                                                    }}
                                                    className={clsx(
                                                        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                                                        'border transition-all duration-150',
                                                        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                                                        isSelected
                                                            ? 'bg-primary-50 dark:bg-slate-600 border-primary-300 dark:border-primary-500 text-primary-700 dark:text-primary-300'
                                                            : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-slate-500',
                                                        readOnly &&
                                                            'opacity-60 cursor-not-allowed'
                                                    )}
                                                >
                                                    <span
                                                        className={clsx(
                                                            'w-3 h-3 rounded flex items-center justify-center shrink-0 border',
                                                            isSelected
                                                                ? 'bg-primary-500 dark:bg-primary-600 border-primary-500 dark:border-primary-600'
                                                                : 'border-gray-300 dark:border-slate-500'
                                                        )}
                                                    >
                                                        {isSelected && (
                                                            <Check className="w-2 h-2 text-white" />
                                                        )}
                                                    </span>
                                                    {opt.label}
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        )
                    })}

                    {/* Values grid */}
                    <LimitValuesGrid
                        schema={schema}
                        rows={group.ruleRows}
                        selectedLimitTypes={group.selectedLimitTypes}
                        onValueChange={onValueChange}
                        activeDimensions={activeDimensions}
                        readOnly={readOnly}
                        formData={formData}
                    />

                    {/* Copy from above button */}
                    {onCopyFromAbove && !readOnly && groupIndex > 0 && (
                        <button
                            type="button"
                            onClick={onCopyFromAbove}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-slate-700 rounded-md transition-colors"
                        >
                            <Copy className="w-3.5 h-3.5" />
                            {t(
                                'ghi.limits.copyFromAbove',
                                'Copy values from above'
                            )}
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}
