/**
 * PaymentStep - Wizard adapter for PaymentContainer
 *
 * Renders the shared PaymentContainer (purpose='NBWS', mode='page') and wires
 * the NBWS API flow (savePaymentInfo → saveProposal(ISRD) → issuePolicy) into
 * its onSuccess callback. All payment UI, demo defaults, method selection, and
 * validation live in PaymentContainer — this file only bridges wizard ↔ shared.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { logger } from '@/utils/logger'
import { APIError } from '@/utils/apiUtils'
import { CURRENCY_CONFIG } from '@/constants/currency'
import { storage } from '@/hooks/useStorage'
import { ErrorModal } from '@/components/ui/feedback'
import {
    PaymentContainer,
    type PaymentResult,
    type PaymentDetails,
} from '@/components/shared/Payment'
import {
    savePaymentInfo,
    saveProposal,
    getProposalInfo,
    type ProposalInfoResponse,
    type InstrumentDetails,
    type PayerDetails,
    type SourceDetails,
} from '@/services/applicationService'
import { PAYMENT_MODE_MAP } from './constants'
import { PaymentSuccessCard } from './PaymentSuccessCard'
import type { PaymentStepProps, PaymentFormData, ReceiptInfo } from './types'

export type { PaymentDetails, PaymentStepProps }

// ============ INSTRUMENT BUILDER ============

const buildInstrumentDetails = (
    method: string,
    payment: PaymentDetails
): InstrumentDetails => {
    const details: InstrumentDetails = {}
    switch (method) {
        case 'cheque':
            details.instrumentno = payment.chequeNumber || ''
            details.chequedetails = {
                chequedate: payment.chequeDate || '',
                bankdetails: {
                    accountnumber: payment.bankAccountNumber || undefined,
                    bankname: payment.chequeBankName || '',
                    branchname: payment.branchName || undefined,
                    ifsccode: payment.ifscCode || undefined,
                    micrno: payment.micrNumber || undefined,
                },
            }
            break
        case 'neft':
            details.instrumentno = payment.referenceNumber || ''
            details.neftdetails = {
                remittancedate: payment.depositDate || undefined,
            }
            break
        case 'acd':
        case 'ccd':
            details.cashdepositdetails = {
                cashdepositaccountno:
                    payment.agentCode || payment.referenceNumber || '',
            }
            break
        case 'cash':
            details.instrumentno = payment.referenceNumber || ''
            details.cashdetails = {}
            break
    }
    return details
}

// ============ COMPONENT ============

export const PaymentStep: React.FC<PaymentStepProps> = ({
    formData: propsFormData,
    updateFormData: propsUpdateFormData,
    onProceedToPolicy,
}) => {
    const { t } = useTranslation()
    const { user } = useAuthStore()

    // Resolve from FormProvider context when props not provided
    const formContext = useFormContext()
    const formData: PaymentFormData =
        propsFormData ?? (formContext?.getValues() as PaymentFormData) ?? {}
    const updateFormData =
        propsUpdateFormData ??
        ((updates: Record<string, unknown>) => {
            if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        })

    const [showPaymentErrorModal, setShowPaymentErrorModal] = useState(false)
    const [showIssuanceErrorModal, setShowIssuanceErrorModal] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    const [errorWarnings, setErrorWarnings] = useState<string[]>([])
    const [errorDetails, setErrorDetails] = useState<string[]>([])
    // Track payment saved state to prevent duplicate savePaymentInfo calls.
    // Once savePaymentInfo succeeds, only issuePolicy should be retried on failure.
    const [paymentSaved, setPaymentSaved] = useState(false)

    // Resolve premium from wizard form data
    const premiumAmount =
        formData.premiumData?.modalPrem ||
        formData.premiumAmount ||
        formData.premiumData?.totalPayablePremium ||
        formData.premiumData?.grossPremium ||
        0

    const isPaymentSuccess = formData.payment?.paymentStatus === 'success'
    const isPolicyIssued = formData.policyIssuanceStatus === 'success'
    const needsPolicyIssuance = isPaymentSuccess && !isPolicyIssued
    const [isRetrying, setIsRetrying] = useState(false)

    // If payment was saved on server (refresh scenario), mark paymentSaved
    // so clicking retry doesn't re-trigger savePaymentInfo
    useEffect(() => {
        if (isPaymentSuccess && !paymentSaved) {
            setPaymentSaved(true)
        }
    }, [isPaymentSuccess, paymentSaved])

    // ============ NBWS API FLOW ============

    const issuePolicy = useCallback(
        async (proposalId: string) => {
            await saveProposal({
                proposalid: proposalId,
                stagecode: 'ISRD',
                userid: user?.id,
            })

            const proposalInfo: ProposalInfoResponse = await getProposalInfo({
                proposalId,
            })
            const isPolicyIssued =
                proposalInfo.policyid &&
                (proposalInfo.policyid ?? '').trim() !== ''

            return { proposalInfo, isPolicyIssued }
        },
        [user?.id]
    )

    const handleNBWSSuccess = useCallback(
        async (result: PaymentResult) => {
            const paymentData = result.data as {
                paymentMethod: string
                paymentMode: string
                paymentDetails: PaymentDetails
            }
            const selectedConfig = storage.getData<{
                proposalid?: string
                prospectid?: string
                customerid?: string
            }>('selectedConfig')
            const proposalId = selectedConfig?.proposalid || ''
            const prospectId = selectedConfig?.prospectid
            const customerId = selectedConfig?.customerid
            const paymentMethod = paymentData.paymentMethod
            const paymentDetails = paymentData.paymentDetails

            // Step 1: Save payment info (skip if already saved — prevents duplicates on retry)
            if (!paymentSaved) {
                try {
                    const instrumentdetails = buildInstrumentDetails(
                        paymentMethod,
                        paymentDetails
                    )
                    const payerdetails: PayerDetails = {
                        payerid: user?.id || 'SYSTEM',
                        payertype: 'AGNT',
                        payername: user?.name || 'System',
                    }
                    const sourceValue =
                        (paymentDetails.source as SourceDetails['source']) ||
                        'IM'

                    await savePaymentInfo({
                        proposalid: proposalId,
                        instrument:
                            PAYMENT_MODE_MAP[
                                paymentMethod as keyof typeof PAYMENT_MODE_MAP
                            ] || 'CASH',
                        currencycode: CURRENCY_CONFIG.code,
                        paymentamount: premiumAmount,
                        instrumentdetails,
                        payerdetails,
                        sourcedetails: {
                            source: sourceValue,
                            ...(sourceValue === 'DIRECT'
                                ? {
                                      branchcode:
                                          paymentDetails.branchCode || '',
                                  }
                                : {}),
                            ...(sourceValue === 'IM'
                                ? {
                                      intermediaryid:
                                          paymentDetails.intermediaryid ||
                                          user?.id ||
                                          '',
                                  }
                                : {}),
                        },
                        prospectid: prospectId,
                        customerid: customerId,
                        addedby: user?.id,
                    })
                    setPaymentSaved(true)
                } catch (err) {
                    logger.error(
                        'PaymentStep',
                        'Failed to save payment info',
                        err
                    )
                    if (err instanceof APIError) {
                        setErrorWarnings(err.warnings)
                        setErrorDetails(err.errors)
                        setErrorMessage(
                            err.errors[0] ||
                                err.warnings[0] ||
                                t(
                                    'payment.savePaymentFailed',
                                    'Failed to record payment. Please contact support.'
                                )
                        )
                    } else {
                        setErrorWarnings([])
                        setErrorDetails([])
                        setErrorMessage(
                            err instanceof Error
                                ? err.message
                                : t(
                                      'payment.savePaymentFailed',
                                      'Failed to record payment. Please contact support.'
                                  )
                        )
                    }
                    setShowPaymentErrorModal(true)
                    return
                }
            }

            // Step 2: Fetch receipt data (non-blocking — always available after payment save)
            let receiptInfo: ReceiptInfo | undefined
            try {
                const proposalInfoForReceipt = await getProposalInfo({
                    proposalId,
                })
                const firstReceipt = proposalInfoForReceipt.receipts?.[0]
                if (firstReceipt) {
                    const mappedAmount =
                        firstReceipt.receiptmappings?.[0]?.allotedamount || 0
                    receiptInfo = {
                        receiptId: firstReceipt.receiptid,
                        receiptStatus: firstReceipt.receiptstatus || '',
                        instrument: firstReceipt.instrument || '',
                        amount: mappedAmount,
                        effectiveDate: firstReceipt.effectivedate || '',
                        instrumentNo:
                            firstReceipt.instrumentdetails?.instrumentno,
                        bankName:
                            firstReceipt.instrumentdetails?.chequedetails
                                ?.bankdetails?.bankname,
                    }
                }
            } catch (receiptErr) {
                // Non-critical — card will use client-side fallbacks
                logger.warn(
                    'PaymentStep',
                    'Failed to fetch receipt info',
                    receiptErr
                )
            }

            const transactionRef =
                receiptInfo?.instrumentNo ||
                paymentDetails.referenceNumber ||
                paymentDetails.chequeNumber ||
                `TXN_${Date.now()}`

            // Step 3: Issue policy
            try {
                const { proposalInfo, isPolicyIssued } =
                    await issuePolicy(proposalId)

                updateFormData({
                    payment: {
                        ...formData.payment,
                        ...paymentDetails,
                        paymentStatus: 'success',
                        transactionId: transactionRef,
                        paymentMethod,
                    },
                    policyIssuanceStatus: isPolicyIssued ? 'success' : 'failed',
                    policyNumber: proposalInfo.policyid || undefined,
                    policyId: proposalInfo.policyid || undefined,
                    premiumAmount,
                    proposerName: formData.proposerName,
                    receiptInfo,
                })

                onProceedToPolicy?.()
            } catch (err) {
                logger.error(
                    'PaymentStep',
                    'Failed to trigger policy issuance',
                    err
                )
                // Payment succeeded — save that state with receipt data even though issuance failed
                updateFormData({
                    payment: {
                        ...formData.payment,
                        ...paymentDetails,
                        paymentStatus: 'success',
                        transactionId: transactionRef,
                        paymentMethod,
                    },
                    policyIssuanceStatus: 'failed',
                    premiumAmount,
                    proposerName: formData.proposerName,
                    receiptInfo,
                })
                setErrorMessage(
                    err instanceof Error
                        ? err.message
                        : t(
                              'payment.policyIssuanceFailed',
                              'Payment saved but policy issuance failed. Please retry.'
                          )
                )
                setShowIssuanceErrorModal(true)
            }
        },
        [
            user,
            premiumAmount,
            formData.payment,
            formData.proposerName,
            updateFormData,
            onProceedToPolicy,
            issuePolicy,
            paymentSaved,
            t,
        ]
    )

    const retryPolicyIssuance = useCallback(async () => {
        const selectedConfig = storage.getData<{ proposalid?: string }>(
            'selectedConfig'
        )
        const proposalId = selectedConfig?.proposalid || ''

        try {
            const { proposalInfo, isPolicyIssued } =
                await issuePolicy(proposalId)

            updateFormData({
                payment: {
                    ...formData.payment,
                    paymentStatus: 'success',
                },
                policyIssuanceStatus: isPolicyIssued ? 'success' : 'failed',
                policyNumber: proposalInfo.policyid || undefined,
                policyId: proposalInfo.policyid || undefined,
                premiumAmount,
                proposerName: formData.proposerName,
            })

            onProceedToPolicy?.()
        } catch (err) {
            logger.error('PaymentStep', 'Failed to retry policy issuance', err)
            setErrorMessage(
                err instanceof Error
                    ? err.message
                    : t(
                          'payment.policyIssuanceFailed',
                          'Policy issuance failed. Please retry.'
                      )
            )
            setShowIssuanceErrorModal(true)
        }
    }, [
        issuePolicy,
        updateFormData,
        formData.payment,
        formData.proposerName,
        premiumAmount,
        onProceedToPolicy,
        t,
    ])

    // Payment success view (with or without retry)
    if (isPaymentSuccess) {
        return (
            <PaymentSuccessCard
                premiumAmount={premiumAmount}
                payment={formData.payment}
                receiptInfo={formData.receiptInfo}
                showRetry={needsPolicyIssuance}
                onRetry={async () => {
                    setIsRetrying(true)
                    try {
                        await retryPolicyIssuance()
                    } finally {
                        setIsRetrying(false)
                    }
                }}
                isRetrying={isRetrying}
            />
        )
    }

    return (
        <>
            <PaymentContainer
                mode="page"
                purpose="NBWS"
                amount={premiumAmount}
                paymentDetails={formData.payment}
                onPaymentChange={(details) => {
                    updateFormData({ payment: details })
                }}
                onSuccess={handleNBWSSuccess}
                onError={(error) => {
                    setErrorMessage(error)
                    setShowPaymentErrorModal(true)
                }}
                transactionData={{
                    proposerName: formData.proposerName,
                }}
            />

            {/* Payment Error Modal */}
            <ErrorModal
                isOpen={showPaymentErrorModal}
                onClose={() => {
                    setShowPaymentErrorModal(false)
                    setErrorMessage('')
                    setErrorWarnings([])
                    setErrorDetails([])
                }}
                title={t('payment.paymentError', 'Payment Error')}
                message={errorMessage}
                warnings={errorWarnings}
                details={errorDetails}
            />

            {/* Policy Issuance Error Modal */}
            <ErrorModal
                isOpen={showIssuanceErrorModal}
                onClose={() => {
                    setShowIssuanceErrorModal(false)
                    setErrorMessage('')
                }}
                title={t('payment.issuanceError', 'Policy Issuance Error')}
                message={errorMessage}
                onRetry={() => {
                    setShowIssuanceErrorModal(false)
                    setErrorMessage('')
                    retryPolicyIssuance()
                }}
                retryLabel={t('common.retry', 'Retry')}
            />
        </>
    )
}
