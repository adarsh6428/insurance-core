/**
 * Policy Issued Step (Step 6)
 * Success celebration screen with policy download
 */
import { CheckCircle, Download, Home, Share2 } from 'lucide-react'
import React, { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { useTranslation } from '@/context/LanguageContext'
import { PATHS } from '@/routes/paths'
import { API_ENDPOINTS } from '@/constants/api'
import { MOTOR_DUMMY_POLICY_NUMBER } from '../../constants/motor'

interface IPolicyIssuedStepProps {
    policyNumber?: string
    policyId?: string
}

const PolicyIssuedStep: React.FC<IPolicyIssuedStepProps> = ({
    policyNumber,
    policyId,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const handleDownloadPolicy = useCallback(() => {
        if (policyId) {
            window.open(
                `${API_ENDPOINTS.MOTOR.GET_POLICY_DOCUMENT}?policyId=${policyId}&docType=SCHEDULE`,
                '_blank',
                'noopener,noreferrer'
            )
        }
    }, [policyId])

    const handleDownloadCOI = useCallback(() => {
        if (policyId) {
            window.open(
                `${API_ENDPOINTS.MOTOR.GET_POLICY_DOCUMENT}?policyId=${policyId}&docType=COI`,
                '_blank',
                'noopener,noreferrer'
            )
        }
    }, [policyId])

    return (
        <div className="max-w-lg mx-auto text-center space-y-8 py-8">
            {/* Success icon */}
            <div className="flex justify-center">
                <div className="p-6 bg-green-100 dark:bg-green-900/20 rounded-full">
                    <CheckCircle className="w-16 h-16 text-green-600 dark:text-green-400" />
                </div>
            </div>

            {/* Success message */}
            <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                    {t('motor.policyIssued.congrats', 'Policy Issued!')}
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                    {t(
                        'motor.policyIssued.subtitle',
                        'Your motor insurance policy is active.'
                    )}
                </p>
            </div>

            {/* Policy Number */}
            <div className="bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                    {t('motor.policyIssued.policyNumber', 'Policy Number')}
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 font-mono tracking-widest">
                    {policyNumber || MOTOR_DUMMY_POLICY_NUMBER}
                </p>
            </div>

            {/* Download actions */}
            <div className="flex flex-col gap-3">
                <button
                    type="button"
                    onClick={handleDownloadPolicy}
                    className="flex items-center justify-center gap-2 w-full py-3 px-6 rounded-xl
                               bg-primary-600 hover:bg-primary-700
                               dark:bg-primary-500 dark:hover:bg-primary-600
                               text-white font-semibold text-sm transition-colors"
                >
                    <Download className="w-4 h-4" />
                    {t(
                        'motor.policyIssued.downloadPolicy',
                        'Download Policy Schedule'
                    )}
                </button>
                <button
                    type="button"
                    onClick={handleDownloadCOI}
                    className="flex items-center justify-center gap-2 w-full py-3 px-6 rounded-xl
                               border border-gray-300 dark:border-slate-600
                               text-gray-700 dark:text-gray-300
                               hover:bg-gray-50 dark:hover:bg-slate-700
                               font-medium text-sm transition-colors"
                >
                    <Download className="w-4 h-4" />
                    {t(
                        'motor.policyIssued.downloadCOI',
                        'Download Certificate of Insurance'
                    )}
                </button>
            </div>

            {/* Secondary CTAs */}
            <div className="flex gap-4 justify-center text-sm">
                <button
                    type="button"
                    onClick={() => navigate(PATHS.PRODUCT.MOTOR_WORKSPACE)}
                    className="flex items-center gap-1.5 text-primary-600 dark:text-primary-400 hover:underline"
                >
                    <Home className="w-4 h-4" />
                    {t(
                        'motor.policyIssued.backToWorkspace',
                        'Back to Workspace'
                    )}
                </button>
                <button
                    type="button"
                    className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 hover:underline"
                >
                    <Share2 className="w-4 h-4" />
                    {t(
                        'motor.policyIssued.shareCustomer',
                        'Share with Customer'
                    )}
                </button>
            </div>
        </div>
    )
}

export { PolicyIssuedStep }
