/**
 * ClaimSurveyTab
 * Survey report details including damage assessment table.
 */

import { ClipboardX } from 'lucide-react'
import React from 'react'

import { formatCurrencyByCode } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import type { IMotorFullClaim } from '../../types/motor.types'

// ─── Props ────────────────────────────────────────────────────────────────────

interface ClaimSurveyTabProps {
    claim: IMotorFullClaim
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ClaimSurveyTab: React.FC<ClaimSurveyTabProps> = ({ claim }) => {
    const { t } = useTranslation()
    const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

    if (!claim.surveyReport) {
        return (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-12 text-center">
                <ClipboardX className="w-10 h-10 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t(
                        'motor.claims.survey.empty',
                        'Survey report not yet available.'
                    )}
                </p>
            </div>
        )
    }

    const { surveyReport } = claim

    const totalEstimated = surveyReport.damageAssessment.reduce(
        (sum, row) => sum + row.estimatedCost,
        0
    )
    const totalApproved = surveyReport.damageAssessment.reduce(
        (sum, row) => sum + row.approvedCost,
        0
    )

    return (
        <div className="space-y-6">
            {/* Surveyor Info */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-700 pb-2 mb-4">
                    {t(
                        'motor.claims.survey.surveyorInfo',
                        'Surveyor Information'
                    )}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                            {t(
                                'motor.claims.survey.surveyorName',
                                'Surveyor Name'
                            )}
                        </p>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {surveyReport.surveyorName}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                            {t(
                                'motor.claims.survey.surveyorCode',
                                'Surveyor Code'
                            )}
                        </p>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {surveyReport.surveyorCode}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                            {t(
                                'motor.claims.survey.assignmentDate',
                                'Assignment Date'
                            )}
                        </p>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {surveyReport.assignmentDate}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                            {t('motor.claims.survey.surveyDate', 'Survey Date')}
                        </p>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {surveyReport.surveyDate}
                        </p>
                    </div>
                </div>
            </div>

            {/* Damage Assessment */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700">
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        {t(
                            'motor.claims.survey.damageAssessment',
                            'Damage Assessment'
                        )}
                    </h4>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-slate-700/50">
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                    {t(
                                        'motor.claims.survey.partName',
                                        'Part / Component'
                                    )}
                                </th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                    {t(
                                        'motor.claims.survey.estimatedCost',
                                        'Estimated Cost'
                                    )}
                                </th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                    {t(
                                        'motor.claims.survey.approvedCost',
                                        'Approved Cost'
                                    )}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                            {surveyReport.damageAssessment.map((row) => (
                                <tr
                                    key={row.partName}
                                    className="hover:bg-gray-50 dark:hover:bg-slate-700/30"
                                >
                                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                                        {row.partName}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 text-right">
                                        {fmt(row.estimatedCost)}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 text-right">
                                        {fmt(row.approvedCost)}
                                    </td>
                                </tr>
                            ))}
                            {/* Total row */}
                            <tr className="bg-gray-50 dark:bg-slate-700/50 font-semibold">
                                <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100">
                                    {t('motor.claims.survey.total', 'Total')}
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 text-right">
                                    {fmt(totalEstimated)}
                                </td>
                                <td className="px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400 text-right">
                                    {fmt(totalApproved)}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Remarks & Recommendation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        {t('motor.claims.survey.remarks', 'Surveyor Remarks')}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                        {surveyReport.remarks}
                    </p>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        {t(
                            'motor.claims.survey.recommendation',
                            'Recommendation'
                        )}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                        {surveyReport.recommendation}
                    </p>
                </div>
            </div>
        </div>
    )
}
