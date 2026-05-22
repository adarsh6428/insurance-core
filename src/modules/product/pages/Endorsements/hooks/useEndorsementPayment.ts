/**
 * useEndorsementPayment - Hook for the endorsement payment page
 * Receives payment data from PaymentContainer onSuccess,
 * builds instrumentdetails, calls savePaymentInfo (same as quotation flow)
 * then submitEndorsement, and shows a success modal with endorsementid.
 */
import { useState, useMemo, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'

import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useSecureParamWithContext } from '@/hooks/useSecureUrl'
import { PAYMENT_MODE_MAP } from '@/components/shared/Payment'
import { savePaymentInfo } from '@/services/applicationService'
import {
    getEndorsementById,
    submitEndorsement,
} from '@/services/endorsementService'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import type {
    PaymentMethodType,
    PaymentDetails,
    PaymentResult,
} from '@/components/shared/Payment'
import type { InstrumentDetails } from '@/types/receipt.types'
import { logger } from '@/utils/logger'

const PAYMENT_INFO_REQUIRED = {
    ENDORSEMENTDETAILS: {},
    POLICYDETAILS: {},
    CUSTOMERDETAILS: { BASICDETAILS: {} },
    CALCOUTPUTVALUES: {},
}

/** Build InstrumentDetails from PaymentDetails — mirrors buildInstrumentDetails in usePaymentLogic */
function buildInstrumentDetails(
    method: PaymentMethodType,
    details: PaymentDetails
): InstrumentDetails {
    const result: InstrumentDetails = {}
    switch (method) {
        case 'cheque':
            result.instrumentno = details.chequeNumber || ''
            result.chequedetails = {
                chequedate: details.chequeDate || '',
                bankdetails: {
                    accountnumber: details.bankAccountNumber || undefined,
                    bankname: details.chequeBankName || '',
                    branchname: details.branchName || undefined,
                    ifsccode: details.ifscCode || undefined,
                    micrno: details.micrNumber || undefined,
                },
            }
            break
        case 'neft':
            result.instrumentno = details.referenceNumber || ''
            result.neftdetails = {
                remittancedate: details.depositDate || '',
            }
            break
        case 'acd':
        case 'ccd':
            result.cashdepositdetails = {
                cashdepositaccountno:
                    details.agentCode || details.referenceNumber || '',
            }
            break
        case 'cash':
            result.instrumentno = details.referenceNumber || ''
            result.cashdetails = {}
            break
        case 'gateway': {
            const paymentId =
                details.razorpayPaymentId || details.referenceNumber || ''
            const orderId = details.razorpayOrderId
            result.instrumentno = paymentId
            result.paymentgatewaydetails = {
                pygtmethod: 'RAZORPAY',
                mid: orderId || paymentId,
                tid: paymentId,
            }
            break
        }
        default:
            break
    }
    return result
}

