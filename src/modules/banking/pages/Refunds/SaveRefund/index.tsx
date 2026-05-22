/**
 * SaveRefund - Create Refund Transaction
 * Orchestrator component - delegates to section components
 * Uses FormProgressContext for dynamic progress tracking
 */
import { ArrowLeft, RefreshCcw } from 'lucide-react'
import React, { useEffect, useState, useCallback, useRef } from 'react'
import { FormProvider } from 'react-hook-form'

import { PageLoader } from '@/components/ui'
import { CURRENCY_OPTIONS } from '@/constants/currency'
import {
    FormProgressProvider,
    useFormProgress,
} from '@/context/FormProgressContext'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { PaymentMethodSection } from '@/modules/banking/components/shared/PaymentMethodSection'
import type { IReviewModeProps } from '@/pages/Operations/ServiceRequests/types'
import { useConfigSettings } from '@/services/configService'
import { getCashDepositById } from '@modules/banking/services/financialInstrumentsService'

import { RefundDetailsSection } from './RefundDetailsSection'
import { RefundPayeeSection } from './RefundPayeeSection'
import { RefundSourceSection } from './RefundSourceSection'
import { RefundSummary } from './RefundSummary'
import { useRefundSourceDetails } from './useRefundSourceDetails'
import { useSaveRefundForm } from './useSaveRefundForm'

interface SaveRefundContentProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    onCancel?: () => void
    isSaving?: boolean
    readOnly?: boolean
}

