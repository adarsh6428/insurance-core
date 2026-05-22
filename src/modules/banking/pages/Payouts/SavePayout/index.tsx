/**
 * SavePayout - Create Payout Transaction
 * Modal content component with colorful header - used inside Modal wrapper
 * Uses FormProgressContext for dynamic progress tracking
 */
import { useEffect } from 'react'
import { FormProvider } from 'react-hook-form'

import {
    FormProgressProvider,
    useFormProgress,
} from '@/context/FormProgressContext'
import { useTranslation } from '@/context/LanguageContext'
import {
    useMasterKeyword,
    useMasterKeywords,
} from '@/hooks/queries/useMasterKeywords'
import { PaymentMethodSection } from '@/modules/banking/components/shared/PaymentMethodSection'
import { SourceDetailsSection } from '@/modules/banking/components/shared/SourceDetailsSection'

import { AmountBreakdownSection } from './AmountBreakdownSection'
import { PayeeSection } from './PayeeSection'
import { PayoutDetailsSection } from './PayoutDetailsSection'
import { PayoutSourceWithReferenceSection } from './PayoutSourceWithReferenceSection'
import { PayoutSummary } from './PayoutSummary'
import type { PayoutSource, FormData } from './types'
import type { PayoutFormData } from './schema'
import { useSavePayoutForm } from './useSavePayoutForm'

/**
 * Inner component that uses FormProgressContext
 */
interface SavePayoutContentProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    onCancel?: () => void
    isSaving?: boolean
    readOnly?: boolean
}

