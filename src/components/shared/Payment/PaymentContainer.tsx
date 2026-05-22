/**
 * PaymentContainer - Unified payment component for all purposes
 *
 * Supports:
 * - NBWS: New Business payment flow (savePaymentInfo -> saveProposal -> issuePolicy)
 * - ADD_FUNDS: Financial account deposit (AddFinancialAccountFunds)
 * - RECEIPT: Receipt creation (SaveReceipt)
 * - ENDORSEMENT: Endorsement completion — fires onSuccess with payment data, parent handles APIs
 *
 * Modes:
 * - page: Full page layout with all features (mirrors PaymentStep UI exactly)
 * - modal: Compact layout for modals/sidebars
 */
import React, { useState, useCallback, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    CreditCard,
    ChevronRight,
    AlertCircle,
    Loader2,
    Wallet,
} from 'lucide-react'
import { Button, Card } from '@/components/ui'
import { formatCurrency, CURRENCY_CONFIG } from '@/constants/currency'
import { getClientConfig } from '@/config/client'
import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { useFeedback } from '@/components/ui/feedback'
import { logger } from '@/utils/logger'

import { PaymentMethodSelector } from './PaymentMethodSelector'
import { PaymentMethodFields } from './PaymentMethodFields'
import {
    PAYMENT_MODE_MAP,
    DEFAULT_METHODS_BY_PURPOSE,
    CASH_LIMIT,
} from './constants'
import type {
    PaymentContainerProps,
    PaymentMethodType,
    PaymentDetails,
    PaymentResult,
} from './types'

