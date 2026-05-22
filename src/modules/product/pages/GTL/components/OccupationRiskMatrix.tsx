/**
 * OccupationRiskMatrix -- Occupation class risk display grid for GTL UW Review.
 *
 * Shows the distribution of members/lives across occupation classes (I-IV),
 * their risk characteristics, and any hazardous occupation flags.
 *
 * GTL-specific: Occupation class is a key underwriting factor. Higher classes
 * (III/IV) indicate hazardous occupations with higher mortality risk.
 */
import clsx from 'clsx'
import { HardHat, AlertTriangle, Users, Shield } from 'lucide-react'
import React, { useMemo } from 'react'

import { SectionCard } from '@/components/ui/SectionCard'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import {
    GTL_OCCUPATION_CLASS_LABELS,
    GTL_OCCUPATION_CLASSES,
} from '../constants/gtl'
import type { IGTLUWDemographyRow } from '../types/gtlUW.types'

// =============================================================================
// Types
// =============================================================================

interface IOccupationRiskMatrixProps {
    occupationClassMix: Record<string, number>
    demography?: IGTLUWDemographyRow[]
    totalLives: number
    totalSA: number
}

interface IOccClassData {
    classCode: string
    label: string
    lives: number
    percentage: number
    totalSA: number
    avgSA: number
    riskLevel: 'low' | 'moderate' | 'high' | 'hazardous'
}

// =============================================================================
// Constants
// =============================================================================

const RISK_LEVELS: Record<string, 'low' | 'moderate' | 'high' | 'hazardous'> = {
    CLASS1: 'low',
    CLASS2: 'moderate',
    CLASS3: 'high',
    CLASS4: 'hazardous',
}

const RISK_COLORS: Record<
    string,
    {
        bg: string
        border: string
        text: string
        bar: string
        icon: string
    }
> = {
    low: {
        bg: 'bg-emerald-50 dark:bg-emerald-900/10',
        border: 'border-emerald-200/60 dark:border-emerald-700/40',
        text: 'text-emerald-700 dark:text-emerald-400',
        bar: 'bg-emerald-500',
        icon: 'text-emerald-500',
    },
    moderate: {
        bg: 'bg-blue-50 dark:bg-blue-900/10',
        border: 'border-blue-200/60 dark:border-blue-700/40',
        text: 'text-blue-700 dark:text-blue-400',
        bar: 'bg-blue-500',
        icon: 'text-blue-500',
    },
    high: {
        bg: 'bg-amber-50 dark:bg-amber-900/10',
        border: 'border-amber-200/60 dark:border-amber-700/40',
        text: 'text-amber-700 dark:text-amber-400',
        bar: 'bg-amber-500',
        icon: 'text-amber-500',
    },
    hazardous: {
        bg: 'bg-red-50 dark:bg-red-900/10',
        border: 'border-red-200/60 dark:border-red-700/40',
        text: 'text-red-700 dark:text-red-400',
        bar: 'bg-red-500',
        icon: 'text-red-500',
    },
}

const RISK_LABELS: Record<string, string> = {
    low: 'Low Risk',
    moderate: 'Moderate Risk',
    high: 'High Risk',
    hazardous: 'Hazardous',
}

// =============================================================================
// Component
// =============================================================================

