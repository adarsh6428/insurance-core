/**
 * PolicyEndorsementsTab
 *
 * Endorsements history table with new endorsement CTA.
 */
import { FileText, Plus } from 'lucide-react'
import React from 'react'
import { useNavigate } from 'react-router-dom'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { formatDate } from '@/utils/formatters'

import type { IMotorEndorsement } from '../../types/motor.types'

// ============================================================================
// Status Colors
// ============================================================================

const ENDORSEMENT_STATUS_COLORS: Record<string, string> = {
    PENDING:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    IN_REVIEW:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    APPROVED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

// ============================================================================
// Component
// ============================================================================

interface IPolicyEndorsementsTabProps {
    endorsements: IMotorEndorsement[]
    policyId: string
}

export const PolicyEndorsementsTab: React.FC<IPolicyEndorsementsTabProps> = ({
    endorsements,
    policyId,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    return (
        <div className="space-y-4">
            {/* Header + CTA */}
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t(
                        'motor.policyDetail.endorsementHistory',
                        'Endorsement History'
                    )}
                </h3>
                <Button
                    size="sm"
                    onClick={() =>
                        navigate(`/product/motor/endorsement/new/${policyId}`)
                    }
                    className="px-4! py-2! text-sm! font-medium!"
                >
                    <Plus className="w-4 h-4 inline mr-1.5" />
                    {t(
                        'motor.policyDetail.newEndorsement',
                        '+ New Endorsement'
                    )}
                </Button>
            </div>

            {endorsements.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16">
                    <FileText className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'motor.policyDetail.noEndorsements',
                            'No Endorsements'
                        )}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {t(
                            'motor.policyDetail.noEndorsementsDesc',
                            'Endorsement history will appear here.'
                        )}
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                <th className="py-2.5 px-4 text-left">
                                    Endorsement No.
                                </th>
                                <th className="py-2.5 px-4 text-left">Type</th>
                                <th className="py-2.5 px-4 text-left">
                                    Request Date
                                </th>
                                <th className="py-2.5 px-4 text-left">
                                    Eff. Date
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    Δ Premium
                                </th>
                                <th className="py-2.5 px-4 text-center">
                                    Status
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {endorsements.map((end) => {
                                const statusClass =
                                    ENDORSEMENT_STATUS_COLORS[
                                        end.endorsementStatus
                                    ] || ENDORSEMENT_STATUS_COLORS.PENDING

                                const premiumDelta =
                                    end.additionalPremium - end.refundPremium

                                return (
                                    <tr
                                        key={end.endorsementId}
                                        className="cursor-pointer border-b border-slate-100 hover:bg-slate-50/50 dark:border-slate-800 dark:hover:bg-slate-700/30"
                                        onClick={() =>
                                            navigate(
                                                `/product/motor/endorsement/${end.endorsementId}`
                                            )
                                        }
                                    >
                                        <td className="px-4 py-3 font-medium text-primary-600 dark:text-primary-400">
                                            {end.endorsementNumber}
                                        </td>
                                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                            {end.endorsementType.replace(
                                                /_/g,
                                                ' '
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                            {formatDate(end.requestDate)}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                            {end.effectiveDate
                                                ? formatDate(end.effectiveDate)
                                                : '—'}
                                        </td>
                                        <td
                                            className={`px-4 py-3 text-right tabular-nums font-medium ${
                                                premiumDelta > 0
                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                    : premiumDelta < 0
                                                      ? 'text-red-600 dark:text-red-400'
                                                      : 'text-slate-500 dark:text-slate-400'
                                            }`}
                                        >
                                            {premiumDelta === 0
                                                ? '—'
                                                : premiumDelta > 0
                                                  ? `+${formatCurrency(premiumDelta)}`
                                                  : `-${formatCurrency(Math.abs(premiumDelta))}`}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span
                                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass}`}
                                            >
                                                {end.endorsementStatus}
                                            </span>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