const SaveRefundContent: React.FC<SaveRefundContentProps> = ({
    mode = 'page',
    reviewData,
    onSave,
    onCancel: reviewOnCancel,
    isSaving: isSavingReview,
    readOnly,
}) => {
    const isReviewMode = mode === 'review'
    const {
        form,
        isDecrypting,
        isSubmitting,
        isPayeeAutoPopulated,
        maxRefundAmount,
        selectedSource,
        bankDetailFields,
        addBankDetail,
        removeBankDetail,
        updateBankDetail,
        setPrimaryBankDetail,
        isFieldDisabled,
        applySourceDetails,
        clearAutoPopulatedPayee,
        handleSubmit,
        goBack,
        t,
    } = useSaveRefundForm({
        mode,
        reviewData,
        onSave,
        isSaving: isSavingReview,
    })

    const effectiveIsFieldDisabled = readOnly ? () => true : isFieldDisabled

    // Sync form data with progress context
    const { setFormData } = useFormProgress()
    useEffect(() => {
        const subscription = form.watch((data) => {
            setFormData(data as Record<string, unknown>)
        })
        return () => subscription.unsubscribe()
    }, [form, setFormData])

    // Read refundsource for reactive logic (targeted watch)
    const refundsource = form.watch('refundsource')

    // Derive active reference ID based on source type
    const getActiveReferenceId = useCallback(() => {
        const values = form.getValues()
        switch (values.refundsource) {
            case 'RCPT':
                return values.receiptid
            case 'CD':
                return values.cashdepositaccountno
            case 'BG':
                return values.bankguaranteeaccountno
            case 'CL':
                return values.creditlineaccountno
            default:
                return ''
        }
    }, [form])

    // committedReferenceId — only updates on blur, drives all API calls
    const [committedReferenceId, setCommittedReferenceId] = useState('')
    const [fetchEnabled, setFetchEnabled] = useState(false)

    // Reset committed value when source changes
    useEffect(() => {
        setCommittedReferenceId('')
        setFetchEnabled(false)
    }, [refundsource])

    // Fetch source details for auto-populating payee
    const { sourceDetails, isLoading: isLoadingSourceDetails } =
        useRefundSourceDetails({
            source: refundsource,
            referenceId: committedReferenceId,
            enabled: fetchEnabled,
        })

    // Enable fetch automatically when prefilled from URL
    const activeReferenceIdRef = useRef('')
    useEffect(() => {
        activeReferenceIdRef.current = getActiveReferenceId()
    })
    useEffect(() => {
        if (!isDecrypting && refundsource && activeReferenceIdRef.current) {
            setFetchEnabled(true)
            setCommittedReferenceId(activeReferenceIdRef.current)
        }
    }, [isDecrypting, refundsource])

    // Apply source details when fetched
    useEffect(() => {
        if (sourceDetails) applySourceDetails(sourceDetails)
    }, [sourceDetails, applySourceDetails])

    // Trigger fetch on reference field blur (manual entry)
    const handleReferenceBlur = useCallback(() => {
        const activeId = getActiveReferenceId()
        if (refundsource && activeId) {
            setFetchEnabled(true)
            setCommittedReferenceId(activeId)
        }
    }, [refundsource, getActiveReferenceId])

    // Load master keywords
    const { getOptions, data: keywordsData } = useMasterKeywordOptions([
        'CURRENCY',
        'PENNYDROPSTATUS',
        'PAYEETYPE',
        'PAYMENTMETHOD',
        'REFUNDSOURCE',
    ])
    const currencyOptions =
        getOptions('CURRENCY').length > 0
            ? getOptions('CURRENCY')
            : CURRENCY_OPTIONS
    const pennyDropStatuses = getOptions('PENNYDROPSTATUS')
    const payeeTypes = keywordsData?.PAYEETYPE || []
    const paymentMethods = keywordsData?.PAYMENTMETHOD || []
    const refundSources = keywordsData?.REFUNDSOURCE || []

    // Fetch CDAccountConfig for ReceiptAllocationMethod
    const isCDSource = refundsource === 'CD'
    const { data: cdAccountConfig } = useConfigSettings('CDAccountConfig', {
        enabled: isCDSource,
    })
    const receiptAllocationMethod = cdAccountConfig?.getValue(
        'ReceiptAllocationMethod'
    )

    // Fetch CD receipts when source is CD and account no is available
    const [cdReceipts, setCdReceipts] = useState<
        Array<{ receiptid: string; totalBalance: number }>
    >([])
    useEffect(() => {
        if (
            !isCDSource ||
            !committedReferenceId ||
            receiptAllocationMethod !== 'RECEIPT'
        ) {
            setCdReceipts([])
            return
        }
        const fetchReceipts = async () => {
            const data = await getCashDepositById(
                committedReferenceId,
                undefined,
                {
                    RECEIPTS: {},
                }
            )
            if (data?.receipts) {
                setCdReceipts(
                    data.receipts.map((r) => ({
                        receiptid: r.receiptid,
                        totalBalance: (r.cashdepositreceipts || []).reduce(
                            (sum, cdr) => sum + (cdr.balanceamount || 0),
                            0
                        ),
                    }))
                )
            } else {
                setCdReceipts([])
            }
        }
        fetchReceipts()
    }, [
        isCDSource,
        committedReferenceId,
        refundsource,
        receiptAllocationMethod,
    ])

    // Build payment section errors from RHF errors
    const rhfErrors = form.formState.errors
    const paymentSectionErrors: Record<string, string> = {}
    const bdError = rhfErrors.bankdetails as unknown as
        | { message?: string }
        | undefined
    if (bdError?.message) paymentSectionErrors.bankdetails = bdError.message
    if (rhfErrors.paymentmethod?.message)
        paymentSectionErrors.paymentmethod = rhfErrors.paymentmethod.message

    // Read current paymentmethod for PaymentMethodSection
    const paymentmethod = form.watch('paymentmethod')

    if (isDecrypting) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    return (
        <FormProvider {...form}>
            <div
                className={`${isReviewMode ? '' : 'max-w-7xl mx-auto'} space-y-6 animate-fade-in-stable`}
            >
                {/* Page Header */}
                {!isReviewMode && (
                    <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                        <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-primary-400 via-secondary-400 to-primary-500 pointer-events-none" />
                        <div className="relative p-6">
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={goBack}
                                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 hover:border-slate-300 dark:hover:border-slate-500 shadow-xs hover:shadow-md transition-all duration-200"
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                </button>
                                <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500-20">
                                    <RefreshCcw className="w-7 h-7 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight font-display">
                                        {t(
                                            'refunds.createRefund',
                                            'Create Refund'
                                        )}
                                    </h1>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t(
                                            'refunds.createRefundDesc',
                                            'Process refunds from various financial accounts'
                                        )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Two-column layout */}
                <div
                    className={`flex flex-col ${isReviewMode ? '' : 'xl:flex-row'} gap-6`}
                >
                    {/* Left Column - Main Form */}
                    <div
                        className={`flex-1 ${isReviewMode ? '' : 'xl:w-2/3'} space-y-6`}
                    >
                        <RefundSourceSection
                            refundSources={refundSources}
                            selectedSource={selectedSource}
                            isFieldDisabled={effectiveIsFieldDisabled}
                            onReferenceBlur={handleReferenceBlur}
                            isLoadingSourceDetails={isLoadingSourceDetails}
                            receiptAllocationMethod={receiptAllocationMethod}
                            cdReceipts={cdReceipts}
                        />

                        <RefundDetailsSection
                            currencyOptions={currencyOptions}
                            isFieldDisabled={effectiveIsFieldDisabled}
                            maxRefundAmount={maxRefundAmount}
                        />

                        <RefundPayeeSection
                            payeeTypes={payeeTypes}
                            isAutoPopulated={isPayeeAutoPopulated}
                            onClearAutoPopulated={clearAutoPopulatedPayee}
                        />

                        <PaymentMethodSection
                            value={paymentmethod}
                            onChange={(value) => {
                                form.setValue('paymentmethod', value)
                                form.trigger('paymentmethod')
                            }}
                            bankDetails={bankDetailFields}
                            onAddBank={addBankDetail}
                            onRemoveBank={removeBankDetail}
                            onUpdateBank={updateBankDetail}
                            onSetPrimaryBank={setPrimaryBankDetail}
                            paymentMethods={paymentMethods}
                            pennyDropStatuses={pennyDropStatuses}
                            errors={paymentSectionErrors}
                            title={t('refunds.paymentMethod', 'Payment Method')}
                            subtitle={t(
                                'refunds.paymentMethodDesc',
                                'How the refund will be paid'
                            )}
                            className="animate-fade-in animate-delay-4"
                        />
                    </div>

                    {/* Right Column - Summary Sidebar */}
                    {!isReviewMode && (
                        <div className="xl:w-1/3">
                            <div className="sticky top-20">
                                <RefundSummary
                                    selectedSource={selectedSource}
                                    isSubmitting={isSubmitting}
                                    onSubmit={handleSubmit}
                                    onCancel={goBack}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Review Mode Action Bar */}
                {isReviewMode && !readOnly && (
                    <div className="sticky bottom-0 z-10 flex items-center justify-end gap-3 px-5 py-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 -mx-5 mt-6">
                        {reviewOnCancel && (
                            <button
                                type="button"
                                onClick={reviewOnCancel}
                                disabled={isSubmitting}
                                className="px-5 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                            >
                                {t('common.cancel', 'Cancel')}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-primary-600 hover:bg-primary-700 text-white shadow-xs transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                            {isSubmitting && (
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            )}
                            {t('common.saveChanges', 'Save Changes')}
                        </button>
                    </div>
                )}
            </div>
        </FormProvider>
    )
}

/**
 * Main component wrapped with FormProgressProvider
 */
export const SaveRefund: React.FC<
    SaveRefundContentProps & Partial<IReviewModeProps>
> = (props) => (
    <FormProgressProvider>
        <SaveRefundContent {...props} />
    </FormProgressProvider>
)

export default SaveRefund