export const OccupationRiskMatrix: React.FC<IOccupationRiskMatrixProps> = ({
    occupationClassMix,
    demography,
    totalLives,
    totalSA,
}) => {
    const { t } = useTranslation()

    const classData = useMemo<IOccClassData[]>(() => {
        const allClasses = [
            GTL_OCCUPATION_CLASSES.CLASS_1,
            GTL_OCCUPATION_CLASSES.CLASS_2,
            GTL_OCCUPATION_CLASSES.CLASS_3,
            GTL_OCCUPATION_CLASSES.CLASS_4,
        ]

        return allClasses.map((classCode) => {
            const lives = occupationClassMix[classCode] || 0
            const percentage = totalLives > 0 ? (lives / totalLives) * 100 : 0

            let classSA = 0
            if (demography) {
                for (const row of demography) {
                    if (row.occupationClass === classCode) {
                        classSA += row.sumAssured * row.count
                    }
                }
            }

            const avgSA = lives > 0 ? classSA / lives : 0

            return {
                classCode,
                label: GTL_OCCUPATION_CLASS_LABELS[classCode] || classCode,
                lives,
                percentage,
                totalSA: classSA,
                avgSA,
                riskLevel: RISK_LEVELS[classCode] || 'moderate',
            }
        })
    }, [occupationClassMix, demography, totalLives])

    const hasHighRisk = useMemo(
        () =>
            classData.some(
                (c) =>
                    (c.riskLevel === 'high' || c.riskLevel === 'hazardous') &&
                    c.lives > 0
            ),
        [classData]
    )

    return (
        <div className="space-y-5">
            {/* Warning Banner for High/Hazardous */}
            {hasHighRisk && (
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-50/50 dark:bg-amber-900/10 border border-amber-200/60 dark:border-amber-700/40">
                    <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400 flex-shrink-0" />
                    <span className="text-xs text-amber-700 dark:text-amber-300">
                        {t(
                            'gtl.uw.occupation.highRiskWarning',
                            'This group contains members in high-risk or hazardous occupation classes. Additional loading may apply.'
                        )}
                    </span>
                </div>
            )}

            {/* Occupation Class Cards */}
            <SectionCard
                icon={HardHat}
                iconColor="text-primary-600 dark:text-primary-400"
                title={t(
                    'gtl.uw.occupation.riskMatrix',
                    'Occupation Risk Matrix'
                )}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {classData.map((data) => {
                        const colors = RISK_COLORS[data.riskLevel]
                        return (
                            <div
                                key={data.classCode}
                                className={clsx(
                                    'rounded-xl border p-4 transition-all',
                                    data.lives > 0
                                        ? `${colors.bg} ${colors.border}`
                                        : 'bg-slate-50/50 border-slate-200/30 dark:bg-slate-800/30 dark:border-slate-700/30 opacity-60'
                                )}
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <HardHat
                                            className={clsx(
                                                'w-4 h-4',
                                                data.lives > 0
                                                    ? colors.icon
                                                    : 'text-slate-400'
                                            )}
                                        />
                                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                            {data.label}
                                        </span>
                                    </div>
                                    <span
                                        className={clsx(
                                            'text-[10px] font-medium px-2 py-0.5 rounded-full',
                                            colors.bg,
                                            colors.text
                                        )}
                                    >
                                        {RISK_LABELS[data.riskLevel]}
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                            {data.lives}
                                        </span>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                            {t(
                                                'gtl.uw.occupation.lives',
                                                'Lives'
                                            )}
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                            {data.percentage.toFixed(1)}%
                                        </span>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                            {t(
                                                'gtl.uw.occupation.ofTotal',
                                                'of Total'
                                            )}
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                            {formatCurrency(data.avgSA)}
                                        </span>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                            {t(
                                                'gtl.uw.occupation.avgSA',
                                                'Avg SA'
                                            )}
                                        </p>
                                    </div>
                                </div>

                                {/* Proportion Bar */}
                                <div className="mt-3">
                                    <div className="w-full h-1.5 rounded-full bg-slate-200/60 dark:bg-slate-700/40 overflow-hidden">
                                        <div
                                            className={clsx(
                                                'h-full rounded-full transition-all',
                                                colors.bar
                                            )}
                                            style={{
                                                width: `${Math.min(data.percentage, 100)}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </SectionCard>

            {/* Summary Row */}
            <div className="grid grid-cols-3 gap-4">
                <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 p-4 text-center">
                    <Users className="w-5 h-5 text-primary-500 mx-auto mb-1" />
                    <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                        {totalLives}
                    </span>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        {t('gtl.uw.occupation.totalLives', 'Total Lives')}
                    </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 p-4 text-center">
                    <Shield className="w-5 h-5 text-primary-500 mx-auto mb-1" />
                    <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                        {formatCurrency(totalSA)}
                    </span>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        {t('gtl.uw.occupation.totalSA', 'Total SA')}
                    </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 p-4 text-center">
                    <HardHat className="w-5 h-5 text-primary-500 mx-auto mb-1" />
                    <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                        {classData.filter((c) => c.lives > 0).length}
                    </span>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        {t('gtl.uw.occupation.activeClasses', 'Active Classes')}
                    </p>
                </div>
            </div>
        </div>
    )
}
