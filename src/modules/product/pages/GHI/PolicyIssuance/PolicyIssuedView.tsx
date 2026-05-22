import React, { useState } from 'react'
import {
    FileText,
    Users,
    Shield,
    ClipboardList,
    CheckCircle2,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { formatAmount, formatDate } from '@/utils/formatters'

import { usePolicyDocuments } from './hooks/usePolicyDocuments'
import { PolicySchedulePreview } from './components/PolicySchedulePreview'
import { COIGenerator } from './components/COIGenerator'
import { DocumentCard } from './components/DocumentCard'
import { DocumentAccordion } from './components/DocumentAccordion'

// ============================================================================
// Types
// ============================================================================

interface IPolicyIssuedViewProps {
    quotationGroupId?: string
    quotationId?: string
}

// ============================================================================
// Component
// ============================================================================

export const PolicyIssuedView: React.FC<IPolicyIssuedViewProps> = ({
    quotationGroupId,
    quotationId,
}: IPolicyIssuedViewProps) => {
    const { t } = useTranslation()
    const {
        policyData,
        members,
        isLoading,
        downloadState,
        downloadSchedule,
        downloadCOI,
        downloadAllCOIs,
    } = usePolicyDocuments(quotationGroupId, quotationId)

    const [expandedSection, setExpandedSection] = useState<string | null>(
        'schedule'
    )

    if (isLoading) {
        return <SectionLoader size="lg" padding="lg" />
    }

    const toggleSection = (section: string) => {
        setExpandedSection((prev) => (prev === section ? null : section))
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Status Banner */}
            <div className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                <div className="flex-shrink-0 w-10 h-10 bg-emerald-100 dark:bg-emerald-900/40 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                    <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                        {t('ghi.policy.issued', 'Policy Issued')}
                    </p>
                    <p className="text-sm text-emerald-600 dark:text-emerald-400">
                        {t(
                            'ghi.policy.issuedDesc',
                            'Your group health insurance policy has been issued successfully.'
                        )}
                    </p>
                </div>
            </div>

            {/* Policy Info Card */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                <div className="bg-gradient-to-r from-primary-600 to-primary-500 px-6 py-4">
                    <div className="flex items-center gap-3">
                        <Shield className="w-6 h-6 text-white" />
                        <div>
                            <p className="text-primary-100 text-xs uppercase tracking-wider">
                                {t('ghi.policy.number', 'Policy Number')}
                            </p>
                            <p className="text-white font-bold text-lg">
                                {policyData.policyNumber}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <InfoField
                        label={t('ghi.policy.insurer', 'Insurer')}
                        value={policyData.insurerName}
                    />
                    <InfoField
                        label={t('ghi.policy.policyholder', 'Policyholder')}
                        value={policyData.policyholderName}
                    />
                    <InfoField
                        label={t('ghi.policy.period', 'Policy Period')}
                        value={`${formatDate(policyData.policyStartDate)} - ${formatDate(policyData.policyEndDate)}`}
                    />
                    <InfoField
                        label={t('ghi.policy.plan', 'Plan')}
                        value={policyData.planName}
                    />
                    <InfoField
                        label={t('ghi.policy.lives', 'Total Lives')}
                        value={String(policyData.totalLives)}
                    />
                    <InfoField
                        label={t('ghi.policy.premium', 'Total Premium')}
                        value={formatAmount(policyData.totalPremium)}
                        highlight
                    />
                </div>
            </div>

            {/* Documents Section */}
            <div className="space-y-3">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {t('ghi.policy.documents', 'Policy Documents')}
                </h2>

                {/* Policy Schedule */}
                <DocumentAccordion
                    title={t('ghi.policy.policySchedule', 'Policy Schedule')}
                    description={t(
                        'ghi.policy.policyScheduleDesc',
                        'Complete policy schedule with coverage, premium, and member details'
                    )}
                    icon={<FileText className="w-5 h-5" />}
                    isExpanded={expandedSection === 'schedule'}
                    onToggle={() => toggleSection('schedule')}
                >
                    <PolicySchedulePreview
                        policyData={policyData}
                        members={members}
                        isDownloading={downloadState.schedule}
                        onDownload={downloadSchedule}
                    />
                </DocumentAccordion>

                {/* Member Schedule (download only) */}
                <DocumentCard
                    title={t('ghi.policy.memberSchedule', 'Member Schedule')}
                    description={t(
                        'ghi.policy.memberScheduleDesc',
                        'Detailed list of all insured members'
                    )}
                    icon={<Users className="w-5 h-5" />}
                    isDownloading={downloadState.schedule}
                    onDownload={downloadSchedule}
                />

                {/* Certificate of Insurance */}
                <DocumentAccordion
                    title={t(
                        'ghi.policy.coi',
                        'Certificate of Insurance (COI)'
                    )}
                    description={t(
                        'ghi.policy.coiDesc',
                        'Individual certificates for each insured member'
                    )}
                    icon={<ClipboardList className="w-5 h-5" />}
                    isExpanded={expandedSection === 'coi'}
                    onToggle={() => toggleSection('coi')}
                >
                    <COIGenerator
                        members={members}
                        downloadState={downloadState}
                        onDownloadCOI={downloadCOI}
                        onDownloadAllCOIs={downloadAllCOIs}
                    />
                </DocumentAccordion>

                {/* Benefit Summary (download only) */}
                <DocumentCard
                    title={t('ghi.policy.benefitSummary', 'Benefit Summary')}
                    description={t(
                        'ghi.policy.benefitSummaryDesc',
                        'Summary of all covered benefits and limits'
                    )}
                    icon={<Shield className="w-5 h-5" />}
                    isDownloading={downloadState.schedule}
                    onDownload={downloadSchedule}
                />
            </div>
        </div>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

const InfoField: React.FC<{
    label: string
    value: string
    highlight?: boolean
}> = ({ label, value, highlight = false }) => (
    <div
        className={`p-3 rounded-lg ${highlight ? 'bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-800' : 'bg-gray-50 dark:bg-slate-700'}`}
    >
        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
            {label}
        </p>
        <p
            className={`font-semibold truncate ${highlight ? 'text-primary-700 dark:text-primary-300' : 'text-gray-900 dark:text-white'}`}
        >
            {value}
        </p>
    </div>
)
