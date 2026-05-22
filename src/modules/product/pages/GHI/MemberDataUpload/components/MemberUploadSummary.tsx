/**
 * MemberUploadSummary — Post-save success summary
 *
 * Shows member count, relationship breakdown, demography result,
 * and a "Back to Plans" button.
 */
import { CheckCircle2, Users, BarChart3, ArrowLeft } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import type { IDemographyRow } from '../../types/ghi.types'

interface MemberUploadSummaryProps {
    memberCount: number
    relationshipBreakdown: Record<string, number>
    demographyGenerated: boolean
    demographyRows: IDemographyRow[]
    onGoBack: () => void
}

export const MemberUploadSummary: React.FC<MemberUploadSummaryProps> = ({
    memberCount,
    relationshipBreakdown,
    demographyGenerated,
    demographyRows,
    onGoBack,
}) => {
    const { t } = useTranslation()

    return (
        <div className="flex flex-col items-center py-8 space-y-6">
            {/* Success icon */}
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>

            <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {t(
                        'ghi.memberUpload.uploadSuccess',
                        'Member Data Saved Successfully'
                    )}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {t(
                        'ghi.memberUpload.uploadSuccessDesc',
                        '{{count}} member records have been saved.',
                        {
                            count: String(memberCount),
                        }
                    )}
                </p>
            </div>

            {/* Breakdown */}
            <div className="w-full max-w-md space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                    <Users className="w-4 h-4" />
                    {t('ghi.memberUpload.breakdown', 'Breakdown')}
                </div>
                <div className="grid grid-cols-2 gap-2">
                    {Object.entries(relationshipBreakdown).map(
                        ([rel, count]) => (
                            <div
                                key={rel}
                                className="flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-gray-800 rounded-md"
                            >
                                <span className="text-sm text-gray-600 dark:text-gray-300">
                                    {rel}
                                </span>
                                <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                    {count}
                                </span>
                            </div>
                        )
                    )}
                </div>

                {/* Demography */}
                {demographyGenerated && (
                    <div className="flex items-center gap-2 p-3 bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800 rounded-lg">
                        <BarChart3 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                        <span className="text-sm text-purple-700 dark:text-purple-300">
                            {t(
                                'ghi.memberUpload.demographyCreated',
                                'Demography auto-generated: {{rows}} rows',
                                {
                                    rows: String(demographyRows.length),
                                }
                            )}
                        </span>
                    </div>
                )}
            </div>

            {/* Back button */}
            <button
                type="button"
                onClick={onGoBack}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
                <ArrowLeft className="w-4 h-4" />
                {t('ghi.memberUpload.backToPlans', 'Back to Plans')}
            </button>
        </div>
    )
}
