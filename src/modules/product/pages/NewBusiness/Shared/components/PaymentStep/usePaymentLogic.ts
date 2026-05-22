import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { logger } from '@/utils/logger'
import { APIError } from '@/utils/apiUtils'
import { CURRENCY_CONFIG } from '@/constants/currency'
import { getClientConfig } from '@/config/client'
import { useAuthStore } from '@/store/authStore'
import { storage } from '@/hooks/useStorage'
import {
    savePaymentInfo,
    saveProposal,
    getProposalInfo,
    type ProposalInfoResponse,
    type InstrumentDetails,
    type PayerDetails,
    type SourceDetails,
} from '@/services/applicationService'
import {
    SAMPLE_ACD_ACCOUNTS,
    SAMPLE_CCD_ACCOUNTS,
    CASH_LIMIT,
    PAYMENT_MODE_MAP,
} from './constants'
import type { PaymentMethodType, PaymentFormData } from './types'

// ============ HELPERS ============

interface SelectedConfig {
    proposalid?: string
    prospectid?: string
    customerid?: string
}

/** Read proposal/prospect/customer IDs from session storage */
const getSelectedConfig = (): SelectedConfig =>
    storage.getData<SelectedConfig>('selectedConfig') || {}

export const usePaymentLogic = (
    formData: PaymentFormData,
    updateFormData: (updates: Record<string, unknown>) => void,
    onProceedToPolicy?: () => void
) => {
    const { t } = useTranslation()
    const { user } = useAuthStore()

    // ============ DEMO DEFAULTS ============

    const demoDefaults = useMemo(() => {
        if (!user?.isDemoUser) return null
        const chequeNumber = String(Date.now()).slice(-6)
        const today = new Date().toISOString().split('T')[0]
        return {
            paymentMethod: 'cheque' as PaymentMethodType,
            chequeNumber,
            chequeDate: today,
            chequeBankName: 'State Bank of India',
            branchName: 'Main Branch',
            bankAccountNumber: '123456789012',
            ifscCode: 'SBIN0001234',
            micrNumber: '400002001',
        }
    }, [user?.isDemoUser])

    // ============ STATE ============

    const [selectedMethod, setSelectedMethod] =
        useState<PaymentMethodType | null>(
            formData.payment?.paymentMethod ||
                demoDefaults?.paymentMethod ||
                null
        )
    const [showPaymentErrorModal, setShowPaymentErrorModal] = useState(false)
    const [showIssuanceErrorModal, setShowIssuanceErrorModal] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string>('')
    const [errorWarnings, setErrorWarnings] = useState<string[]>([])
    const [errorDetails, setErrorDetails] = useState<string[]>([])
    const [isProcessing, setIsProcessing] = useState(false)

    // Sync demo defaults to form on mount
    useEffect(() => {
        if (demoDefaults && !formData.payment?.paymentMethod) {
            updateFormData({
                payment: { ...formData.payment, ...demoDefaults },
            })
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    // ============ DERIVED VALUES ============

    // Get premium amount - use totalPayablePremium (rounded gross premium)
    // TODO: TEMP - Use MODAL_PREM for ULIP sublob (modalPrem is only set for ULIP products)
    logger.info(
        'usePaymentLogic',
        'formData.premiumData:',
        formData.premiumData
    )
    logger.info(
        'usePaymentLogic',
        'formData.premiumAmount:',
        formData.premiumAmount
    )
    const premiumAmount =
        formData.premiumData?.modalPrem ||
        formData.premiumAmount ||
        formData.premiumData?.totalPayablePremium ||
        formData.premiumData?.grossPremium ||
        0
    logger.info('usePaymentLogic', 'Resolved premiumAmount:', premiumAmount)
    const isPaymentSuccess = formData.payment?.paymentStatus === 'success'
    const isCashAllowed = premiumAmount <= CASH_LIMIT

    // ============ SHARED PAYMENT INTERNALS ============

    const buildPayerDetails = useCallback(
        (): PayerDetails => ({
            payerid: user?.id || 'SYSTEM',
            payertype: 'AGNT',
            payername: user?.name || 'System',
        }),
        [user?.id, user?.name]
    )

    /**
     * Issue policy after successful payment.
     * Calls saveProposal(ISRD) → getProposalInfo → updates form state.
     */
    const issuePolicy = useCallback(
        async (proposalId: string, transactionId: string) => {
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

            updateFormData({
                payment: {
                    ...formData.payment,
                    paymentStatus: 'success',
                    transactionId,
                    paymentMethod: selectedMethod,
                },
                policyIssuanceStatus: isPolicyIssued ? 'success' : 'failed',
                policyNumber: proposalInfo.policyid || undefined,
                policyId: proposalInfo.policyid || undefined,
                premiumAmount: premiumAmount,
                proposerName: formData.proposerName,
            })

            onProceedToPolicy?.()
        },
        [
            user?.id,
            formData.payment,
            formData.proposerName,
            selectedMethod,
            premiumAmount,
            updateFormData,
            onProceedToPolicy,
        ]
    )

    /** Show payment save error in modal with warnings/errors separated */
    const handlePaymentSaveError = useCallback(
        (err: unknown) => {
            logger.error('PaymentStep', 'Failed to save payment info', err)

            if (err instanceof APIError) {
                const warnings = err.warnings
                const errors = err.errors
                setErrorWarnings(warnings)
                setErrorDetails(errors)
                // Show first error as main message, or fallback
                setErrorMessage(
                    errors[0] ||
                        warnings[0] ||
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
        },
        [t]
    )

    /** Show policy issuance error in modal */
    const handleIssuanceError = useCallback(
        (
            err: unknown,
            context: string = 'Failed to trigger policy issuance'
        ) => {
            logger.error('PaymentStep', context, err)
            setErrorMessage(
                err instanceof Error
                    ? err.message
                    : t(
                          'payment.policyIssuanceFailed',
                          'Payment saved but policy issuance failed. Please retry.'
                      )
            )
            setShowIssuanceErrorModal(true)
        },
        [t]
    )

    // ============ METHOD SELECTION ============

    const handleMethodSelect = (methodId: PaymentMethodType) => {
        if (methodId === 'cash' && !isCashAllowed) return
        setSelectedMethod(methodId)
        updateFormData({
            payment: {
                ...formData.payment,
                paymentMethod: methodId,
            },
        })
    }

    // ============ INSTRUMENT DETAILS BUILDER ============

    const buildInstrumentDetails = (): InstrumentDetails => {
        const payment = formData.payment
        const details: InstrumentDetails = {}

        switch (selectedMethod) {
            case 'cheque':
                details.instrumentno = payment?.chequeNumber || ''
                details.chequedetails = {
                    chequedate: payment?.chequeDate || '',
                    bankdetails: {
                        accountnumber: payment?.bankAccountNumber || undefined,
                        bankname: payment?.chequeBankName || '',
                        branchname: payment?.branchName || undefined,
                        ifsccode: payment?.ifscCode || undefined,
                        micrno: payment?.micrNumber || undefined,
                    },
                }
                break
            case 'neft':
                details.instrumentno = payment?.referenceNumber || ''
                details.neftdetails = {
                    remittancedate: payment?.depositDate || undefined,
                }
                break
            case 'acd':
            case 'ccd':
                details.cashdepositdetails = {
                    cashdepositaccountno:
                        payment?.agentCode || payment?.referenceNumber || '',
                }
                break
            case 'cash':
                details.instrumentno = payment?.referenceNumber || ''
                details.cashdetails = {}
                break
            default:
                break
        }

        return details
    }

    // ============ SOURCE DETAILS BUILDER ============

    const buildSourceDetails = (): SourceDetails => {
        const sourceValue =
            (formData.payment?.source as SourceDetails['source']) || 'IM'
        return {
            source: sourceValue,
            ...(sourceValue === 'DIRECT'
                ? { branchcode: formData.payment?.branchCode || '' }
                : {}),
            ...(sourceValue === 'IM'
                ? {
                      intermediaryid:
                          formData.payment?.intermediaryid || user?.id || '',
                  }
                : {}),
        }
    }

    // ============ RAZORPAY GATEWAY ============

    const loadRazorpay = (): Promise<boolean> => {
        return new Promise((resolve) => {
            if (window.Razorpay) {
                resolve(true)
                return
            }
            const script = document.createElement('script')
            script.src = 'https://checkout.razorpay.com/v1/checkout.js'
            script.onload = () => resolve(true)
            script.onerror = () => resolve(false)
            document.body.appendChild(script)
        })
    }

    const handlePaymentSuccess = async (response: {
        razorpay_payment_id: string
        razorpay_order_id?: string
        razorpay_signature?: string
    }) => {
        const { proposalid, prospectid, customerid } = getSelectedConfig()
        const proposalId = proposalid || ''

        try {
            await savePaymentInfo({
                proposalid: proposalId,
                instrument: 'PYGT',
                currencycode: CURRENCY_CONFIG.code,
                paymentamount: premiumAmount,
                instrumentdetails: {
                    instrumentno: response.razorpay_payment_id,
                    paymentgatewaydetails: {
                        pygtmethod: 'RAZORPAY',
                        mid:
                            response.razorpay_order_id ||
                            response.razorpay_payment_id,
                        tid: response.razorpay_payment_id,
                    },
                },
                payerdetails: buildPayerDetails(),
                sourcedetails: { source: 'DIGITAL' },
                prospectid,
                customerid,
                addedby: user?.id,
            })
        } catch (err) {
            handlePaymentSaveError(err)
            setIsProcessing(false)
            return
        }

        try {
            await issuePolicy(proposalId, response.razorpay_payment_id)
        } catch (err) {
            handleIssuanceError(err)
        }

        setIsProcessing(false)
    }

    const handlePaymentFailure = (error?: { description?: string }) => {
        updateFormData({
            payment: {
                ...formData.payment,
                paymentStatus: 'failed',
            },
        })
        setErrorMessage(
            error?.description ||
                t('payment.paymentFailed', 'Payment failed. Please try again.')
        )
        setShowPaymentErrorModal(true)
        setIsProcessing(false)
    }

    const initiateGatewayPayment = async () => {
        setIsProcessing(true)
        const res = await loadRazorpay()

        if (!res) {
            alert(t('payment.razorpayLoadFailed'))
            setIsProcessing(false)
            return
        }

        const options = {
            key: getClientConfig().razorpayKey,
            amount: premiumAmount * 100,
            currency: CURRENCY_CONFIG.code,
            name: getClientConfig().name,
            description: t('payment.premiumPaymentDesc'),
            image: getClientConfig().logoUrl,
            handler: handlePaymentSuccess,
            prefill: { name: '', email: '', contact: '' },
            notes: {
                product: t('payment.insurancePremium'),
                company: getClientConfig().companyCode,
            },
            theme: { color: getClientConfig().primaryColor },
            modal: {
                ondismiss: () => setIsProcessing(false),
                confirm_close: true,
                escape: false,
            },
        }

        const Razorpay = window.Razorpay as new (options: unknown) => {
            open: () => void
            on: (event: string, handler: () => void) => void
        }
        const rzp = new Razorpay(options)
        rzp.on('payment.failed', handlePaymentFailure)
        rzp.open()
    }

    // ============ OFFLINE PAYMENT ============

    const handleOfflinePayment = async () => {
        setIsProcessing(true)
        const { proposalid, prospectid, customerid } = getSelectedConfig()
        const proposalId = proposalid || ''

        try {
            await savePaymentInfo({
                proposalid: proposalId,
                instrument: selectedMethod
                    ? PAYMENT_MODE_MAP[selectedMethod]
                    : 'CASH',
                currencycode: CURRENCY_CONFIG.code,
                paymentamount: premiumAmount,
                instrumentdetails: buildInstrumentDetails(),
                payerdetails: buildPayerDetails(),
                sourcedetails: buildSourceDetails(),
                prospectid,
                customerid,
                addedby: user?.id,
            })
        } catch (err) {
            handlePaymentSaveError(err)
            setIsProcessing(false)
            return
        }

        const transactionRef =
            formData.payment?.referenceNumber ||
            formData.payment?.chequeNumber ||
            `TXN_${Date.now()}`

        try {
            await issuePolicy(proposalId, transactionRef)
        } catch (err) {
            handleIssuanceError(err)
        }

        setIsProcessing(false)
    }

    // ============ PUBLIC ACTIONS ============

    const handlePayNow = () => {
        if (selectedMethod === 'gateway') {
            initiateGatewayPayment()
        } else {
            handleOfflinePayment()
        }
    }

    const retryPolicyIssuance = async () => {
        setIsProcessing(true)
        const { proposalid } = getSelectedConfig()
        const proposalId = proposalid || ''

        try {
            await issuePolicy(
                proposalId,
                formData.payment?.transactionId || `TXN_${Date.now()}`
            )
        } catch (err) {
            handleIssuanceError(err, 'Failed to retry policy issuance')
        }

        setIsProcessing(false)
    }

    // ============ FORM HELPERS ============

    const updatePaymentField = (field: string, value: string) => {
        updateFormData({
            payment: {
                ...formData.payment,
                [field]: value,
            },
        })
    }

    const isSourceValid = (): boolean => {
        if (!selectedMethod || selectedMethod === 'gateway') return true
        const payment = formData.payment
        if (!payment?.source) return false
        if (payment.source === 'DIRECT' && !payment.branchCode) return false
        if (payment.source === 'IM' && !payment.intermediaryid) return false
        return true
    }

    const isPaymentValid = (): boolean => {
        if (!selectedMethod) return false
        const payment = formData.payment

        if (!isSourceValid()) return false

        switch (selectedMethod) {
            case 'gateway':
                return true
            case 'acd': {
                const selectedAccount = SAMPLE_ACD_ACCOUNTS.find(
                    (acc) => acc.accountNumber === payment?.agentCode
                )
                return !!(
                    payment?.agentCode &&
                    payment?.branchCode &&
                    selectedAccount &&
                    selectedAccount.balance >= premiumAmount
                )
            }
            case 'ccd': {
                const selectedAccount = SAMPLE_CCD_ACCOUNTS.find(
                    (acc) => acc.accountNumber === payment?.referenceNumber
                )
                return !!(
                    payment?.referenceNumber &&
                    payment?.branchCode &&
                    selectedAccount &&
                    selectedAccount.balance >= premiumAmount
                )
            }
            case 'cheque':
                return !!(
                    payment?.chequeNumber &&
                    payment?.chequeDate &&
                    payment?.chequeBankName
                )
            case 'neft':
                return !!(payment?.referenceNumber && payment?.depositDate)
            case 'cash':
                return !!(payment?.branchCode && payment?.referenceNumber)
            default:
                return false
        }
    }

    return {
        selectedMethod,
        handleMethodSelect,
        handlePayNow,
        retryPolicyIssuance,
        updatePaymentField,
        isPaymentValid,
        premiumAmount,
        isPaymentSuccess,
        isCashAllowed,
        isProcessing,
        showPaymentErrorModal,
        setShowPaymentErrorModal,
        showIssuanceErrorModal,
        setShowIssuanceErrorModal,
        errorMessage,
        setErrorMessage,
        errorWarnings,
        setErrorWarnings,
        errorDetails,
        setErrorDetails,
    }
}