function SavePayoutContent({ mode = 'page' }: SavePayoutContentProps) {
    const isReviewMode = mode === 'review'
    const { t } = useTranslation()
    const { data: payoutSources = [], isLoading: isLoadingSources } =
        useMasterKeyword('PAYOUTSOURCE')
    const { data: pennyDropStatuses = [] } = useMasterKeyword('PENNYDROPSTATUS')
    const { data: keywordsData } = useMasterKeywords([
        'PAYEETYPE',
        'PAYMENTMETHOD',
        'SUSPENSEACCOUNTTYPE',
        'CDACCOUNTTYPE',
        'REFUNDSOURCE',
        'AMOUNTSPLIT',
        'RECEIPTSOURCE',
        'CLAIMPAYMENTTYPE',
        'COMMISSIONPAYMENTTYPE',
        'EFTMETHOD',
    ])
    const payeeTypes = keywordsData?.PAYEETYPE || []
    const EFT_SUBMETHODS = ['NEFT', 'RTGS', 'IMPS']
    const ALLOWED_PAYOUT_METHODS = ['EFTP', 'CHDP', 'RECEIPT', 'BTS']
    const paymentMethods = (keywordsData?.PAYMENTMETHOD || []).filter(
        (m) =>
            !EFT_SUBMETHODS.includes(m.value) &&
            ALLOWED_PAYOUT_METHODS.includes(m.value)
    )
    const suspenseTypes = (keywordsData?.SUSPENSEACCOUNTTYPE || []).map(
        (t) => ({ value: t.value, label: t.label })
    )
    const cdAccountTypes = (keywordsData?.CDACCOUNTTYPE || []).map((t) => ({
        value: t.value,
        label: t.label,
    }))
    const refundSourceTypes = (keywordsData?.REFUNDSOURCE || []).map((t) => ({
        value: t.value,
        label: t.label,
    }))
    const sourceOptions = keywordsData?.RECEIPTSOURCE || []
    const amountSplitOptions = keywordsData?.AMOUNTSPLIT || []
    const claimPaymentTypes = (keywordsData?.CLAIMPAYMENTTYPE || []).map(
        (t) => ({ value: t.value, label: t.label })
    )
    const commissionPaymentTypes = (
        keywordsData?.COMMISSIONPAYMENTTYPE || []
    ).map((t) => ({ value: t.value, label: t.label }))
    const eftSubMethods = keywordsData?.EFTMETHOD || []

    const {
        form,
        isSubmitting,
        showAmountBreakdown,
        splitTotal,
        updateSplitField,
        removeSplitField,
        addBankDetail,
        removeBankDetail,
        updateBankDetail,
        setPrimaryBank,
        handleSubmit,
        handleCancel,
        toggleAmountBreakdown,
        checkValidity,
    } = useSavePayoutForm()

    // Get progress context and sync form data
    const { setFormData } = useFormProgress()

    // Watch all form values for shared components that still need props
    // This is equivalent to old useFormHandler re-render behavior
    const formData = form.watch()

    // Derive flat errors map for shared components
    const rhfErrors = form.formState.errors
    const errors: Record<string, string> = {}
    for (const [key, err] of Object.entries(rhfErrors)) {
        if (err && typeof err === 'object' && 'message' in err) {
            errors[key] = err.message as string
        }
    }

    // Sync form data with progress context via subscription (not useEffect on watch())
    // Using form.watch(callback) avoids re-render loops caused by watch() returning
    // new object references → useEffect → setFormData → context re-render → loop.
    useEffect(() => {
        setFormData(form.getValues() as unknown as Record<string, unknown>)
        const subscription = form.watch((values) => {
            setFormData(values as unknown as Record<string, unknown>)
        })
        return () => subscription.unsubscribe()
    }, [form, setFormData])

    // Check if all required form fields are filled for bank verification
    // Uses the same validation function as form submit — always in sync
    const formErrors = checkValidity(formData)
    const isFormComplete = Object.keys(formErrors).length === 0

    // Build verification context payload for the VerifyPayoutBankDetails API
    const effectiveMethod =
        formData.paymentmethod === 'EFTP'
            ? formData.eftsubmethod
            : formData.paymentmethod

    const verificationContext: Record<string, unknown> = {
        payoutsource: formData.payoutsource,
        referenceid: {
            policyid: formData.policyid || undefined,
            commissionpaymenttype: formData.commissionpaymenttype || undefined,
        },
        payoutamount: parseFloat(formData.payoutamount) || 0,
        effectivedate: formData.effectivedate,
        instrument: formData.paymentmethod,
        payeedetails: {
            payeeid: formData.payeeid,
            payeetype: formData.payeetype,
            payeename: formData.payeename,
        },
        instrumentdetails: {
            method: effectiveMethod || undefined,
        },
        paymentdetails: {},
        param: {},
    }

    // Helper to update a single field — adapter for shared components
    const updateField = (field: keyof FormData | string, value: unknown) => {
        form.setValue(field as keyof PayoutFormData, value as never)
    }

    return (
        <FormProvider {...form}>
            <div
                className={`${isReviewMode ? '' : 'max-w-7xl mx-auto'} space-y-6 animate-fade-in-stable`}
            >
                <div
                    className={`flex flex-col ${isReviewMode ? '' : 'xl:flex-row'} gap-6`}
                >
                    {/* Left Column - Main Form */}
                    <div
                        className={`flex-1 ${isReviewMode ? '' : 'xl:w-2/3'} space-y-6`}
                    >
                        <PayoutSourceWithReferenceSection
                            sources={payoutSources}
                            suspenseTypes={suspenseTypes}
                            cdAccountTypes={cdAccountTypes}
                            refundSourceTypes={refundSourceTypes}
                            claimPaymentTypes={claimPaymentTypes}
                            commissionPaymentTypes={commissionPaymentTypes}
                            isLoading={isLoadingSources}
                        />

                        <PayoutDetailsSection />

                        <PayeeSection payeeTypes={payeeTypes} />

                        <SourceDetailsSection
                            formData={formData}
                            onFieldChange={(field, value) =>
                                updateField(field as keyof FormData, value)
                            }
                            sourceOptions={sourceOptions}
                            errors={errors}
                            title={t('payouts.sourceDetails', 'Source Details')}
                            subtitle={t(
                                'payouts.sourceDetailsDesc',
                                'Where did this payout originate?'
                            )}
                            translationPrefix="payouts"
                        />

                        <PaymentMethodSection
                            value={formData.paymentmethod}
                            onChange={(value) => {
                                updateField(
                                    'paymentmethod',
                                    value as FormData['paymentmethod']
                                )
                                if (value !== 'EFTP') {
                                    updateField('eftsubmethod', '')
                                }
                            }}
                            bankDetails={formData.bankdetails}
                            onAddBank={addBankDetail}
                            onRemoveBank={removeBankDetail}
                            onUpdateBank={updateBankDetail}
                            onSetPrimaryBank={setPrimaryBank}
                            paymentMethods={paymentMethods}
                            pennyDropStatuses={pennyDropStatuses}
                            cashDepositAccountNo={
                                formData.paymentcashdepositaccountno
                            }
                            onCashDepositAccountChange={(value) =>
                                updateField(
                                    'paymentcashdepositaccountno',
                                    value
                                )
                            }
                            eftSubMethods={eftSubMethods}
                            eftSubMethod={formData.eftsubmethod}
                            onEftSubMethodChange={(value) =>
                                updateField('eftsubmethod', value)
                            }
                            errors={errors}
                            title={t(
                                'payouts.paymentInstrument',
                                'Payment Instrument'
                            )}
                            subtitle={t(
                                'payouts.paymentInstrumentDesc',
                                'How the payment will be made'
                            )}
                            verificationContext={verificationContext}
                            isFormComplete={isFormComplete}
                        />

                        <AmountBreakdownSection
                            amountsplit={formData.amountsplit}
                            onSplitFieldChange={updateSplitField}
                            onRemoveSplitField={removeSplitField}
                            splitOptions={amountSplitOptions}
                            payoutAmount={formData.payoutamount}
                            splitTotal={splitTotal}
                            showBreakdown={showAmountBreakdown}
                            onToggleBreakdown={toggleAmountBreakdown}
                        />
                    </div>

                    {/* Right Column - Summary Sidebar */}
                    <div className="xl:w-1/3">
                        <div className="sticky top-20">
                            <PayoutSummary
                                splitTotal={splitTotal}
                                showAmountBreakdown={showAmountBreakdown}
                                isSubmitting={isSubmitting}
                                onSubmit={handleSubmit}
                                onCancel={handleCancel}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </FormProvider>
    )
}

interface SavePayoutProps {
    /** Called when payout is successfully saved */
    onSuccess?: () => void
    /** Called when user cancels */
    onCancel?: () => void
}

/**
 * Main component wrapped with FormProgressProvider
 */
export default function SavePayout({
    onSuccess: _onSuccess,
    onCancel: _onCancel,
}: SavePayoutProps = {}) {
    // TODO: Wire up onSuccess/onCancel callbacks to form actions
    return (
        <FormProgressProvider>
            <SavePayoutContent />
        </FormProgressProvider>
    )
}

export type { PayoutSource }
