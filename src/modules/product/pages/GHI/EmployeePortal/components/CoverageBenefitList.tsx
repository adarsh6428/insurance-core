/**
 * CoverageBenefitList Component
 *
 * Displays a list of covered benefits with icons, limits, and sub-limits.
 * Each benefit shows enabled/disabled status with expandable sub-limit details.
 */
import React, { useState } from 'react'
import {
    Check,
    X,
    ChevronDown,
    ChevronUp,
    Stethoscope,
    Pill,
    Truck,
    Baby,
    Eye,
    Syringe,
    Heart,
    Activity,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import type { ICoverageBenefit } from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

interface ICoverageBenefitListProps {
    benefits: ICoverageBenefit[]
    title: string
}

// ============================================================================
// Icon mapping
// ============================================================================

const COVER_ICONS: Record<string, React.ReactNode> = {
    IPD: <Heart className="h-4 w-4" />,
    DAYCARE: <Activity className="h-4 w-4" />,
    PREHOSP: <Stethoscope className="h-4 w-4" />,
    POSTHOSP: <Stethoscope className="h-4 w-4" />,
    AMBULANCE: <Truck className="h-4 w-4" />,
    DOMICILIARY: <Pill className="h-4 w-4" />,
    ORGDONOR: <Heart className="h-4 w-4" />,
    NEWBORN: <Baby className="h-4 w-4" />,
    OPD: <Stethoscope className="h-4 w-4" />,
    DENTAL: <Syringe className="h-4 w-4" />,
    VISION: <Eye className="h-4 w-4" />,
    WELLNESS: <Activity className="h-4 w-4" />,
    MATERNITY: <Baby className="h-4 w-4" />,
}

const DEFAULT_ICON = <Stethoscope className="h-4 w-4" />

// ============================================================================
// Single benefit item
// ============================================================================

const BenefitItem: React.FC<{ benefit: ICoverageBenefit }> = ({ benefit }) => {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)
    const hasSubLimits = benefit.subLimits && benefit.subLimits.length > 0

    return (
        <div
            className={
                'rounded-lg border px-4 py-3 transition-colors ' +
                (benefit.enabled
                    ? 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                    : 'border-slate-100 bg-slate-50 dark:border-slate-700/50 dark:bg-slate-800/50')
            }
        >
            <div className="flex items-start gap-3">
                {/* Icon */}
                <div
                    className={
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ' +
                        (benefit.enabled
                            ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                            : 'bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500')
                    }
                >
                    {COVER_ICONS[benefit.coverCode] || DEFAULT_ICON}
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <p
                                className={
                                    'text-sm font-medium ' +
                                    (benefit.enabled
                                        ? 'text-slate-900 dark:text-slate-100'
                                        : 'text-slate-400 dark:text-slate-500')
                                }
                            >
                                {benefit.coverName}
                            </p>
                            {/* Enabled/Disabled badge */}
                            {benefit.enabled ? (
                                <span className="flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                                    <Check className="h-3 w-3" />
                                    {t('ghi.employeePortal.covered', 'Covered')}
                                </span>
                            ) : (
                                <span className="flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                                    <X className="h-3 w-3" />
                                    {t(
                                        'ghi.employeePortal.notCovered',
                                        'Not Covered'
                                    )}
                                </span>
                            )}
                        </div>

                        {/* Expand toggle */}
                        {hasSubLimits && (
                            <button
                                type="button"
                                onClick={() => setIsExpanded((prev) => !prev)}
                                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                            >
                                {isExpanded ? (
                                    <ChevronUp className="h-4 w-4" />
                                ) : (
                                    <ChevronDown className="h-4 w-4" />
                                )}
                            </button>
                        )}
                    </div>

                    {/* Limit */}
                    {benefit.limits && (
                        <p
                            className={
                                'mt-1 text-xs ' +
                                (benefit.enabled
                                    ? 'text-slate-500 dark:text-slate-400'
                                    : 'text-slate-400 dark:text-slate-500')
                            }
                        >
                            {benefit.limits}
                        </p>
                    )}

                    {/* Sub-limits (expandable) */}
                    {hasSubLimits && isExpanded && (
                        <ul className="mt-2 space-y-1 border-t border-slate-100 pt-2 dark:border-slate-700">
                            {benefit.subLimits?.map((sub, idx) => (
                                <li
                                    key={`${benefit.coverCode}-sub-${idx}`}
                                    className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400"
                                >
                                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    {sub}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Component
// ============================================================================

export const CoverageBenefitList: React.FC<ICoverageBenefitListProps> = ({
    benefits,
    title,
}) => {
    if (!benefits.length) return null

    return (
        <div>
            <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {title}
            </h3>
            <div className="space-y-2">
                {benefits.map((benefit) => (
                    <BenefitItem key={benefit.coverCode} benefit={benefit} />
                ))}
            </div>
        </div>
    )
}
