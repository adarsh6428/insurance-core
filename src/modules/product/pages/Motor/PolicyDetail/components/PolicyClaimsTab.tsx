/**
 * PolicyClaimsTab
 *
 * Claims KPI cards + filter bar + claims table + intimate claim CTA.
 */
import { Filter, Plus } from 'lucide-react'
import React, { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { PATHS } from '@/routes/paths'
import { formatDate } from '@/utils/formatters'

import { ClaimStatusBadge } from '../../ClaimsWorkspace/components/ClaimStatusBadge'
import { MOTOR_CLAIM_STATUS_OPTIONS } from '../../types/motor.types'
import type {
    IMotorPolicy,
    IMotorClaimsKPI,
    MotorClaimStatus,
} from '../../types/motor.types'

// ============================================================================
// KPI Card
// ============================================================================

const KPICard: React.FC<{
    label: string
    value: string | number
    color: string
}> = ({ label, value, color }) => (
    <div
        className={`rounded-lg border-l-4 ${color} bg-white p-3 shadow-sm dark:bg-slate-800`}
    >
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
            {value}
        </p>
    </div>
)

// ============================================================================
// Component
// ============================================================================

interface IPolicyClaimsTabProps {
    data: IMotorPolicy
    claimsKPI: IMotorClaimsKPI
    statusFilter: MotorClaimStatus | ''
    onStatusFilterChange: (val: MotorClaimStatus | '') => void
    policyId: string
}

export const PolicyClaimsTab: React.FC<IPolicyClaimsTabProps> = ({
    data,
    claimsKPI,
    statusFilter,
    onStatusFilterChange,
    policyId,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const filtered = useMemo(() => {
        if (!statusFilter) return data.claims
        return data.claims.filter((c) => c.claimStatus === statusFilter)
    }, [data.claims, statusFilter])

    return (
        <div className="space-y-4">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <KPICard
                    label={t('motor.policyDetail.totalClaims', 'Total Claims')}
                    value={claimsKPI.totalClaims}
                    color="border-l-blue-500"
                />
                <KPICard
                    label={t('motor.policyDetail.openClaims', 'Open Claims')}
                    value={claimsKPI.openClaims}
                    color="border-l-amber-500"
                />
                <KPICard
                    label={t('motor.policyDetail.underSurvey', 'Under Survey')}
                    value={claimsKPI.underSurvey}
                    color="border-l-violet-500"
                />
                <KPICard
                    label={t('motor.policyDetail.totalPaid', 'Total Paid')}
                    value={formatCurrency(claimsKPI.totalPaidAmount)}
                    color="border-l-emerald-500"
                />
            </div>

            {/* Filter + Intimate Button */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="relative">
                    <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                        value={statusFilter}
                        onChange={(e) =>
                            onStatusFilterChange(
                                e.target.value as MotorClaimStatus | ''
                            )
                        }
                        className="rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-700 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                        {MOTOR_CLAIM_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.value === ''
                                    ? t(
                                          'motor.policyDetail.allStatuses',
                                          'All Statuses'
                                      )
                                    : opt.label}
                            </option>
                        ))}
                    </select>
                </div>
                <Button
                    size="sm"
                    onClick={() =>
                        navigate(
                            `${PATHS.PRODUCT.MOTOR_CLAIM_INTIMATE}?policyId=${policyId}`
                        )
                    }
                    className="px-4! py-2! text-sm! font-medium!"
                >
                    <Plus className="w-4 h-4 inline mr-1.5" />
                    {t(
                        'motor.policyDetail.intimateClaim',
                        '+ Intimate New Claim'
                    )}
                </Button>
            </div>

            {/* Claims Table */}
            {filtered.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80">
                                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                    Claim No.
                                </th>
                                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                    Type
                                </th>
                                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                    Loss Type
                                </th>
                                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                    Date of Loss
                                </th>
                                <th className="px-4 py-3 text-right font-medium text-slate-500 dark:text-slate-400">
                                    Claim Amount
                                </th>
                                <th className="px-4 py-3 text-right font-medium text-slate-500 dark:text-slate-400">
                                    Approved
                                </th>
                                <th className="px-4 py-3 text-center font-medium text-slate-500 dark:text-slate-400">
                                    Status
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((claim) => (
                                <tr
                                    key={claim.claimId}
                                    className="cursor-pointer border-b border-slate-100 hover:bg-slate-50/50 dark:border-slate-800 dark:hover:bg-slate-700/30"
                                    onClick={() =>
                                        navigate(
                                            PATHS.PRODUCT.MOTOR_CLAIM_DETAIL.replace(
                                                ':claimId',
                                                claim.claimId
                                            )
                                        )
                                    }
                                >
                                    <td className="px-4 py-3 font-medium text-primary-600 dark:text-primary-400">
                                        {claim.claimNumber}
                                    </td>
                                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                        {claim.claimType}
                                    </td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                        {claim.lossType.replace(/_/g, ' ')}
                                    </td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                        {formatDate(claim.dateOfLoss)}
                                    </td>
                                    <td className="px-4 py-3 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                        {formatCurrency(claim.claimAmount)}
                                    </td>
                                    <td className="px-4 py-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                                        {claim.approvedAmount > 0
                                            ? formatCurrency(
                                                  claim.approvedAmount
                                              )
                                            : '—'}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <ClaimStatusBadge
                                            status={claim.claimStatus}
                                            size="sm"
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'motor.policyDetail.noClaims',
                            'No claims match the selected filter.'
                        )}
                    </p>
                </div>
            )}
        </div>
    )
}
