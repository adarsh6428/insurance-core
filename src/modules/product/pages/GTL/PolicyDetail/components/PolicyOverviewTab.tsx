/**
 * PolicyOverviewTab
 *
 * Policy info, group profile, SA configuration.
 * Uses SectionCard + InfoItem pattern from UWPolicyConfigSubTab.
 */
import React from 'react'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'

import type { IPolicyOverview, IGroupProfile, ISAConfig } from '../types'

// ============================================================================
// Sub-components
// ============================================================================

const SectionCard: React.FC<{ title: string; children: React.ReactNode }> = ({
    title,
    children,
}) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <h4 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
            {title}
        </h4>
        <div className="space-y-2">{children}</div>
    </div>
)

const InfoItem: React.FC<{ label: string; value: string | number }> = ({
    label,
    value,
}) => (
    <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">
            {label}
        </span>
        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {String(value)}
        </span>
    </div>
)

// ============================================================================
// Component
// ============================================================================

interface IPolicyOverviewTabProps {
    overview: IPolicyOverview
    groupProfile: IGroupProfile
    saConfig: ISAConfig
}

export const PolicyOverviewTab: React.FC<IPolicyOverviewTabProps> = ({
    overview,
    groupProfile,
    saConfig,
}) => {
    const { t } = useTranslation()

    return (
        <div className="space-y-6">
            {/* Policy Info + RM/IMD */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SectionCard
                    title={t(
                        'gtl.policyDetail.policyInfo',
                        'Policy Information'
                    )}
                >
                    <InfoItem
                        label="Policy Number"
                        value={overview.policyNumber}
                    />
                    <InfoItem
                        label="Policyholder"
                        value={overview.policyholderName}
                    />
                    <InfoItem label="Insurer" value={overview.insurerName} />
                    <InfoItem
                        label="Policy Period"
                        value={`${formatDate(overview.policyStartDate)} - ${formatDate(overview.policyEndDate)}`}
                    />
                    <InfoItem label="Plan" value={overview.planName} />
                    <InfoItem
                        label="Business Type"
                        value={overview.businessType}
                    />
                    <InfoItem
                        label="Funding Type"
                        value={overview.fundingType}
                    />
                    <InfoItem label="Scheme Type" value={overview.schemeType} />
                </SectionCard>

                <SectionCard
                    title={t('gtl.policyDetail.rmImd', 'RM & IMD Details')}
                >
                    <InfoItem label="RM Name" value={overview.rmName} />
                    <InfoItem label="RM Code" value={overview.rmCode} />
                    <InfoItem label="IMD Name" value={overview.imdName} />
                    <InfoItem label="IMD Code" value={overview.imdCode} />
                </SectionCard>
            </div>

            {/* Group Profile + SA Config */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SectionCard
                    title={t('gtl.policyDetail.groupProfile', 'Group Profile')}
                >
                    <InfoItem
                        label="Total Lives"
                        value={groupProfile.totalLives}
                    />
                    <InfoItem
                        label="Average Salary"
                        value={formatCurrency(groupProfile.avgSalary)}
                    />
                    <InfoItem
                        label="Average Age"
                        value={`${groupProfile.avgAge} yrs`}
                    />
                    <InfoItem label="Industry" value={groupProfile.industry} />
                </SectionCard>

                <SectionCard
                    title={t(
                        'gtl.policyDetail.saConfig',
                        'Sum Assured Configuration'
                    )}
                >
                    <InfoItem label="SA Type" value={saConfig.saType} />
                    <InfoItem
                        label="Total SA"
                        value={formatCurrency(saConfig.totalSA)}
                    />
                    <InfoItem
                        label="Free Cover Limit"
                        value={formatCurrency(saConfig.freeCoverLimit)}
                    />
                    <InfoItem
                        label="Above FCL Count"
                        value={saConfig.aboveFCLCount}
                    />
                    {saConfig.salaryMultiplier && (
                        <InfoItem
                            label="Salary Multiplier"
                            value={`${saConfig.salaryMultiplier}x`}
                        />
                    )}
                </SectionCard>
            </div>

            {/* Occupation Distribution */}
            {groupProfile.occupationDistribution.length > 0 && (
                <SectionCard
                    title={t(
                        'gtl.policyDetail.occupationDist',
                        'Occupation Class Distribution'
                    )}
                >
                    <div className="overflow-hidden rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-slate-50 dark:bg-slate-700/30 text-xs font-medium text-slate-500 dark:text-slate-400">
                                    <th className="py-2 px-3 text-left">
                                        Class
                                    </th>
                                    <th className="py-2 px-3 text-right">
                                        Lives
                                    </th>
                                    <th className="py-2 px-3 text-right">%</th>
                                </tr>
                            </thead>
                            <tbody>
                                {groupProfile.occupationDistribution.map(
                                    (item) => (
                                        <tr
                                            key={item.class}
                                            className="border-t border-slate-100 dark:border-slate-700/50"
                                        >
                                            <td className="py-2 px-3 text-slate-700 dark:text-slate-300 font-medium">
                                                {item.class}
                                            </td>
                                            <td className="py-2 px-3 text-right tabular-nums text-slate-800 dark:text-slate-200">
                                                {item.count}
                                            </td>
                                            <td className="py-2 px-3 text-right tabular-nums text-slate-600 dark:text-slate-400">
                                                {item.percentage}%
                                            </td>
                                        </tr>
                                    )
                                )}
                            </tbody>
                        </table>
                    </div>
                </SectionCard>
            )}
        </div>
    )
}
