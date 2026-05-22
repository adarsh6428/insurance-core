/**
 * ClaimTypeSelector Component
 *
 * Card-based selector for Cashless vs Reimbursement claim types.
 * Shows icon, title, description and selection indicator.
 */
import React from 'react'
import { Shield, Receipt } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// Types
// ============================================================================

interface IClaimTypeSelectorProps {
    value: string
    onChange: (type: 'CASHLESS' | 'REIMBURSEMENT') => void
    error?: string
}

interface IClaimTypeOption {
    key: 'CASHLESS' | 'REIMBURSEMENT'
    icon: React.ReactNode
    titleKey: string
    titleFallback: string
    descKey: string
    descFallback: string
    color: string
    borderColor: string
    bgColor: string
}

// ============================================================================
// Constants
// ============================================================================

const CLAIM_TYPES: IClaimTypeOption[] = [
    {
        key: 'CASHLESS',
        icon: <Shield className="h-8 w-8" />,
        titleKey: 'ghi.employeePortal.cashless',
        titleFallback: 'Cashless',
        descKey: 'ghi.employeePortal.cashlessDesc',
        descFallback:
            'Pre-authorization at network hospital. No upfront payment required.',
        color: 'text-blue-600 dark:text-blue-400',
        borderColor: 'border-blue-500 dark:border-blue-400',
        bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    },
    {
        key: 'REIMBURSEMENT',
        icon: <Receipt className="h-8 w-8" />,
        titleKey: 'ghi.employeePortal.reimbursement',
        titleFallback: 'Reimbursement',
        descKey: 'ghi.employeePortal.reimbursementDesc',
        descFallback:
            'Submit bills after treatment for reimbursement of expenses.',
        color: 'text-emerald-600 dark:text-emerald-400',
        borderColor: 'border-emerald-500 dark:border-emerald-400',
        bgColor: 'bg-emerald-50 dark:bg-emerald-900/20',
    },
]

// ============================================================================
// Component
// ============================================================================

export const ClaimTypeSelector: React.FC<IClaimTypeSelectorProps> = ({
    value,
    onChange,
    error,
}) => {
    const { t } = useTranslation()

    return (
        <div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {CLAIM_TYPES.map((option) => {
                    const isSelected = value === option.key
                    return (
                        <button
                            key={option.key}
                            type="button"
                            onClick={() => onChange(option.key)}
                            className={
                                'relative flex flex-col items-center rounded-xl border-2 p-6 text-center ' +
                                'transition-all hover:shadow-md ' +
                                (isSelected
                                    ? `${option.borderColor} ${option.bgColor} shadow-md`
                                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600')
                            }
                        >
                            {/* Selection indicator */}
                            {isSelected && (
                                <div
                                    className={
                                        'absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full ' +
                                        option.borderColor
                                            .replace('border-', 'bg-')
                                            .split(' ')[0] +
                                        ' text-white'
                                    }
                                >
                                    <svg
                                        className="h-3.5 w-3.5"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={3}
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M5 13l4 4L19 7"
                                        />
                                    </svg>
                                </div>
                            )}

                            {/* Icon */}
                            <div
                                className={
                                    isSelected
                                        ? option.color
                                        : 'text-slate-400 dark:text-slate-500'
                                }
                            >
                                {option.icon}
                            </div>

                            {/* Title */}
                            <h3
                                className={
                                    'mt-3 text-lg font-bold ' +
                                    (isSelected
                                        ? 'text-slate-900 dark:text-slate-100'
                                        : 'text-slate-600 dark:text-slate-400')
                                }
                            >
                                {t(option.titleKey, option.titleFallback)}
                            </h3>

                            {/* Description */}
                            <p
                                className={
                                    'mt-1.5 text-sm ' +
                                    (isSelected
                                        ? 'text-slate-600 dark:text-slate-300'
                                        : 'text-slate-400 dark:text-slate-500')
                                }
                            >
                                {t(option.descKey, option.descFallback)}
                            </p>
                        </button>
                    )
                })}
            </div>

            {error && (
                <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">
                    {error}
                </p>
            )}
        </div>
    )
}
