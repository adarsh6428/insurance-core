/**
 * ClaimTypeSelector Component (GTL)
 *
 * Card-based selector for death benefit claim types:
 * DEATH, ADB (Accidental Death), CI (Critical Illness), ATPD.
 */
import { Skull, AlertTriangle, Brain, HeartPulse } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// Types
// ============================================================================

type GTLClaimType = 'DEATH' | 'ADB' | 'CI' | 'ATPD'

interface IClaimTypeSelectorProps {
    value: string
    onChange: (type: GTLClaimType) => void
    error?: string
}

interface IClaimTypeOption {
    key: GTLClaimType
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
        key: 'DEATH',
        icon: <Skull className="h-7 w-7" />,
        titleKey: 'gtl.claims.type.death',
        titleFallback: 'Death Claim',
        descKey: 'gtl.claims.type.deathDesc',
        descFallback:
            'Claim for death of insured member due to natural or accidental causes.',
        color: 'text-slate-600 dark:text-slate-400',
        borderColor: 'border-slate-500 dark:border-slate-400',
        bgColor: 'bg-slate-50 dark:bg-slate-900/20',
    },
    {
        key: 'ADB',
        icon: <AlertTriangle className="h-7 w-7" />,
        titleKey: 'gtl.claims.type.adb',
        titleFallback: 'Accidental Death',
        descKey: 'gtl.claims.type.adbDesc',
        descFallback:
            'Accidental Death Benefit rider claim for death due to accident.',
        color: 'text-rose-600 dark:text-rose-400',
        borderColor: 'border-rose-500 dark:border-rose-400',
        bgColor: 'bg-rose-50 dark:bg-rose-900/20',
    },
    {
        key: 'CI',
        icon: <Brain className="h-7 w-7" />,
        titleKey: 'gtl.claims.type.ci',
        titleFallback: 'Critical Illness',
        descKey: 'gtl.claims.type.ciDesc',
        descFallback:
            'Critical Illness rider claim for diagnosis of a listed critical illness.',
        color: 'text-amber-600 dark:text-amber-400',
        borderColor: 'border-amber-500 dark:border-amber-400',
        bgColor: 'bg-amber-50 dark:bg-amber-900/20',
    },
    {
        key: 'ATPD',
        icon: <HeartPulse className="h-7 w-7" />,
        titleKey: 'gtl.claims.type.atpd',
        titleFallback: 'Total Permanent Disability',
        descKey: 'gtl.claims.type.atpdDesc',
        descFallback: 'Accidental Total & Permanent Disability rider claim.',
        color: 'text-violet-600 dark:text-violet-400',
        borderColor: 'border-violet-500 dark:border-violet-400',
        bgColor: 'bg-violet-50 dark:bg-violet-900/20',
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CLAIM_TYPES.map((option) => {
                    const isSelected = value === option.key
                    return (
                        <button
                            key={option.key}
                            type="button"
                            onClick={() => onChange(option.key)}
                            className={
                                'relative flex flex-col items-center rounded-xl border-2 p-5 text-center ' +
                                'transition-all hover:shadow-md ' +
                                (isSelected
                                    ? `${option.borderColor} ${option.bgColor} shadow-md`
                                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600')
                            }
                        >
                            {isSelected && (
                                <div className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-blue-500 text-white">
                                    <svg
                                        className="h-3 w-3"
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
                            <div
                                className={
                                    isSelected
                                        ? option.color
                                        : 'text-slate-400 dark:text-slate-500'
                                }
                            >
                                {option.icon}
                            </div>
                            <h3
                                className={
                                    'mt-2 text-sm font-bold ' +
                                    (isSelected
                                        ? 'text-slate-900 dark:text-slate-100'
                                        : 'text-slate-600 dark:text-slate-400')
                                }
                            >
                                {t(option.titleKey, option.titleFallback)}
                            </h3>
                            <p
                                className={
                                    'mt-1 text-xs ' +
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
