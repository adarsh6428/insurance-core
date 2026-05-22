/**
 * MemberExpandedRow
 *
 * Inline member detail showing SA, riders, nominees, claims, COI button.
 */
import { Download } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import type { IPolicyMember } from '../types'

// ============================================================================
// Component
// ============================================================================

interface IMemberExpandedRowProps {
    member: IPolicyMember
}

export const MemberExpandedRow: React.FC<IMemberExpandedRowProps> = ({
    member,
}) => {
    const { t } = useTranslation()

    const handleDownloadCOI = () => {
        toast.info(
            t(
                'gtl.policyDetail.coiDownloadStarted',
                'COI download started for {name}'
            ).replace('{name}', member.insuredName)
        )
    }

    return (
        <div className="bg-slate-50 dark:bg-slate-700/20 p-4 rounded-lg space-y-4">
            {/* Member Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        Sum Assured
                    </span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {formatCurrency(member.sumAssured)}
                    </p>
                </div>
                <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        Department
                    </span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {member.department || '--'}
                    </p>
                </div>
                <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        Designation
                    </span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {member.designation || '--'}
                    </p>
                </div>
                <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        Salary
                    </span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {member.salary ? formatCurrency(member.salary) : '--'}
                    </p>
                </div>
                <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        Occupation Class
                    </span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {member.occupationClass || '--'}
                    </p>
                </div>
                <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        Location
                    </span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {member.location || '--'}
                    </p>
                </div>
                <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        Grade
                    </span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {member.grade || '--'}
                    </p>
                </div>
                {member.isAboveFCL && (
                    <div>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            Medical Evidence
                        </span>
                        <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                            {member.medicalEvidenceStatus || 'Required'}
                        </p>
                    </div>
                )}
            </div>

            {/* Active Riders */}
            {member.riders && member.riders.length > 0 && (
                <div>
                    <h5 className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                        Active Riders
                    </h5>
                    <div className="flex flex-wrap gap-2">
                        {member.riders.map((rider) => (
                            <span
                                key={rider.code}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/20 text-xs font-medium text-blue-700 dark:text-blue-400"
                            >
                                {rider.name} —{' '}
                                {formatCurrency(rider.sumAssured)}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Nominees */}
            {member.nominees && member.nominees.length > 0 && (
                <div>
                    <h5 className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                        Nominees
                    </h5>
                    <div className="overflow-hidden rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="bg-slate-100 dark:bg-slate-700/40 text-slate-500 dark:text-slate-400">
                                    <th className="py-1.5 px-3 text-left font-medium">
                                        Name
                                    </th>
                                    <th className="py-1.5 px-3 text-left font-medium">
                                        Relationship
                                    </th>
                                    <th className="py-1.5 px-3 text-right font-medium">
                                        Share %
                                    </th>
                                    <th className="py-1.5 px-3 text-left font-medium">
                                        Minor / Appointee
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {member.nominees.map((nom) => (
                                    <tr
                                        key={nom.name}
                                        className="border-t border-slate-100 dark:border-slate-700/50"
                                    >
                                        <td className="py-1.5 px-3 text-slate-700 dark:text-slate-300 font-medium">
                                            {nom.name}
                                        </td>
                                        <td className="py-1.5 px-3 text-slate-600 dark:text-slate-400">
                                            {nom.relationship}
                                        </td>
                                        <td className="py-1.5 px-3 text-right tabular-nums text-slate-800 dark:text-slate-200">
                                            {nom.sharePercent}%
                                        </td>
                                        <td className="py-1.5 px-3 text-slate-600 dark:text-slate-400">
                                            {nom.isMinor
                                                ? `Minor — ${nom.appointeeName || 'N/A'}`
                                                : '--'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Claim History */}
            <div>
                <h5 className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                    Claim History
                </h5>
                {member.claimHistory && member.claimHistory.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                        {member.claimHistory.map((claim) => (
                            <span
                                key={claim.claimId}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                                    claim.status === 'PAID'
                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'
                                        : claim.status === 'DENIED'
                                          ? 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                                          : 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400'
                                }`}
                            >
                                {claim.claimId} — {claim.status} —{' '}
                                {formatCurrency(claim.amount)}
                            </span>
                        ))}
                    </div>
                ) : (
                    <p className="text-xs text-slate-400 dark:text-slate-500 italic">
                        No claims filed
                    </p>
                )}
            </div>

            {/* COI Download */}
            <div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadCOI}
                    className="text-xs!"
                >
                    <Download className="w-3.5 h-3.5" />
                    Download COI
                </Button>
            </div>
        </div>
    )
}
