import clsx from 'clsx'
import { ChevronDown, ChevronRight, Shield, Info } from 'lucide-react'
import React, { useState, useCallback } from 'react'

import { Badge } from '@/components/ui/Badge'
import { formatCurrency } from '@/constants/currency'
import type { IUWLimitItem, IUWLimitOverride } from '../types/ghiUW.types'

// =============================================================================
// Types
// =============================================================================

interface UWLimitsTabProps {
    limits: IUWLimitItem[]
    onUpdateLimit: (override: IUWLimitOverride) => void
}

// =============================================================================
// Sub-components
// =============================================================================

const LimitCard: React.FC<{
    limit: IUWLimitItem
    onUpdate: (override: IUWLimitOverride) => void
}> = ({ limit, onUpdate }) => {
    const [isExpanded, setIsExpanded] = useState(false)

    const handleFieldChange = useCallback(
        (
            ruleIndex: number,
            fieldKey: string,
            originalValue: unknown,
            newValue: string
        ) => {
            const parsed = parseFloat(newValue)
            if (isNaN(parsed)) return
            onUpdate({
                coverCode: limit.coverCode,
                ruleIndex,
                fieldKey,
                originalValue,
                modifiedValue: parsed,
            })
        },
        [limit.coverCode, onUpdate]
    )

    return (
        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)] transition-all duration-300 hover:shadow-[0_8px_32px_rgba(15,23,42,0.08)] dark:hover:shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
            {/* Gradient accent line */}
            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-primary-400/40 to-transparent pointer-events-none" />

            <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-linear-to-br from-primary-50 to-primary-100/50 dark:from-slate-700 dark:to-slate-800 border border-primary-100/50 dark:border-slate-600/50 shadow-xs text-primary-600 dark:text-primary-400">
                        <Shield className="w-4 h-4" />
                    </div>
                    {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                    ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 tracking-tight">
                        {limit.coverLabel}
                    </span>
                    <Badge variant="default" size="xs">
                        {limit.limitType.join(', ')}
                    </Badge>
                    {limit.variability && (
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                            varies by: {limit.variability}
                        </span>
                    )}
                </div>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                    {limit.rules.length} rule
                    {limit.rules.length !== 1 ? 's' : ''}
                </span>
            </button>

            {isExpanded && (
                <div className="border-t border-slate-200/60 dark:border-slate-700/60 px-5 py-4 space-y-4">
                    {limit.rules.map((rule) => (
                        <div
                            key={`${limit.coverCode}-${rule.ruleIndex}`}
                            className="space-y-3"
                        >
                            {/* Applicability */}
                            <div className="flex flex-wrap gap-1.5">
                                {rule.applicability.map((appl, ai) => (
                                    <Badge
                                        key={`${appl.si}-${appl.relationship}-${ai}`}
                                        variant="primary"
                                        size="sm"
                                    >
                                        SI {formatCurrency(appl.si)}
                                        {appl.relationship !== 'ALL'
                                            ? ` / ${appl.relationship}`
                                            : ''}
                                        {appl.revisedSI !== appl.si && (
                                            <span className="ml-1 opacity-70">
                                                (revised:{' '}
                                                {formatCurrency(appl.revisedSI)}
                                                )
                                            </span>
                                        )}
                                    </Badge>
                                ))}
                            </div>

                            {/* Fields */}
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                {rule.fields.map((field) => {
                                    const isModified =
                                        field.value !== field.originalValue
                                    return (
                                        <div
                                            key={field.key}
                                            className="flex flex-col gap-1"
                                        >
                                            <label className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                {field.label}
                                            </label>
                                            <input
                                                type="number"
                                                step={
                                                    typeof field.value ===
                                                        'number' &&
                                                    field.value < 1
                                                        ? '0.01'
                                                        : '1'
                                                }
                                                value={
                                                    typeof field.value ===
                                                    'number'
                                                        ? field.value
                                                        : String(field.value)
                                                }
                                                onChange={(e) =>
                                                    handleFieldChange(
                                                        rule.ruleIndex,
                                                        field.key,
                                                        field.originalValue,
                                                        e.target.value
                                                    )
                                                }
                                                className={clsx(
                                                    'px-3 py-2 text-sm rounded-xl border transition-all',
                                                    isModified
                                                        ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500 dark:bg-amber-900/20 dark:text-amber-300 ring-1 ring-amber-400/30'
                                                        : 'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                                                    'focus:outline-hidden focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400'
                                                )}
                                            />
                                        </div>
                                    )
                                })}
                            </div>

                            {/* Separator between rules */}
                            {rule.ruleIndex < limit.rules.length - 1 && (
                                <div className="border-b border-dashed border-slate-200 dark:border-slate-700" />
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

// =============================================================================
// Component
// =============================================================================

export const UWLimitsTab: React.FC<UWLimitsTabProps> = ({
    limits,
    onUpdateLimit,
}) => (
    <div className="space-y-4">
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-primary-50/50 dark:bg-primary-900/10 border border-primary-200/60 dark:border-primary-700/40">
            <Info className="w-4 h-4 text-primary-500 dark:text-primary-400 shrink-0" />
            <span className="text-xs text-primary-700 dark:text-primary-300">
                Click a cover to expand and edit its limit values. Modified
                fields are highlighted in amber.
            </span>
        </div>
        {limits.map((limit) => (
            <LimitCard
                key={limit.coverCode}
                limit={limit}
                onUpdate={onUpdateLimit}
            />
        ))}
    </div>
)
