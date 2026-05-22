/**
 * GTLPolicyIssuedView - Full policy issuance view for GTL.
 *
 * Shows success banner with policy number, policy info card,
 * policy schedule preview, COI generator, document list,
 * and action buttons (Download All, Back to Workspace).
 */
import {
    FileText,
    Users,
    Shield,
    ClipboardList,
    CheckCircle2,
    AlertCircle,
    ArrowLeft,
    Download,
} from 'lucide-react'
import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'

import { COIGenerator } from './components/COIGenerator'
import { DocumentAccordion } from './components/DocumentAccordion'
import { DocumentCard } from './components/DocumentCard'
import { PolicySchedulePreview } from './components/PolicySchedulePreview'
import { useGTLPolicyDocuments } from './hooks/usePolicyDocuments'

// ============================================================================
// Types
// ============================================================================

interface IGTLPolicyIssuedViewProps {
    quotationGroupId?: string
    quotationId?: string
}

// ============================================================================
// Component
// ============================================================================

export const GTLPolicyIssuedView: React.FC<IGTLPolicyIssuedViewProps> = ({
    quotationGroupId,
    quotationId,
}: IGTLPolicyIssuedViewProps) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { policyId } = useParams<{ policyId: string }>()
    const {
        policyData,
        members,
        isLoading,
        downloadState,
        downloadSchedule,
        downloadCOI,
        downloadAllCOIs,
    } = useGTLPolicyDocuments(quotationGroupId, quotationId)

    const [expandedSection, setExpandedSection] = useState<string | null>(
        'schedule'
    )
    const [isDownloadingAll, setIsDownloadingAll] = useState(false)

    if (!policyId && !quotationGroupId) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t('gtl.policyIssuance.noPolicyId', 'No Policy ID')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'gtl.policyIssuance.noPolicyIdDesc',
                            'A valid policy identifier is required to view this page.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    if (isLoading) {
        return <SectionLoader size="lg" padding="lg" />
    }

    const toggleSection = (section: string) => {
        setExpandedSection((prev) => (prev === section ? null : section))
    }

    const handleDownloadAll = async () => {
        setIsDownloadingAll(true)
        await downloadSchedule()
        await downloadAllCOIs()
        setIsDownloadingAll(false)
    }

    const handleBackToWorkspace = () => {
        navigate('/product/gtl/workspace')
    }

    const enabledRiders = policyData.riders.filter((r) => r.enabled)

    return (
        <ErrorBoundary label="GTL Policy Issued">
            <div className="max-w-4xl mx-auto space-y-6 p-6">
                {/* Success Banner */}
                <div className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                    <div className="flex-shrink-0 w-10 h-10 bg-emerald-100 dark:bg-emerald-900/40 rounded-full flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                        <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                            {t(
                                'gtl.policyIssuance.title',
                                'Policy Issued Successfully'
                            )}
                        </p>
                        <p className="text-sm text-emerald-600 dark:text-emerald-400">
                            {t(
                                'gtl.policyIssuance.subtitle',
                                'Your Group Term Life policy has been issued.'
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
                                    {t(
                                        'gtl.policyIssuance.policyNumber',
                                        'Policy Number'
                                    )}
                                </p>
                                <p className="text-white font-bold text-lg">
                                    {policyData.policyNumber}
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <InfoField
                            label={t('gtl.policyIssuance.insurer', 'Insurer')}
                            value={policyData.insurerName}
                        />
                        <InfoField
                            label={t(
                                'gtl.policyIssuance.policyholder',
                                'Policyholder'
                            )}
                            value={policyData.policyholderName}
                        />
                        <InfoField
                            label={t(
                                'gtl.policyIssuance.period',
                                'Policy Period'
                            )}
                            value={`${formatDate(policyData.policyStartDate)} - ${formatDate(policyData.policyEndDate)}`}
                        />
                        <InfoField
                            label={t('gtl.policyIssuance.plan', 'Plan')}
                            value={policyData.planName}
                        />
                        <InfoField
                            label={t('gtl.policyIssuance.lives', 'Total Lives')}
                            value={String(policyData.totalLives)}
                        />
                        <InfoField
                            label={t(
                                'gtl.policyIssuance.totalSA',
                                'Total Sum Assured'
                            )}
                            value={formatAmount(policyData.totalSumAssured)}
                        />
                        <InfoField
                            label={t(
                                'gtl.policyIssuance.premium',
                                'Total Premium'
                            )}
                            value={formatAmount(policyData.totalPremium)}
                            highlight
                        />
                        <InfoField
                            label={t(
                                'gtl.policyIssuance.riders',
                                'Active Riders'
                            )}
                            value={
                                enabledRiders.length > 0
                                    ? enabledRiders
                                          .map((r) => r.name)
                                          .join(', ')
                                    : t('gtl.policyIssuance.noRiders', 'None')
                            }
                        />
                        {policyData.freeCoverLimit && (
                            <InfoField
                                label={t(
                                    'gtl.policyIssuance.fcl',
                                    'Free Cover Limit'
                                )}
                                value={formatAmount(policyData.freeCoverLimit)}
                            />
                        )}
                    </div>
                </div>

                {/* Documents Section */}
                <div className="space-y-3">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {t('gtl.policyIssuance.documents', 'Policy Documents')}
                    </h2>

                    {/* Policy Schedule */}
                    <DocumentAccordion
                        title={t(
                            'gtl.policyIssuance.policySchedule',
                            'Policy Schedule'
                        )}
                        description={t(
                            'gtl.policyIssuance.policyScheduleDesc',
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
                        title={t(
                            'gtl.policyIssuance.memberSchedule',
                            'Member Schedule'
                        )}
                        description={t(
                            'gtl.policyIssuance.memberScheduleDesc',
                            'Detailed list of all insured members with SA and nomination'
                        )}
                        icon={<Users className="w-5 h-5" />}
                        isDownloading={downloadState.schedule}
                        onDownload={downloadSchedule}
                        documentType="excel"
                        fileSize="~45 KB"
                    />

                    {/* Certificate of Insurance */}
                    <DocumentAccordion
                        title={t(
                            'gtl.policyIssuance.coi',
                            'Certificate of Insurance (COI)'
                        )}
                        description={t(
                            'gtl.policyIssuance.coiDesc',
                            'Individual certificates for each insured member'
                        )}
                        icon={<ClipboardList className="w-5 h-5" />}
                        isExpanded={expandedSection === 'coi'}
                        onToggle={() => toggleSection('coi')}
                        badgeCount={members.length}
                    >
                        <COIGenerator
                            members={members}
                            policyData={policyData}
                            downloadState={downloadState}
                            onDownloadCOI={downloadCOI}
                            onDownloadAllCOIs={downloadAllCOIs}
                        />
                    </DocumentAccordion>

                    {/* Coverage & Rider Summary (download only) */}
                    <DocumentCard
                        title={t(
                            'gtl.policyIssuance.coverageSummary',
                            'Coverage & Rider Summary'
                        )}
                        description={t(
                            'gtl.policyIssuance.coverageSummaryDesc',
                            'Summary of all covered benefits, riders, and limits'
                        )}
                        icon={<Shield className="w-5 h-5" />}
                        isDownloading={downloadState.schedule}
                        onDownload={downloadSchedule}
                        documentType="pdf"
                    />
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <Button
                        variant="primary"
                        icon={<Shield />}
                        onClick={() =>
                            navigate(`/product/gtl/policy/${policyId}/detail`)
                        }
                        className="flex-1!"
                    >
                        {t('gtl.policyIssuance.viewPolicy', 'View Policy')}
                    </Button>
                    <Button
                        variant="outline"
                        icon={<Download />}
                        onClick={handleDownloadAll}
                        loading={isDownloadingAll}
                        loadingText={t(
                            'gtl.policyIssuance.downloadingAll',
                            'Downloading...'
                        )}
                        className="flex-1!"
                    >
                        {t(
                            'gtl.policyIssuance.downloadAll',
                            'Download All Documents'
                        )}
                    </Button>
                    <Button
                        variant="outline"
                        icon={<ArrowLeft />}
                        onClick={handleBackToWorkspace}
                        className="flex-1!"
                    >
                        {t(
                            'gtl.policyIssuance.backToWorkspace',
                            'Back to Workspace'
                        )}
                    </Button>
                </div>
            </div>
        </ErrorBoundary>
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
