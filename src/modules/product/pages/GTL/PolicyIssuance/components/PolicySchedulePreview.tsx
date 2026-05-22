/**
 * PolicySchedulePreview - Condensed preview of the GTL policy schedule before download.
 *
 * Shows policy details, coverage summary (Base GTL + riders),
 * premium breakdown, member count, total SA, and a download button.
 */
import {
    Download,
    Loader2,
    FileText,
    Shield,
    Users,
    CreditCard,
} from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'

import { GTL_OCCUPATION_CLASS_LABELS } from '../../constants/gtl'
import type { IGTLMemberRecord } from '../../types/gtl.types'
import type { IGTLPolicyData } from '../hooks/usePolicyDocuments'

// ============================================================================
// Types
// ============================================================================

interface IPolicySchedulePreviewProps {
    policyData: IGTLPolicyData
    members: IGTLMemberRecord[]
    isDownloading: boolean
    onDownload: () => void
}

// ============================================================================
// Component
// ============================================================================

export const PolicySchedulePreview: React.FC<IPolicySchedulePreviewProps> = ({
    policyData,
    members,
    isDownloading,
    onDownload,
}) => {
    const { t } = useTranslation()

    const memberSummary = useMemo(() => {
        const occupationCounts: Record<string, number> = {}
        for (const member of members) {
            const occClass = member.occupationClass
            occupationCounts[occClass] = (occupationCounts[occClass] || 0) + 1
        }
        return Object.entries(occupationCounts).map(([occClass, count]) => ({
            label: GTL_OCCUPATION_CLASS_LABELS[occClass] ?? occClass,
            count,
        }))
    }, [members])

    return (
        <div className="space-y-4">
            {/* Policy Details */}
            <PreviewSection
                icon={<FileText className="w-4 h-4" />}
                title={t('gtl.policyIssuance.policyDetails', 'Policy Details')}
            >
                <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                    <PreviewField
                        label={t('gtl.policyIssuance.policyNo', 'Policy No.')}
                        value={policyData.policyNumber}
                    />
                    <PreviewField
                        label={t('gtl.policyIssuance.plan', 'Plan')}
                        value={policyData.planName}
                    />
                    <PreviewField
                        label={t(
                            'gtl.policyIssuance.policyholder',
                            'Policyholder'
                        )}
                        value={policyData.policyholderName}
                    />
                    <PreviewField
                        label={t('gtl.policyIssuance.insurer', 'Insurer')}
                        value={policyData.insurerName}
                    />
                    <PreviewField
                        label={t('gtl.policyIssuance.period', 'Period')}
                        value={`${formatDate(policyData.policyStartDate)} - ${formatDate(policyData.policyEndDate)}`}
                    />
                    <PreviewField
                        label={t('gtl.policyIssuance.saType', 'SA Type')}
                        value={policyData.saType}
                    />
                    <PreviewField
                        label={t(
                            'gtl.policyIssuance.totalSA',
                            'Total Sum Assured'
                        )}
                        value={formatAmount(policyData.totalSumAssured)}
                    />
                    {policyData.freeCoverLimit && (
                        <PreviewField
                            label={t(
                                'gtl.policyIssuance.fcl',
                                'Free Cover Limit'
                            )}
                            value={formatAmount(policyData.freeCoverLimit)}
                        />
                    )}
                </div>
            </PreviewSection>

            {/* Coverage Summary */}
            <PreviewSection
                icon={<Shield className="w-4 h-4" />}
                title={t(
                    'gtl.policyIssuance.coverageSummary',
                    'Coverage Summary'
                )}
            >
                <div className="space-y-1">
                    {policyData.coverages.map((cover) => (
                        <div
                            key={cover.coverCode}
                            className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-slate-700 last:border-0"
                        >
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                                {cover.coverName}
                            </span>
                            <div className="flex items-center gap-4">
                                {cover.ratePerMille !== undefined && (
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                        {cover.ratePerMille}{' '}
                                        {t(
                                            'gtl.policyIssuance.perMille',
                                            'per mille'
                                        )}
                                    </span>
                                )}
                                <span className="text-sm font-medium text-gray-900 dark:text-white">
                                    {formatAmount(cover.sumAssured)}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </PreviewSection>

            {/* Premium Summary */}
            <PreviewSection
                icon={<CreditCard className="w-4 h-4" />}
                title={t(
                    'gtl.policyIssuance.premiumSummary',
                    'Premium Summary'
                )}
            >
                <div className="space-y-1">
                    {policyData.premiumBreakdown.map((item) => (
                        <div
                            key={item.label}
                            className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-slate-700 last:border-0"
                        >
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                                {item.label}
                            </span>
                            <span
                                className={`text-sm font-medium ${item.amount < 0 ? 'text-green-600 dark:text-green-400' : 'text-gray-900 dark:text-white'}`}
                            >
                                {item.amount < 0 ? '-' : ''}
                                {formatAmount(Math.abs(item.amount))}
                            </span>
                        </div>
                    ))}
                    <div className="flex items-center justify-between pt-2 border-t-2 border-primary-200 dark:border-primary-800">
                        <span className="text-sm font-bold text-primary-700 dark:text-primary-300">
                            {t(
                                'gtl.policyIssuance.totalPremium',
                                'Total Premium'
                            )}
                        </span>
                        <span className="text-sm font-bold text-primary-700 dark:text-primary-300">
                            {formatAmount(policyData.totalPremium)}
                        </span>
                    </div>
                </div>
            </PreviewSection>

            {/* Member Summary */}
            <PreviewSection
                icon={<Users className="w-4 h-4" />}
                title={t('gtl.policyIssuance.memberSummary', 'Member Summary')}
            >
                <div className="flex flex-wrap gap-3">
                    {memberSummary.map((item) => (
                        <div
                            key={item.label}
                            className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-slate-700 rounded-lg"
                        >
                            <span className="text-sm text-gray-600 dark:text-gray-300">
                                {item.label}
                            </span>
                            <span className="text-sm font-bold text-gray-900 dark:text-white bg-gray-200 dark:bg-slate-600 px-2 py-0.5 rounded-full">
                                {item.count}
                            </span>
                        </div>
                    ))}
                    <div className="flex items-center gap-2 px-3 py-2 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                        <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
                            {t('gtl.policyIssuance.totalLives', 'Total Lives')}
                        </span>
                        <span className="text-sm font-bold text-primary-700 dark:text-primary-300 bg-primary-100 dark:bg-primary-900/40 px-2 py-0.5 rounded-full">
                            {members.length}
                        </span>
                    </div>
                </div>
            </PreviewSection>

            {/* Download Button */}
            <button
                onClick={onDownload}
                disabled={isDownloading}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isDownloading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                    <Download className="w-5 h-5" />
                )}
                {isDownloading
                    ? t('gtl.policyIssuance.generating', 'Generating...')
                    : t(
                          'gtl.policyIssuance.downloadFullSchedule',
                          'Download Full Schedule'
                      )}
            </button>
        </div>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

const PreviewSection: React.FC<{
    icon: React.ReactNode
    title: string
    children: React.ReactNode
}> = ({ icon, title, children }) => (
    <div className="p-4 bg-gray-50 dark:bg-slate-700/80 rounded-lg">
        <div className="flex items-center gap-2 mb-3">
            <span className="text-primary-600 dark:text-primary-400">
                {icon}
            </span>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                {title}
            </h3>
        </div>
        {children}
    </div>
)

const PreviewField: React.FC<{ label: string; value: string }> = ({
    label,
    value,
}) => (
    <div>
        <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
            {value}
        </p>
    </div>
)
