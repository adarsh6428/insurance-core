/**
 * ClaimDetail - Full claim detail page with header, action bar, and tabbed content
 */
import React, { useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { PageLoader } from '@/components/ui/loading'
import {
    getClaimStatusLabel,
    getClaimStatusColor,
    getClaimSourceLabel,
} from '@/services/claimService'
import { ClaimDetailTabs } from './components/ClaimDetailTabs'
import { ClaimActionBar } from './components/ClaimActionBar'
import { useClaimDetail } from './hooks/useClaimDetail'
import { useClaimActions } from './hooks/useClaimActions'

const ClaimDetail: React.FC = () => {
    const { t } = useTranslation()
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()

    const { claim, isLoading, hasError, activeTab, setActiveTab, reloadClaim } =
        useClaimDetail(id || '')

    const {
        isProcessing,
        confirmation,
        requestAction,
        confirmAction,
        cancelAction,
    } = useClaimActions()

    const handleBack = useCallback(() => {
        navigate('/product/claims')
    }, [navigate])

    const handleActionComplete = useCallback(async () => {
        await reloadClaim()
    }, [reloadClaim])

    if (isLoading) {
        return <PageLoader />
    }

    if (hasError || !claim) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 flex items-center justify-center">
                <div className="text-center">
                    <p className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
                        {t('claims.detail.notFound', 'Claim not found')}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        {t(
                            'claims.detail.notFoundDesc',
                            'The claim you are looking for does not exist or could not be loaded.'
                        )}
                    </p>
                    <button
                        type="button"
                        onClick={handleBack}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t(
                            'claims.detail.backToWorkspace',
                            'Back to Workspace'
                        )}
                    </button>
                </div>
            </div>
        )
    }

    const statusColors = getClaimStatusColor(claim.status)

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8 space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={handleBack}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-slate-300 dark:hover:bg-slate-800 transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                {claim.claimid}
                            </h1>
                            <span
                                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColors.bg} ${statusColors.text} ${statusColors.darkBg} ${statusColors.darkText}`}
                            >
                                {getClaimStatusLabel(claim.status)}
                            </span>
                            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                {getClaimSourceLabel(claim.claimsource)}
                            </span>
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            {claim.policydetails?.policyholder || ''} -{' '}
                            {claim.policydetails?.policynumber || ''}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={reloadClaim}
                        className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                        title={t('common.refresh', 'Refresh')}
                    >
                        <RefreshCw className="w-4 h-4" />
                    </button>
                </div>

                {/* Action bar */}
                <ClaimActionBar
                    claim={claim}
                    isProcessing={isProcessing}
                    onAction={requestAction}
                    onConfirm={async (params) => {
                        const success = await confirmAction(params)
                        if (success) await handleActionComplete()
                        return success
                    }}
                    onCancel={cancelAction}
                    confirmation={confirmation}
                />
            </div>

            {/* Content tabs */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                <ClaimDetailTabs
                    claim={claim}
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    onReserveUpdate={reloadClaim}
                    onSettlementSubmit={reloadClaim}
                />
            </div>
        </div>
    )
}

export { ClaimDetail }
