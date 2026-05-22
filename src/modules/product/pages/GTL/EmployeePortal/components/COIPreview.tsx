/**
 * COIPreview Component (GTL)
 *
 * Certificate of Insurance preview card with key details
 * and download/share action buttons.
 */
import {
    Download,
    Share2,
    Award,
    Calendar,
    IndianRupee,
    Building2,
} from 'lucide-react'
import React from 'react'

import { Button, IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'

import type { IGTLCOIData } from '../hooks/useCOIGeneration'

// ============================================================================
// Types
// ============================================================================

interface ICOIPreviewProps {
    coiData: IGTLCOIData
    isDownloading: boolean
    onDownload: () => void
    onShare: () => void
}

// ============================================================================
// Component
// ============================================================================

export const COIPreview: React.FC<ICOIPreviewProps> = ({
    coiData,
    isDownloading,
    onDownload,
    onShare,
}) => {
    const { t } = useTranslation()

    return (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
            {/* Certificate Header */}
            <div className="border-b border-slate-100 bg-gradient-to-r from-violet-50 to-indigo-50 px-5 py-4 dark:border-slate-700 dark:from-violet-900/20 dark:to-indigo-900/20">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Award className="h-6 w-6 text-violet-600 dark:text-violet-400" />
                        <div>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {t(
                                    'gtl.coi.certificateOfInsurance',
                                    'Certificate of Insurance'
                                )}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {coiData.certificateNumber}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <IconButton
                            icon={<Share2 />}
                            variant="outline"
                            onClick={onShare}
                            className="text-slate-600! dark:text-slate-400! dark:hover:bg-slate-700!"
                        />
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={onDownload}
                            disabled={isDownloading}
                            loading={isDownloading}
                            icon={<Download className="h-4 w-4" />}
                            className="bg-violet-600! hover:bg-violet-700! dark:bg-violet-500! dark:hover:bg-violet-600!"
                        >
                            {t('gtl.coi.downloadPDF', 'Download PDF')}
                        </Button>
                    </div>
                </div>
            </div>

            {/* Certificate Body */}
            <div className="p-5">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <InfoCell
                        icon={
                            <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        }
                        label={t('gtl.coi.policyNumber', 'Policy Number')}
                        value={coiData.policyNumber}
                    />
                    <InfoCell
                        icon={
                            <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
                        }
                        label={t('gtl.coi.sumAssured', 'Sum Assured')}
                        value={formatAmount(coiData.sumAssured)}
                    />
                    <InfoCell
                        icon={
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        }
                        label={t('gtl.coi.validity', 'Validity')}
                        value={`${formatDate(coiData.policyStartDate)} - ${formatDate(coiData.policyEndDate)}`}
                    />
                </div>

                {/* Riders */}
                {coiData.activeRiders.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-700">
                        <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                            {t('gtl.coi.activeRiders', 'Active Riders')}
                        </p>
                        <div className="space-y-1.5">
                            {coiData.activeRiders.map((rider) => (
                                <div
                                    key={rider.code}
                                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-700/50"
                                >
                                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                        {rider.name}
                                    </span>
                                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                        {formatAmount(rider.sumAssured)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Insurer */}
                <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-700">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('gtl.coi.insurer', 'Insurer')}: {coiData.insurerName}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                        {t('gtl.coi.issued', 'Issued')}:{' '}
                        {formatDate(coiData.issuedDate)}
                    </p>
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Sub-component
// ============================================================================

const InfoCell: React.FC<{
    icon: React.ReactNode
    label: string
    value: string
}> = ({ icon, label, value }) => (
    <div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            {icon}
            {label}
        </div>
        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {value}
        </p>
    </div>
)
