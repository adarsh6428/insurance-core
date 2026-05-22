/**
 * GTLEndorsementDetail - Read-only detail view for a GTL endorsement
 * Shows endorsement info, members, premium impact, timeline, and UW action buttons
 */
import {
    ArrowLeft,
    CheckCircle2,
    XCircle,
    RotateCcw,
    FileText,
} from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

import { Button, IconButton } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

import { EndorsementActionModals } from './components/EndorsementActionModals'
import { EndorsementInfoSection } from './components/EndorsementInfoSection'
import { EndorsementStatusBadge } from './components/EndorsementStatusBadge'
import {
    useGTLEndorsement,
    GTL_ENDORSEMENT_TYPE_LABELS,
} from './hooks/useGTLEndorsement'

// ============================================================================
// Component
// ============================================================================

export const GTLEndorsementDetail: React.FC = () => {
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
    } = useGTLEndorsement()

    const [showRejectModal, setShowRejectModal] = useState(false)
    const [showReferBackModal, setShowReferBackModal] = useState(false)
    const [actionRemarks, setActionRemarks] = useState('')

    useEffect(() => {
        if (endorsementId) {
            loadEndorsementDetail(endorsementId)
        }
    }, [endorsementId, loadEndorsementDetail])

    const handleGoBack = () => {
        navigate(`/product/gtl/endorsements/${groupId || 'new'}`)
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
                        {t('gtl.endorsement.notFound', 'Endorsement Not Found')}
                    </h3>
                    <Button
                        variant="link"
                        size="sm"
                        onClick={handleGoBack}
                        className="mt-2!"
                    >
                        {t('common.goBack', 'Go back')}
                    </Button>
                </div>
            </div>
        )
    }

    const isPendingUW = selectedEndorsement.status === 'PENDING_UW'
    const isSubmitted = selectedEndorsement.status === 'SUBMITTED'
    const showActions = isPendingUW || isSubmitted

    return (
        <ErrorBoundary label="GTL Endorsement Detail">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div className="flex items-center gap-3">
                        <IconButton
                            icon={<ArrowLeft />}
                            variant="ghost"
                            onClick={handleGoBack}
                            className="text-gray-500! hover:text-gray-700! dark:text-gray-400! dark:hover:text-gray-200!"
                        />
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                                    {selectedEndorsement.endorsementId ||
                                        t(
                                            'gtl.endorsement.detail',
                                            'Endorsement Detail'
                                        )}
                                </h1>
                                <EndorsementStatusBadge
                                    status={
                                        selectedEndorsement.status || 'DRAFT'
                                    }
                                    size="md"
                                />
                            </div>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                                {
                                    GTL_ENDORSEMENT_TYPE_LABELS[
                                        selectedEndorsement.endorsementType
                                    ]
                                }
                            </p>
                        </div>
                    </div>

                    {/* UW Action buttons */}
                    {showActions && (
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<RotateCcw />}
                                onClick={() => {
                                    setActionRemarks('')
                                    setShowReferBackModal(true)
                                }}
                                disabled={isSubmitting}
                                className="text-amber-700! dark:text-amber-400! border-amber-300! dark:border-amber-700! hover:bg-amber-50! dark:hover:bg-amber-900/20!"
                            >
                                {t('gtl.endorsement.referBack', 'Refer Back')}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<XCircle />}
                                onClick={() => {
                                    setActionRemarks('')
                                    setShowRejectModal(true)
                                }}
                                disabled={isSubmitting}
                                className="text-rose-700! dark:text-rose-400! border-rose-300! dark:border-rose-700! hover:bg-rose-50! dark:hover:bg-rose-900/20!"
                            >
                                {t('gtl.endorsement.reject', 'Reject')}
                            </Button>
                            <Button
                                variant="success"
                                size="sm"
                                icon={<CheckCircle2 />}
                                onClick={onApprove}
                                disabled={isSubmitting}
                                loading={isSubmitting}
                                loadingText={t(
                                    'gtl.endorsement.approve',
                                    'Approve'
                                )}
                            >
                                {t('gtl.endorsement.approve', 'Approve')}
                            </Button>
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
        </ErrorBoundary>
    )
}