export const useEndorsementPayment = () => {
    const goBack = useGoBack('/product/operations/endorsements')
    const { t } = useTranslation()
    const { user } = useAuthStore()
    const { showToast } = useUIStore()

    const { id: decodedId, isLoading: isDecrypting } =
        useSecureParamWithContext('id')
    const endorsementId = decodedId !== null ? String(decodedId) : null

    const [isProcessing, setIsProcessing] = useState(false)
    const [showSuccess, setShowSuccess] = useState(false)
    const [successRefs, setSuccessRefs] = useState<{
        receiptId: string
        endorsementId: string
    } | null>(null)

    const {
        data: endorsement,
        isLoading,
        error,
    } = useQuery({
        queryKey: ['endorsement', 'payment', endorsementId],
        queryFn: () =>
            getEndorsementById(String(endorsementId), PAYMENT_INFO_REQUIRED),
        enabled: !!endorsementId && !isDecrypting,
    })

    const completionAmount = useMemo(() => {
        let raw = 0
        if (!endorsement) return 0
        if (endorsement.amount != null) {
            raw = Math.abs(endorsement.amount)
        } else if (endorsement.calcoutputvalues) {
            const calc = endorsement.calcoutputvalues as Record<string, unknown>
            const proRata = calc?.ProRataEndorsementPremium as
                | Record<string, unknown>
                | undefined
            const pr = proRata?.PR as Record<string, unknown> | undefined
            const totalPayable = pr?.TOTAL_PAYABLE_PREM as
                | Record<string, number>
                | undefined
            const derived = totalPayable?.['0']
            if (derived != null) raw = Math.abs(derived)
        }
        return Math.round(raw * 100) / 100
    }, [endorsement])

    const proposerName = useMemo(() => {
        const raw = endorsement as unknown as {
            customerdetails?: { basicdetails?: { fullname?: string } }
        }
        return (
            raw?.customerdetails?.basicdetails?.fullname ||
            endorsement?.proposername ||
            ''
        )
    }, [endorsement])

    /**
     * Called by PaymentContainer onSuccess.
     * Mirrors quotation usePaymentLogic flow:
     * 1. savePaymentInfo (same API as quotation payment step)
     * 2. submitEndorsement (executeendorsement: true)
     * 3. Show success modal with endorsementid
     */
    const handlePaymentContainerSuccess = useCallback(
        async (result: PaymentResult) => {
            if (!endorsement || !result.data) return

            const method = result.data.paymentMethod as PaymentMethodType
            const details = result.data.paymentDetails as PaymentDetails
            const instrumentCode = result.data.paymentMode as string

            const instrumentdetails = buildInstrumentDetails(method, details)
            const sourceValue =
                method === 'gateway'
                    ? 'DIGITAL'
                    : (details.source as
                          | 'DIRECT'
                          | 'IM'
                          | 'BANK'
                          | 'DIGITAL') || 'DIRECT'

            setIsProcessing(true)
            try {
                // Step 1: Save payment info (same as quotation flow)
                await savePaymentInfo({
                    proposalid: endorsement.endorsementid,
                    instrument: instrumentCode,
                    currencycode: 'INR',
                    paymentamount: completionAmount,
                    referenceid: { endorsementid: endorsement.endorsementid },
                    instrumentdetails:
                        Object.keys(instrumentdetails).length > 0
                            ? instrumentdetails
                            : undefined,
                    payerdetails: {
                        payerid: user?.id || 'SYSTEM',
                        payertype: 'AGNT',
                        payername: user?.name || 'System',
                    },
                    sourcedetails: {
                        source: sourceValue,
                        ...(sourceValue === 'DIRECT'
                            ? { branchcode: details.branchCode || '' }
                            : {}),
                        ...(sourceValue === 'IM'
                            ? {
                                  intermediaryid:
                                      details.intermediaryid || user?.id || '',
                              }
                            : {}),
                    },
                    addedby: user?.id,
                })

                // Step 2: Submit endorsement
                await submitEndorsement({
                    endorsementid: endorsement.endorsementid,
                    policyid: endorsement.policyid,
                    lob: endorsement.lob,
                    sublob: endorsement.sublob,
                    transactioncode: endorsement.transactioncode,
                    actioncode: 'SBMT',
                    userid: user?.id ?? '',
                    onlyeligibilitycheck: false,
                    effectivedate:
                        endorsement.effectivedate ??
                        new Date().toISOString().split('T')[0],
                    request: {},
                    executeendorsement: true,
                })

                // Step 3: Show success modal with endorsement ID
                setSuccessRefs({
                    receiptId: '',
                    endorsementId: endorsement.endorsementid,
                })
                setShowSuccess(true)
            } catch (err) {
                logger.error(
                    'EndorsementPayment',
                    'Failed to complete endorsement',
                    err
                )
                showToast(
                    t(
                        'endorsementDetail.completeFailed',
                        'Failed to complete endorsement'
                    ),
                    'error'
                )
            } finally {
                setIsProcessing(false)
            }
        },
        [endorsement, completionAmount, user, showToast, t]
    )

    const handleSuccessClose = useCallback(() => {
        setShowSuccess(false)
        goBack()
    }, [goBack])

    return {
        goBack,
        endorsement,
        endorsementId,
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
        t,
    }
}
