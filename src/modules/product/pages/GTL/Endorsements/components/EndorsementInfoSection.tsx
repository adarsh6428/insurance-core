/**
 * EndorsementInfoSection - Display endorsement metadata
 * Shows policy ID, effective date, type, status, members, and premium impact
 */
import { clsx } from 'clsx'
import { Users, AlertTriangle } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import { GTL_OCCUPATION_CLASS_LABELS } from '../../constants/gtl'
import type { IGTLEndorsementRequest } from '../../services/gtlEndorsementService'

import { EndorsementPremiumPreview } from './EndorsementPremiumPreview'
import { EndorsementTimeline } from './EndorsementTimeline'

// ============================================================================
// Sub-components
// ============================================================================

interface IInfoCardProps {
    label: string
    value: string | number | undefined
}

const InfoCard: React.FC<IInfoCardProps> = ({ label, value }) => (
    <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700">
        <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
            {value ?? '-'}
        </p>
    </div>
)

// ============================================================================
// Types
// ============================================================================

interface IEndorsementInfoSectionProps {
    endorsement: IGTLEndorsementRequest
}

// ============================================================================
// Component
// ============================================================================

export const EndorsementInfoSection: React.FC<IEndorsementInfoSectionProps> = ({
    endorsement,
}) => {
    const { t } = useTranslation()

    return (
        <>
            {/* Info cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                <InfoCard
                    label={t('gtl.endorsement.policyId', 'Policy ID')}
                    value={endorsement.policyid}
                />
                <InfoCard
                    label={t('gtl.endorsement.effectiveDate', 'Effective Date')}
                    value={endorsement.effectiveDate}
                />
                <InfoCard
                    label={t('gtl.endorsement.memberCount', 'Members')}
                    value={endorsement.members.length}
                />
                <InfoCard
                    label={t('gtl.endorsement.submittedBy', 'Submitted By')}
                    value={endorsement.submittedBy}
                />
            </div>

            {/* Remarks */}
            {endorsement.remarks && (
                <div className="mb-6 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
                    <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                        <div>
                            <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                                {t('gtl.endorsement.remarks', 'Remarks')}
                            </p>
                            <p className="text-sm text-amber-800 dark:text-amber-300 mt-0.5">
                                {endorsement.remarks}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Main content grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Members + Premium (2/3 width) */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Members */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
                        <div className="flex items-center gap-2 mb-4">
                            <Users className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                {t('gtl.endorsement.memberList', 'Member List')}
                            </h3>
                        </div>

                        {endorsement.members.length === 0 ? (
                            <p className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">
                                {t(
                                    'gtl.endorsement.noMembers',
                                    'No members in this endorsement'
                                )}
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-gray-200 dark:border-slate-700">
                                            <th className="text-left py-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                                                #
                                            </th>
                                            <th className="text-left py-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                                                {t(
                                                    'gtl.endorsement.name',
                                                    'Name'
                                                )}
                                            </th>
                                            <th className="text-left py-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                                                {t(
                                                    'gtl.endorsement.action',
                                                    'Action'
                                                )}
                                            </th>
                                            <th className="text-left py-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                                                {t(
                                                    'gtl.endorsement.employeeId',
                                                    'Employee ID'
                                                )}
                                            </th>
                                            <th className="text-right py-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                                                {t(
                                                    'gtl.endorsement.sumAssured',
                                                    'Sum Assured'
                                                )}
                                            </th>
                                            <th className="text-left py-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                                                {t(
                                                    'gtl.endorsement.occupationClass',
                                                    'Occ. Class'
                                                )}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                                        {endorsement.members.map((member) => (
                                            <tr key={member.serialNo}>
                                                <td className="py-2 text-gray-700 dark:text-gray-300">
                                                    {member.serialNo}
                                                </td>
                                                <td className="py-2 text-gray-900 dark:text-gray-100 font-medium">
                                                    {member.memberData
                                                        .insuredName || '-'}
                                                </td>
                                                <td className="py-2">
                                                    <span
                                                        className={clsx(
                                                            'text-xs px-2 py-0.5 rounded-full font-medium',
                                                            member.action ===
                                                                'ADD'
                                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                                : member.action ===
                                                                    'DELETE'
                                                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                                                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                                        )}
                                                    >
                                                        {member.action}
                                                    </span>
                                                </td>
                                                <td className="py-2 text-gray-700 dark:text-gray-300">
                                                    {member.memberData
                                                        .employeeId || '-'}
                                                </td>
                                                <td className="py-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                                                    {member.memberData
                                                        .sumAssured
                                                        ? formatAmount(
                                                              member.memberData
                                                                  .sumAssured
                                                          )
                                                        : '-'}
                                                </td>
                                                <td className="py-2 text-gray-700 dark:text-gray-300">
                                                    {member.memberData
                                                        .occupationClass
                                                        ? GTL_OCCUPATION_CLASS_LABELS[
                                                              member.memberData
                                                                  .occupationClass
                                                          ] ||
                                                          member.memberData
                                                              .occupationClass
                                                        : '-'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Validation errors */}
                        {endorsement.members.some(
                            (m) => m.validationErrors?.length
                        ) && (
                            <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-900/10 border border-rose-200 dark:border-rose-800">
                                <p className="text-xs font-medium text-rose-700 dark:text-rose-400 mb-1">
                                    {t(
                                        'gtl.endorsement.validationErrors',
                                        'Validation Errors'
                                    )}
                                </p>
                                {endorsement.members
                                    .filter((m) => m.validationErrors?.length)
                                    .map((m) => (
                                        <div
                                            key={m.serialNo}
                                            className="text-xs text-rose-600 dark:text-rose-400"
                                        >
                                            <span className="font-medium">
                                                #{m.serialNo}{' '}
                                                {m.memberData.insuredName}:
                                            </span>{' '}
                                            {m.validationErrors?.join(', ')}
                                        </div>
                                    ))}
                            </div>
                        )}
                    </div>

                    {/* Premium Impact */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-4">
                            {t(
                                'gtl.endorsement.premiumImpact',
                                'Premium Impact'
                            )}
                        </h3>
                        <EndorsementPremiumPreview
                            premiumImpact={endorsement.premiumImpact || null}
                        />
                    </div>
                </div>

                {/* Timeline (1/3 width) */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
                    <EndorsementTimeline endorsement={endorsement} />
                </div>
            </div>
        </>
    )
}
