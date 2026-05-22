/**
 * CoverageSummaryPage
 *
 * Coverage explainer page showing plan details, benefits, add-ons,
 * exclusions, and waiting periods in plain language.
 */
import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import {
    Shield,
    AlertCircle,
    IndianRupee,
    Users,
    ChevronDown,
    ChevronUp,
    Baby,
    Clock,
    XOctagon,
    BedDouble,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { formatAmount } from '@/utils/formatters'

import { useCoverageSummary } from './hooks/useCoverageSummary'
import { CoverageBenefitList } from './components/CoverageBenefitList'

// ============================================================================
// Component
// ============================================================================

export const CoverageSummaryPage: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()
    const [isExclusionsOpen, setIsExclusionsOpen] = useState(false)

    const { coverage, isLoading, error } = useCoverageSummary(groupId)

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    // ---- Empty state ----
    if (!coverage) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.employeePortal.noCoverage',
                            'Coverage Not Available'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.noCoverageDesc',
                            'Coverage details could not be loaded.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-5 p-6">
            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400">
                    {error}
                </div>
            )}

            {/* ---- Header ---- */}
            <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-900/30">
                    <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {t(
                            'ghi.employeePortal.coverageSummary',
                            'Coverage Summary'
                        )}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.coverageSubtitle',
                            'Understand what your plan covers'
                        )}
                    </p>
                </div>
            </div>

            {/* ---- Plan Overview Card ---- */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {coverage.planName}
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-700/50">
                        <IndianRupee className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        <div>
                            <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                                {t(
                                    'ghi.employeePortal.sumInsured',
                                    'Sum Insured'
                                )}
                            </p>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {formatAmount(coverage.sumInsured)}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-700/50">
                        <Users className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                        <div>
                            <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                                {t('ghi.employeePortal.family', 'Family')}
                            </p>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {coverage.familyDefinition}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-700/50">
                        <BedDouble className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        <div>
                            <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                                {t('ghi.employeePortal.roomRent', 'Room Rent')}
                            </p>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {coverage.roomRentLimit ||
                                    t(
                                        'ghi.employeePortal.asPerActuals',
                                        'As per actuals'
                                    )}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-700/50">
                        <IndianRupee className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <div>
                            <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                                {t('ghi.employeePortal.coPay', 'Co-Pay')}
                            </p>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {coverage.coPay ||
                                    t('ghi.employeePortal.nil', 'Nil')}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* ---- Standard Benefits ---- */}
            <CoverageBenefitList
                benefits={coverage.standardBenefits}
                title={t(
                    'ghi.employeePortal.standardBenefits',
                    'Standard Benefits'
                )}
            />

            {/* ---- Maternity Section ---- */}
            {coverage.maternityIncluded && (
                <div className="rounded-xl border border-pink-200 bg-pink-50 p-4 dark:border-pink-900/50 dark:bg-pink-900/10">
                    <div className="flex items-center gap-2">
                        <Baby className="h-5 w-5 text-pink-600 dark:text-pink-400" />
                        <h3 className="text-sm font-semibold text-pink-800 dark:text-pink-300">
                            {t(
                                'ghi.employeePortal.maternityCoverage',
                                'Maternity Coverage'
                            )}
                        </h3>
                    </div>
                    <p className="mt-2 text-sm text-pink-700 dark:text-pink-300/80">
                        {coverage.maternityLimits ||
                            t(
                                'ghi.employeePortal.maternityIncluded',
                                'Maternity coverage is included in your plan.'
                            )}
                    </p>
                </div>
            )}

            {/* ---- Add-Ons ---- */}
            <CoverageBenefitList
                benefits={coverage.addOns}
                title={t('ghi.employeePortal.addOnBenefits', 'Add-On Benefits')}
            />

            {/* ---- Exclusions Accordion ---- */}
            {coverage.exclusions.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <button
                        type="button"
                        onClick={() => setIsExclusionsOpen((prev) => !prev)}
                        className="flex w-full items-center justify-between p-4"
                    >
                        <div className="flex items-center gap-2">
                            <XOctagon className="h-5 w-5 text-rose-500 dark:text-rose-400" />
                            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {t(
                                    'ghi.employeePortal.exclusions',
                                    'Exclusions'
                                )}
                                <span className="ml-2 text-xs font-normal text-slate-400">
                                    ({coverage.exclusions.length}{' '}
                                    {t('ghi.employeePortal.items', 'items')})
                                </span>
                            </h3>
                        </div>
                        {isExclusionsOpen ? (
                            <ChevronUp className="h-5 w-5 text-slate-400" />
                        ) : (
                            <ChevronDown className="h-5 w-5 text-slate-400" />
                        )}
                    </button>
                    {isExclusionsOpen && (
                        <div className="border-t border-slate-100 px-4 pb-4 pt-2 dark:border-slate-700">
                            <ul className="space-y-2">
                                {coverage.exclusions.map((exclusion, idx) => (
                                    <li
                                        key={`excl-${idx}`}
                                        className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400"
                                    >
                                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-300 dark:bg-rose-500" />
                                        {exclusion}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}

            {/* ---- Waiting Periods Table ---- */}
            {coverage.waitingPeriods.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <div className="mb-3 flex items-center gap-2">
                        <Clock className="h-5 w-5 text-amber-500 dark:text-amber-400" />
                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t(
                                'ghi.employeePortal.waitingPeriods',
                                'Waiting Periods'
                            )}
                        </h3>
                    </div>
                    <div className="overflow-hidden rounded-lg border border-slate-100 dark:border-slate-700">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-slate-50 dark:bg-slate-700/50">
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                        {t(
                                            'ghi.employeePortal.condition',
                                            'Condition'
                                        )}
                                    </th>
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                        {t(
                                            'ghi.employeePortal.period',
                                            'Waiting Period'
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                {coverage.waitingPeriods.map((wp, idx) => (
                                    <tr key={`wp-${idx}`}>
                                        <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                                            {wp.condition}
                                        </td>
                                        <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                                            {wp.period}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}
