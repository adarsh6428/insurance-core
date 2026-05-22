/**
 * HealthCardPage
 *
 * Digital health card page showing front/back of the insurance card
 * with download as PDF and share (copy to clipboard) actions.
 */
import React, { useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { Download, Copy, CreditCard, AlertCircle } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'

import { useEmployeeProfile } from './hooks/useEmployeeProfile'
import { HealthCardDisplay } from './components/HealthCardDisplay'

// ============================================================================
// Component
// ============================================================================

export const HealthCardPage: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()

    const { healthCard, profile, isLoading, error } =
        useEmployeeProfile(groupId)

    // ---- Download as PDF (stub) ----
    const handleDownload = useCallback(() => {
        logger.info('HealthCardPage', 'PDF download requested')
        toast.info(
            t(
                'ghi.employeePortal.downloadComingSoon',
                'PDF download will be available soon.'
            )
        )
    }, [t])

    // ---- Share / copy to clipboard ----
    const handleShare = useCallback(async () => {
        if (!healthCard || !profile) return

        const cardText = [
            `Health Card - ${healthCard.memberName}`,
            `Policy: ${healthCard.policyNumber}`,
            `Member ID: ${healthCard.memberId}`,
            `Plan: ${healthCard.planName}`,
            `Sum Insured: ${healthCard.sumInsured}`,
            `Valid: ${healthCard.policyValidFrom} to ${healthCard.policyValidTo}`,
            `Insurer: ${healthCard.insurerName}`,
            healthCard.insurerHelpline
                ? `Helpline: ${healthCard.insurerHelpline}`
                : '',
            healthCard.emergencyNumber
                ? `Emergency: ${healthCard.emergencyNumber}`
                : '',
        ]
            .filter(Boolean)
            .join('\n')

        try {
            await navigator.clipboard.writeText(cardText)
            toast.success(
                t(
                    'ghi.employeePortal.copiedToClipboard',
                    'Card details copied to clipboard!'
                )
            )
        } catch {
            toast.error(
                t(
                    'ghi.employeePortal.copyFailed',
                    'Failed to copy card details.'
                )
            )
        }
    }, [healthCard, profile, t])

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    // ---- Empty state ----
    if (!healthCard) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.employeePortal.noHealthCard',
                            'Health Card Not Available'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.noHealthCardDesc',
                            'Your digital health card could not be generated.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-5 p-6">
            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400">
                    {error}
                </div>
            )}

            {/* ---- Header ---- */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/30">
                        <CreditCard className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t(
                                'ghi.employeePortal.digitalHealthCard',
                                'Digital Health Card'
                            )}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'ghi.employeePortal.healthCardSubtitle',
                                'Present this at network hospitals for cashless treatment'
                            )}
                        </p>
                    </div>
                </div>
            </div>

            {/* ---- Card Display ---- */}
            <div className="flex justify-center">
                <div className="w-full max-w-lg">
                    <HealthCardDisplay card={healthCard} />
                </div>
            </div>

            {/* ---- Action Buttons ---- */}
            <div className="flex justify-center gap-3">
                <button
                    type="button"
                    onClick={handleDownload}
                    className={
                        'flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm ' +
                        'font-medium text-white shadow-sm transition-colors hover:bg-blue-700 ' +
                        'dark:bg-blue-500 dark:hover:bg-blue-600'
                    }
                >
                    <Download className="h-4 w-4" />
                    {t('ghi.employeePortal.downloadPdf', 'Download PDF')}
                </button>
                <button
                    type="button"
                    onClick={handleShare}
                    className={
                        'flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 ' +
                        'text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 ' +
                        'dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }
                >
                    <Copy className="h-4 w-4" />
                    {t('ghi.employeePortal.share', 'Share')}
                </button>
            </div>
        </div>
    )
}
