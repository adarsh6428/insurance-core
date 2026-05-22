import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
    ArrowLeft,
    CheckCircle2,
    XCircle,
    RotateCcw,
    Loader2,
    FileText,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { EndorsementStatusBadge } from './components/EndorsementStatusBadge'
import { EndorsementInfoSection } from './components/EndorsementInfoSection'
import { EndorsementActionModals } from './components/EndorsementActionModals'
import { useGHIEndorsement } from './hooks/useGHIEndorsement'
import { GHI_ENDORSEMENT_TYPE_LABELS } from '../types/ghiEndorsement.types'

export const GHIEndorsementDetail: React.FC = () => {
    const { t } = useTranslation()
    const { groupId, endorsementId } = useParams<{
        groupId: string
        endorsementId: string
    }>()
    const navigate = useNavigate()

    const {
        selectedEndorsement,
        isLoading,
        isSubmitting,
        loadEndorsementDetail,
        handleApprove,
        handleReject,
        handleReferBack,
    } = useGHIEndorsement()

    const [showRejectModal, setShowRejectModal] = useState(false)
    const [showReferBackModal, setShowReferBackModal] = useState(false)
    const [actionRemarks, setActionRemarks] = useState('')

    useEffect(() => {
        if (endorsementId) {
            loadEndorsementDetail(endorsementId)
        }
    }, [endorsementId, loadEndorsementDetail])

    const handleGoBack = () => {
        navigate(`/product/ghi/endorsements/${groupId || 'new'}`)
    }

    const onApprove = async () => {
        if (!endorsementId) return
        const success = await handleApprove(endorsementId, 'Approved')
        if (success) {
            loadEndorsementDetail(endorsementId)
        }
    }

    const onReject = async () => {
        if (!endorsementId || !actionRemarks.trim()) return
        const success = await handleReject(endorsementId, actionRemarks)
        if (success) {
            setShowRejectModal(false)
            setActionRemarks('')
            loadEndorsementDetail(endorsementId)
        }
    }

    const onReferBack = async () => {
        if (!endorsementId || !actionRemarks.trim()) return
        const success = await handleReferBack(endorsementId, actionRemarks)
        if (success) {
            setShowReferBackModal(false)
            setActionRemarks('')
            loadEndorsementDetail(endorsementId)
        }
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                <SectionLoader size="lg" padding="lg" />
            </div>
        )
    }

    if (!selectedEndorsement) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                <div className="flex flex-col items-center justify-center py-16">
                    <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
                    <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        {t('endorsement.notFound', 'Endorsement Not Found')}
                    </h3>
                    <button
                        type="button"
                        onClick={handleGoBack}
                        className="text-sm text-primary-600 hover:underline mt-2"
                    >
                        {t('common.goBack', 'Go back')}
                    </button>
                </div>
            </div>
        )
    }

    const isPendingUW = selectedEndorsement.status === 'PENDING_UW'
    const isSubmitted = selectedEndorsement.status === 'SUBMITTED'
    const showActions = isPendingUW || isSubmitted

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={handleGoBack}
                        className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                                {selectedEndorsement.endorsementId ||
                                    t(
                                        'endorsement.detail',
                                        'Endorsement Detail'
                                    )}
                            </h1>
                            <EndorsementStatusBadge
                                status={selectedEndorsement.status}
                                size="md"
                            />
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                            {
                                GHI_ENDORSEMENT_TYPE_LABELS[
                                    selectedEndorsement.endorsementType
                                ]
                            }
                        </p>
                    </div>
                </div>

                {/* UW Action buttons */}
                {showActions && (
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setActionRemarks('')
                                setShowReferBackModal(true)
                            }}
                            disabled={isSubmitting}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-700 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors disabled:opacity-50"
                        >
                            <RotateCcw className="w-4 h-4" />
                            {t('endorsement.referBack', 'Refer Back')}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setActionRemarks('')
                                setShowRejectModal(true)
                            }}
                            disabled={isSubmitting}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-400 border border-rose-300 dark:border-rose-700 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors disabled:opacity-50"
                        >
                            <XCircle className="w-4 h-4" />
                            {t('endorsement.reject', 'Reject')}
                        </button>
                        <button
                            type="button"
                            onClick={onApprove}
                            disabled={isSubmitting}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50 shadow-sm"
                        >
                            {isSubmitting ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <CheckCircle2 className="w-4 h-4" />
                            )}
                            {t('endorsement.approve', 'Approve')}
                        </button>
                    </div>
                )}
            </div>

            <EndorsementInfoSection endorsement={selectedEndorsement} />

            <EndorsementActionModals
                showRejectModal={showRejectModal}
                showReferBackModal={showReferBackModal}
                actionRemarks={actionRemarks}
                isSubmitting={isSubmitting}
                onCloseRejectModal={() => setShowRejectModal(false)}
                onCloseReferBackModal={() => setShowReferBackModal(false)}
                onRemarksChange={setActionRemarks}
                onReject={onReject}
                onReferBack={onReferBack}
            />
        </div>
    )
}
