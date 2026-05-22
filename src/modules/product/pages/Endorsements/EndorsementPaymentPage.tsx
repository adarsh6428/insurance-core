/**
 * EndorsementPaymentPage - Full-page payment for endorsement completion
 * Uses PaymentContainer (mode="page", purpose="ENDORSEMENT") — same UI as quotation PaymentStep
 * Route: /product/operations/endorsements/:id/payment
 *
 * Flow: PaymentContainer → onSuccess → saveReceipt → (CMPL check) → submitEndorsement → success modal
 */
import React from 'react'
import { ArrowLeft, AlertTriangle, Loader2 } from 'lucide-react'
import { Button, Card, PageLoader } from '@/components/ui'
import { ActionResultModal } from '@/components/ui/ActionResultModal'
import { PaymentContainer } from '@/components/shared/Payment'

import { useEndorsementPayment } from './hooks/useEndorsementPayment'

export const EndorsementPaymentPage: React.FC = () => {
    const {
        endorsement,
        completionAmount,
        proposerName,
        isDecrypting,
        isLoading,
        isProcessing,
        error,
        showSuccess,
        successRefs,
        handlePaymentContainerSuccess,
        handleSuccessClose,
        goBack,
        t,
    } = useEndorsementPayment()

    if (isDecrypting || isLoading) {
        return (
            <div>
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    if (error || !endorsement) {
        return (
            <div className="space-y-6">
                <Button
                    variant="ghost"
                    size="sm"
                    icon={<ArrowLeft className="w-4 h-4" />}
                    onClick={goBack}
                >
                    {t('common.back', 'Back')}
                </Button>
                <Card className="p-8 text-center">
                    <AlertTriangle className="w-12 h-12 mx-auto text-amber-500 mb-4" />
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        {error?.message ||
                            t('common.tryAgain', 'Please try again')}
                    </p>
                    <Button onClick={goBack}>{t('common.back', 'Back')}</Button>
                </Card>
            </div>
        )
    }

    return (
        <div className="space-y-6 animate-fade-in-stable">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Button
                    variant="ghost"
                    size="sm"
                    icon={<ArrowLeft className="w-4 h-4" />}
                    onClick={goBack}
                >
                    {t('common.back', 'Back')}
                </Button>
                <div>
                    <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                        {t(
                            'endorsementDetail.completeEndorsement',
                            'Complete Endorsement'
                        )}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {endorsement.endorsementid}
                        {proposerName ? ` · ${proposerName}` : ''}
                    </p>
                </div>
            </div>

            {/* Processing overlay when saving receipt + submitting */}
            {isProcessing && (
                <Card className="p-6 flex items-center justify-center gap-3 text-slate-600 dark:text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                    <span className="text-sm font-medium">
                        {t(
                            'endorsementDetail.processingPayment',
                            'Processing payment and completing endorsement...'
                        )}
                    </span>
                </Card>
            )}

            {/* Payment form */}
            {!isProcessing && (
                <PaymentContainer
                    mode="page"
                    purpose="ENDORSEMENT"
                    amount={completionAmount}
                    transactionData={{ proposerName }}
                    onSuccess={handlePaymentContainerSuccess}
                />
            )}

            {/* Success modal with endorsement ID */}
            <ActionResultModal
                isOpen={showSuccess}
                resultType="success"
                title={t(
                    'endorsementDetail.endorsementCompleted',
                    'Endorsement Completed'
                )}
                message={t(
                    'endorsementDetail.endorsementCompletedDesc',
                    'Payment received and endorsement has been successfully processed.'
                )}
                references={{
                    [t('endorsementDetail.endorsementId', 'Endorsement ID')]:
                        successRefs?.endorsementId,
                }}
                onClose={handleSuccessClose}
            />
        </div>
    )
}
