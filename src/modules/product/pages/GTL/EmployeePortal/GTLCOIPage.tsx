/**
 * GTLCOIPage
 *
 * Certificate of Insurance page with COI preview, download/share actions,
 * nominees summary, and insurer details.
 */
import { Award, AlertCircle } from 'lucide-react'
import React from 'react'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

import { COIPreview } from './components/COIPreview'
import { useCOIGeneration } from './hooks/useCOIGeneration'

// ============================================================================
// Component
// ============================================================================

export const GTLCOIPage: React.FC = () => {
    const { t } = useTranslation()
    const {
        coiData,
        isLoading,
        isDownloading,
        error,
        handleDownload,
        handleShare,
    } = useCOIGeneration()

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    // ---- Empty state ----
    if (!coiData) {
        return (
            <div className="p-6">
                <div className="flex items-center gap-3 mb-5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-900/30">
                        <Award className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t('gtl.coi.title', 'Certificate of Insurance')}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.coi.subtitle',
                                'View and download your Certificate of Insurance'
                            )}
                        </p>
                    </div>
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-16 dark:border-slate-600">
                    <AlertCircle className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-base font-semibold text-slate-700 dark:text-slate-300">
                        {t('gtl.coi.notAvailable', 'COI Not Available')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'gtl.coi.notAvailableDesc',
                            'Your certificate will be generated after policy issuance.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <ErrorBoundary label="GTL COI">
            <div className="space-y-5 p-6">
                {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                        {error}
                    </div>
                )}

                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-900/30">
                        <Award className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t('gtl.coi.title', 'Certificate of Insurance')}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.coi.subtitle',
                                'View and download your Certificate of Insurance'
                            )}
                        </p>
                    </div>
                </div>

                {/* COI Preview Card */}
                <COIPreview
                    coiData={coiData}
                    isDownloading={isDownloading}
                    onDownload={handleDownload}
                    onShare={handleShare}
                />

                {/* Nominees on COI */}
                {coiData.nominees.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t('gtl.coi.nominees', 'Nominees on Certificate')}
                        </h3>
                        <div className="space-y-1.5">
                            {coiData.nominees.map((nom) => (
                                <div
                                    key={nom.name}
                                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-700/50"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {nom.name}
                                        </span>
                                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-600 dark:text-slate-300">
                                            {nom.relationship}
                                        </span>
                                    </div>
                                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                                        {nom.sharePercent}%
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </ErrorBoundary>
    )
}
