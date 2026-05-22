/**
 * EndorsementTypeSelector - Card-based selector for GHI endorsement types
 * Displays each endorsement type as a selectable card with icon and description
 */
import React from 'react'
import { clsx } from 'clsx'
import {
    UserPlus,
    UserMinus,
    ArrowUpDown,
    RefreshCw,
    Shield,
    FileEdit,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import type { GHIEndorsementType } from '../../types/ghiEndorsement.types'
import { GHI_ENDORSEMENT_TYPE_LABELS } from '../../types/ghiEndorsement.types'

// ============================================================================
// Types
// ============================================================================

interface IEndorsementTypeOption {
    type: GHIEndorsementType
    icon: React.ElementType
    descKey: string
    descFallback: string
    color: string
}

interface IEndorsementTypeSelectorProps {
    selectedType: GHIEndorsementType | null
    onSelect: (type: GHIEndorsementType) => void
    disabled?: boolean
}

// ============================================================================
// Config
// ============================================================================

const ENDORSEMENT_TYPE_OPTIONS: IEndorsementTypeOption[] = [
    {
        type: 'ADDITION',
        icon: UserPlus,
        descKey: 'ghi.endorsement.desc.addition',
        descFallback: 'Add new members or dependents to the group policy',
        color: 'emerald',
    },
    {
        type: 'DELETION',
        icon: UserMinus,
        descKey: 'ghi.endorsement.desc.deletion',
        descFallback: 'Remove existing members from the group policy',
        color: 'rose',
    },
    {
        type: 'SI_CHANGE',
        icon: ArrowUpDown,
        descKey: 'ghi.endorsement.desc.siChange',
        descFallback: 'Modify the sum insured for existing members',
        color: 'blue',
    },
    {
        type: 'PLAN_CHANGE',
        icon: RefreshCw,
        descKey: 'ghi.endorsement.desc.planChange',
        descFallback: 'Switch members between plans within the group',
        color: 'violet',
    },
    {
        type: 'COVERAGE_CHANGE',
        icon: Shield,
        descKey: 'ghi.endorsement.desc.coverageChange',
        descFallback: 'Add or remove coverage options for the group',
        color: 'amber',
    },
    {
        type: 'CORRECTION',
        icon: FileEdit,
        descKey: 'ghi.endorsement.desc.correction',
        descFallback: 'Correct member details like name, age, or relationship',
        color: 'slate',
    },
]

const COLOR_CLASSES: Record<
    string,
    { selected: string; hover: string; icon: string; ring: string }
> = {
    emerald: {
        selected: 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20',
        hover: 'hover:border-emerald-300 dark:hover:border-emerald-700',
        icon: 'text-emerald-600 dark:text-emerald-400',
        ring: 'ring-emerald-500/30',
    },
    rose: {
        selected: 'border-rose-500 bg-rose-50 dark:bg-rose-900/20',
        hover: 'hover:border-rose-300 dark:hover:border-rose-700',
        icon: 'text-rose-600 dark:text-rose-400',
        ring: 'ring-rose-500/30',
    },
    blue: {
        selected: 'border-blue-500 bg-blue-50 dark:bg-blue-900/20',
        hover: 'hover:border-blue-300 dark:hover:border-blue-700',
        icon: 'text-blue-600 dark:text-blue-400',
        ring: 'ring-blue-500/30',
    },
    violet: {
        selected: 'border-violet-500 bg-violet-50 dark:bg-violet-900/20',
        hover: 'hover:border-violet-300 dark:hover:border-violet-700',
        icon: 'text-violet-600 dark:text-violet-400',
        ring: 'ring-violet-500/30',
    },
    amber: {
        selected: 'border-amber-500 bg-amber-50 dark:bg-amber-900/20',
        hover: 'hover:border-amber-300 dark:hover:border-amber-700',
        icon: 'text-amber-600 dark:text-amber-400',
        ring: 'ring-amber-500/30',
    },
    slate: {
        selected: 'border-slate-500 bg-slate-50 dark:bg-slate-800/50',
        hover: 'hover:border-slate-400 dark:hover:border-slate-600',
        icon: 'text-slate-600 dark:text-slate-400',
        ring: 'ring-slate-500/30',
    },
}

// ============================================================================
// Component
// ============================================================================

export const EndorsementTypeSelector: React.FC<
    IEndorsementTypeSelectorProps
> = ({ selectedType, onSelect, disabled = false }) => {
    const { t } = useTranslation()

    return (
        <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                {t('endorsement.selectType', 'Select Endorsement Type')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ENDORSEMENT_TYPE_OPTIONS.map((option) => {
                    const isSelected = selectedType === option.type
                    const colors =
                        COLOR_CLASSES[option.color] || COLOR_CLASSES.slate
                    const Icon = option.icon

                    return (
                        <button
                            key={option.type}
                            type="button"
                            disabled={disabled}
                            onClick={() => onSelect(option.type)}
                            className={clsx(
                                'relative flex flex-col items-start p-4 rounded-xl border-2 transition-all duration-200 text-left',
                                'focus:outline-none focus:ring-2 focus:ring-offset-1',
                                colors.ring,
                                disabled && 'opacity-50 cursor-not-allowed',
                                isSelected
                                    ? clsx(
                                          colors.selected,
                                          'border-2 shadow-sm'
                                      )
                                    : clsx(
                                          'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800',
                                          !disabled && colors.hover,
                                          !disabled &&
                                              'hover:shadow-sm cursor-pointer'
                                      )
                            )}
                        >
                            {/* Selection indicator */}
                            {isSelected && (
                                <div className="absolute top-2 right-2">
                                    <div
                                        className={clsx(
                                            'w-5 h-5 rounded-full flex items-center justify-center',
                                            colors.selected.includes('emerald')
                                                ? 'bg-emerald-500'
                                                : colors.selected.includes(
                                                        'rose'
                                                    )
                                                  ? 'bg-rose-500'
                                                  : colors.selected.includes(
                                                          'blue'
                                                      )
                                                    ? 'bg-blue-500'
                                                    : colors.selected.includes(
                                                            'violet'
                                                        )
                                                      ? 'bg-violet-500'
                                                      : colors.selected.includes(
                                                              'amber'
                                                          )
                                                        ? 'bg-amber-500'
                                                        : 'bg-slate-500'
                                        )}
                                    >
                                        <svg
                                            className="w-3 h-3 text-white"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={3}
                                                d="M5 13l4 4L19 7"
                                            />
                                        </svg>
                                    </div>
                                </div>
                            )}

                            {/* Icon */}
                            <div
                                className={clsx(
                                    'w-10 h-10 rounded-lg flex items-center justify-center mb-3',
                                    isSelected
                                        ? colors.selected
                                        : 'bg-gray-100 dark:bg-slate-700'
                                )}
                            >
                                <Icon
                                    className={clsx('w-5 h-5', colors.icon)}
                                />
                            </div>

                            {/* Label */}
                            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                {GHI_ENDORSEMENT_TYPE_LABELS[option.type]}
                            </span>

                            {/* Description */}
                            <span className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                                {t(option.descKey, option.descFallback)}
                            </span>
                        </button>
                    )
                })}
            </div>
        </div>
    )
}