export const PaymentContainer: React.FC<PaymentContainerProps> = ({
    mode,
    purpose,
    amount,
    currencyCode = 'INR',
    availableMethods,
    paymentDetails: initialPaymentDetails,
    onPaymentChange,
    onSuccess,
    onError,
    transactionData,
    accountData,
    submitLabel,
    showNotes = true,
    remarks: initialRemarks,
    onRemarksChange,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()
    const isCompact = mode === 'modal'
    const isPage = mode === 'page'
    const isCashAllowed = amount <= CASH_LIMIT

    // Pre-fill cheque with a 6-digit timestamp-based number
    const demoDefaults = useMemo<PaymentDetails>(() => {
        const ts = Date.now()
        const chequeNumber = String(ts).slice(-6)
        const today = new Date().toISOString().split('T')[0]
        return {
            paymentMethod: 'cheque',
            chequeNumber,
            chequeDate: today,
            chequeBankName: 'State Bank of India',
            branchName: 'Main Branch',
            bankAccountNumber: '123456789012',
            ifscCode: 'SBIN0001234',
            micrNumber: '400002001',
        }
    }, [])

    // State — seeded with demo defaults if demo user
    const [selectedMethod, setSelectedMethod] =
        useState<PaymentMethodType | null>(
            initialPaymentDetails?.paymentMethod ||
                demoDefaults?.paymentMethod ||
                null
        )
    const [payment, setPayment] = useState<PaymentDetails>(
        initialPaymentDetails || demoDefaults || {}
    )
    const [remarks, setRemarks] = useState(initialRemarks || '')
    const [isProcessing, setIsProcessing] = useState(false)

    // Get available methods based on purpose or props
    const methods =
        availableMethods || DEFAULT_METHODS_BY_PURPOSE[purpose] || []

    // Handle method selection
    const handleMethodSelect = useCallback(
        (methodId: PaymentMethodType) => {
            if (methodId === 'cash' && !isCashAllowed) return
            setSelectedMethod(methodId)
            const updatedPayment = { ...payment, paymentMethod: methodId }
            setPayment(updatedPayment)
            onPaymentChange?.(updatedPayment)
        },
        [payment, onPaymentChange, isCashAllowed]
    )

    // Handle field change
    const handleFieldChange = useCallback(
        (field: string, value: string) => {
            const updatedPayment = { ...payment, [field]: value }
            setPayment(updatedPayment)
            onPaymentChange?.(updatedPayment)
        },
        [payment, onPaymentChange]
    )

    // Handle remarks change
    const handleRemarksChange = useCallback(
        (value: string) => {
            setRemarks(value)
            onRemarksChange?.(value)
        },
        [onRemarksChange]
    )

    // Validate payment
    const isPaymentValid = useCallback((): boolean => {
        if (!selectedMethod) return false

        switch (selectedMethod) {
            case 'gateway':
                return true
            case 'acd':
                return !!payment.agentCode
            case 'ccd':
                return !!payment.referenceNumber
            case 'cheque':
                return !!(
                    payment.chequeNumber &&
                    payment.chequeDate &&
                    payment.chequeBankName
                )
            case 'neft':
                return !!(payment.referenceNumber && payment.depositDate)
            case 'cash':
                return !!(payment.branchCode && payment.referenceNumber)
            default:
                return false
        }
    }, [selectedMethod, payment])

    // Razorpay loader (shared with ENDORSEMENT gateway)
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

    // Initiate Razorpay for ENDORSEMENT gateway — fires onSuccess with payment_id on success
    const initiateEndorsementGateway = useCallback(async () => {
        setIsProcessing(true)
        const loaded = await loadRazorpay()
        if (!loaded) {
            showError(
                t(
                    'payment.razorpayLoadFailed',
                    'Failed to load payment gateway'
                )
            )
            setIsProcessing(false)
            return
        }
        const clientCfg = getClientConfig()
        const options = {
            key: clientCfg.razorpayKey,
            amount: Math.round(amount * 100),
            currency: CURRENCY_CONFIG.code,
            name: clientCfg.name,
            description: t(
                'endorsementDetail.completeEndorsement',
                'Complete Endorsement'
            ),
            image: clientCfg.logoUrl,
            handler: (response: {
                razorpay_payment_id: string
                razorpay_order_id?: string
            }) => {
                const result: PaymentResult = {
                    success: true,
                    data: {
                        paymentMethod: 'gateway',
                        paymentMode: PAYMENT_MODE_MAP['gateway'],
                        paymentDetails: {
                            ...payment,
                            referenceNumber: response.razorpay_payment_id,
                            razorpayPaymentId: response.razorpay_payment_id,
                            razorpayOrderId: response.razorpay_order_id,
                        },
                    },
                }
                setIsProcessing(false)
                onSuccess?.(result)
            },
            theme: { color: clientCfg.primaryColor },
            modal: {
                ondismiss: () => {
                    setIsProcessing(false)
                    logger.info('PaymentContainer', 'Razorpay modal dismissed')
                },
                confirm_close: true,
                escape: false,
            },
        }
        const RazorpayClass = window.Razorpay as new (opts: unknown) => {
            open: () => void
            on: (event: string, handler: (err?: unknown) => void) => void
        }
        const rzp = new RazorpayClass(options)
        rzp.on('payment.failed', () => {
            setIsProcessing(false)
            showError(
                t('payment.paymentFailed', 'Payment failed. Please try again.')
            )
        })
        rzp.open()
    }, [amount, payment, onSuccess, showError, t])

    // Submit payment
    const handleSubmit = useCallback(async () => {
        if (!selectedMethod || !isPaymentValid()) return

        // ENDORSEMENT + gateway: open Razorpay directly
        if (purpose === 'ENDORSEMENT' && selectedMethod === 'gateway') {
            initiateEndorsementGateway()
            return
        }

        setIsProcessing(true)
        try {
            let result: PaymentResult

            switch (purpose) {
                case 'NBWS':
                case 'ENDORSEMENT':
                    // Parent component handles the actual API call (offline methods)
                    result = {
                        success: true,
                        data: {
                            paymentMethod: selectedMethod,
                            paymentMode: PAYMENT_MODE_MAP[selectedMethod],
                            paymentDetails: payment,
                        },
                    }
                    break

                case 'ADD_FUNDS':
                    if (!accountData) {
                        throw new Error('Account data required for ADD_FUNDS')
                    }
                    await apiClient.post(
                        API_ENDPOINTS.FINANCIAL_ACCOUNTS.ADD_FUNDS,
                        {
                            accounttype: accountData.accountType,
                            accountid: accountData.accountId,
                            fundamount: amount,
                            paymentmode: PAYMENT_MODE_MAP[selectedMethod],
                            paymentdetails: {
                                ...payment,
                                paymentMethod: selectedMethod,
                            },
                            currencycode: currencyCode,
                            remarks: remarks || undefined,
                        }
                    )
                    result = {
                        success: true,
                        message: t(
                            'finance.addFundsSuccess',
                            'Funds added successfully'
                        ),
                    }
                    showSuccess(
                        result.message || t('common.success', 'Success')
                    )
                    break

                case 'RECEIPT':
                    await apiClient.post(API_ENDPOINTS.RECEIPTS.SAVE, {
                        amount,
                        paymentmode: PAYMENT_MODE_MAP[selectedMethod],
                        paymentdetails: payment,
                        currencycode: currencyCode,
                        remarks: remarks || undefined,
                    })
                    result = {
                        success: true,
                        message: t(
                            'receipts.saveSuccess',
                            'Receipt saved successfully'
                        ),
                    }
                    showSuccess(
                        result.message || t('common.success', 'Success')
                    )
                    break

                default:
                    throw new Error(`Unknown purpose: ${purpose}`)
            }

            // Await onSuccess so isProcessing stays true during async parent flows
            // (e.g., NBWS: savePaymentInfo → issuePolicy)
            await onSuccess?.(result)
        } catch (error) {
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : t('payment.failed', 'Payment failed')
            showError(errorMessage)
            onError?.(errorMessage)
        } finally {
            setIsProcessing(false)
        }
    }, [
        selectedMethod,
        isPaymentValid,
        purpose,
        payment,
        amount,
        currencyCode,
        remarks,
        accountData,
        onSuccess,
        onError,
        showSuccess,
        showError,
        initiateEndorsementGateway,
        t,
    ])

    // Get submit button label
    const getSubmitLabel = () => {
        if (submitLabel) return submitLabel

        switch (purpose) {
            case 'NBWS':
                return selectedMethod === 'gateway'
                    ? t('payment.payNow', { amount: formatCurrency(amount) })
                    : t('payment.confirmPayment')
            case 'ADD_FUNDS':
                return t('finance.addFunds', 'Add Funds')
            case 'RECEIPT':
                return t('receipts.saveReceipt', 'Save Receipt')
            case 'ENDORSEMENT':
                return selectedMethod === 'gateway'
                    ? t('payment.payNow', { amount: formatCurrency(amount) })
                    : t(
                          'endorsementDetail.completeEndorsement',
                          'Complete Endorsement'
                      )
            default:
                return t('common.submit', 'Submit')
        }
    }

    return (
        <div className={isCompact ? 'space-y-4' : 'space-y-4'}>
            {/* Amount Display */}
            {isPage ? (
                /* Gradient style — mirrors PremiumAmountDisplay */
                <div className="relative overflow-hidden rounded-xl bg-linear-to-r from-primary-600 to-primary-700 px-5 py-4 text-white shadow-lg">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="p-2.5 bg-white/10 rounded-xl">
                                <Wallet className="w-6 h-6 text-primary-200" />
                            </div>
                            <div>
                                <p className="text-primary-200 text-xs font-medium uppercase tracking-wider">
                                    {purpose === 'ADD_FUNDS'
                                        ? t('finance.amountToAdd')
                                        : t(
                                              'payment.totalAmount',
                                              'Total Amount'
                                          )}
                                </p>
                                <span className="text-2xl md:text-3xl font-bold tracking-tight">
                                    {formatCurrency(amount)}
                                </span>
                            </div>
                        </div>
                        <p className="text-primary-200 text-xs hidden sm:block">
                            {t(
                                'payment.inclusiveOfTaxes',
                                'Inclusive of all taxes'
                            )}
                        </p>
                    </div>
                </div>
            ) : (
                /* Compact card style for modal */
                <Card className="p-4 bg-linear-to-r from-primary-50 to-primary-100/50 dark:from-slate-800 dark:to-slate-700 border-primary-200 dark:border-primary-800">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            {purpose === 'ADD_FUNDS'
                                ? t('finance.amountToAdd')
                                : t('payment.totalAmount', 'Total Amount')}
                        </p>
                        <p className="text-xl font-bold text-primary-700 dark:text-primary-300">
                            {formatCurrency(amount)}
                        </p>
                    </div>
                </Card>
            )}

            {/* Payment Methods Selection */}
            <PaymentMethodSelector
                selectedMethod={selectedMethod}
                onMethodSelect={handleMethodSelect}
                premiumAmount={amount}
                availableMethods={methods}
                compact={isCompact}
            />

            {/* Method-specific Fields */}
            {selectedMethod && (
                <div
                    className={
                        isCompact
                            ? ''
                            : 'animate-in slide-in-from-bottom-4 duration-300'
                    }
                >
                    {isPage ? (
                        <Card>
                            <div className="p-6">
                                <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                    {t(
                                        `payment.methods.${selectedMethod}.label`
                                    )}{' '}
                                    {t('payment.details')}
                                </h4>
                                <PaymentMethodFields
                                    selectedMethod={selectedMethod}
                                    payment={payment}
                                    proposerName={transactionData?.proposerName}
                                    premiumAmount={amount}
                                    onFieldChange={handleFieldChange}
                                    compact={false}
                                    purpose={purpose}
                                />
                            </div>
                        </Card>
                    ) : (
                        <PaymentMethodFields
                            selectedMethod={selectedMethod}
                            payment={payment}
                            proposerName={transactionData?.proposerName}
                            premiumAmount={amount}
                            onFieldChange={handleFieldChange}
                            compact={true}
                            purpose={purpose}
                        />
                    )}
                </div>
            )}

            {/* Remarks (modal mode, or ADD_FUNDS/RECEIPT in page mode) */}
            {(isCompact ||
                (isPage &&
                    (purpose === 'ADD_FUNDS' || purpose === 'RECEIPT'))) && (
                <div>
                    <label
                        className={`block ${isCompact ? 'text-xs' : 'text-sm'} font-medium text-gray-700 dark:text-gray-300 mb-1`}
                    >
                        {t('finance.remarks', 'Remarks')}
                    </label>
                    <textarea
                        value={remarks}
                        onChange={(e) => handleRemarksChange(e.target.value)}
                        placeholder={t(
                            'finance.remarksPlaceholder',
                            'Optional notes...'
                        )}
                        rows={isCompact ? 2 : 3}
                        className={`w-full ${isCompact ? 'px-3 py-2 text-sm' : 'px-4 py-3'} border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-hidden focus:ring-2 focus:ring-primary-500-30 focus:border-primary-500 resize-none`}
                    />
                </div>
            )}

            {/* Submit Button */}
            {selectedMethod && (
                <div
                    className={isCompact ? 'pt-2' : 'flex justify-center pt-4'}
                >
                    <Button
                        variant="premium"
                        size={isCompact ? 'md' : 'lg'}
                        onClick={handleSubmit}
                        loading={isProcessing}
                        disabled={isProcessing || !isPaymentValid()}
                        fullWidth={isCompact}
                        className={
                            isCompact ? '' : 'min-w-[280px] text-lg py-4'
                        }
                    >
                        {selectedMethod === 'gateway' ? (
                            <span className="inline-flex items-center gap-2">
                                <CreditCard className="w-5 h-5" />
                                {getSubmitLabel()}
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-2">
                                {!isProcessing && (
                                    <ChevronRight className="w-5 h-5" />
                                )}
                                {getSubmitLabel()}
                            </span>
                        )}
                    </Button>
                </div>
            )}

            {/* Important Notes (page mode only) */}
            {showNotes && isPage && (
                <div className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl">
                    <AlertCircle className="w-5 h-5 text-gray-500 dark:text-gray-400 shrink-0 mt-0.5" />
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                        <p className="font-medium text-gray-900 dark:text-gray-100 mb-2">
                            {t('payment.importantNotes')}:
                        </p>
                        <ul className="list-disc list-inside space-y-1">
                            {purpose === 'ENDORSEMENT' ? (
                                <>
                                    <li>{t('payment.endorsementNote1')}</li>
                                    <li>{t('payment.endorsementNote2')}</li>
                                    <li>{t('payment.endorsementNote3')}</li>
                                </>
                            ) : (
                                <>
                                    <li>{t('payment.note1')}</li>
                                    <li>{t('payment.note2')}</li>
                                    <li>{t('payment.note3')}</li>
                                </>
                            )}
                        </ul>
                    </div>
                </div>
            )}
        </div>
    )
}
