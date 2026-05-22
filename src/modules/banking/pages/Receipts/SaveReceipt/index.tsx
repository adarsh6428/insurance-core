/**
 * SaveReceipt - Create new payment receipt with complete API integration
 * Orchestrator component - delegates to section components
 * Uses FormProgressContext for dynamic progress tracking
 *
 * Flow:
 * - Receipt Form with embedded mapping section (always visible when payer selected)
 * - Single save action includes both receipt details and mappings
 */
import React, { useCallback, useEffect, useRef } from 'react'
import { FormProvider } from 'react-hook-form'
import { overridable } from '@/lib/overridable'
import { Receipt, ArrowLeft } from 'lucide-react'
import { PageLoader, EditModeBanner } from '@/components/ui'
import { InstrumentWithDetailsSection } from '@/components/shared'
import { getAllCashDeposits } from '@modules/banking/services/financialInstrumentsService'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useCurrencyOptions } from '@/hooks/queries/useCurrencyOptions'
import { useConfigSettings } from '@/services/configService'
import { useScrollToEditable } from '@/modules/banking/hooks'
import {
    FormProgressProvider,
    useFormProgress,
} from '@/context/FormProgressContext'
import { useGoBack } from '@/hooks'

import { useSaveReceiptForm } from './useSaveReceiptForm'
import { PayerSection } from './PayerSection'
import { CustomerDetailsSection } from './CustomerDetailsSection'
import { ReceiptDetailsSection } from './ReceiptDetailsSection'
import { SourceDetailsSection } from '@/modules/banking/components/shared'
import { ReceiptSummary } from './ReceiptSummary'
import type { FormData } from './types'
import { ReceiptMappingSection } from '../components/ReceiptMapping'

export interface SaveReceiptProps {
    /** Display mode - page (default), modal, or review */
    mode?: 'page' | 'modal' | 'review'
    /** Target account to allocate receipt to (for Add Funds flow) */
    targetAllocation?: {
        accountType: string
        accountId: string
        accountLabel?: string
    }
    /** Source instrument for Utilise flow - prefills instrument type, account number, and payer */
    sourceInstrument?: {
        /** Instrument type: CHDP, BKGT, CRLN */
        instrumentType: 'CHDP' | 'BKGT' | 'CRLN'
        /** Account number (CD/BG/CL account no) */
        accountNo: string
        /** Optional label for display */
        accountLabel?: string
        /** Payer type derived from account holder (lowercase to match form fields) */
        payertype?: string
        /** Payer ID derived from account holder */
        payerid?: string
        /** Payer name derived from account holder */
        payername?: string
        /** Currency code from the account */
        currencycode?: string
        /** Available balance from the account */
        balanceAmount?: number
    }
    /** Review data from service request inputstring (review mode) */
    reviewData?: Record<string, unknown>
    /** Save callback for review mode */
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    /** Whether save is in progress (review mode) */
    isSaving?: boolean
    /** Callback after successful save (modal mode) */
    onSuccess?: () => void
    /** Callback to cancel/close (modal/review mode) */
    onCancel?: () => void
    /** When true, all fields are read-only (e.g. review display without edit) */
    readOnly?: boolean
    /** Hide instrument date fields (cheque date, DD date, transfer date) */
    hideInstrumentDate?: boolean
    /** When true, auto-fills intermediary ID from the selected CD account's intermediary details */
    autoFillIntermediaryFromCD?: boolean
}

/**
 * Inner component that uses FormProgressContext
 */
const SaveReceiptContent: React.FC<SaveReceiptProps> = ({
    mode = 'page',
    targetAllocation,
    sourceInstrument,
    reviewData,
    onSave,
    isSaving: isSavingReview,
    onSuccess,
    onCancel,
    readOnly,
    hideInstrumentDate,
    autoFillIntermediaryFromCD,
}) => {
    const isReviewMode = mode === 'review'
    const {
        form,
        formData: formDataRaw,
        errors,
        submitting,
        // Embedded mapping state
        selectedMappings,
        selectedPurpose,
        reviewInitialMappingsRef,
        reviewInitialPurposeRef,
        isMappingMandatory,
        allowMultiplePurposes,
        mappingProgress,
        handleAllocationsChange,
        handlePurposeChange,
        handleMappingValidationChange,
        // Other state
        denominationTotal,
        updateField,
        updateDenomination,
        removeDenomination,
        handleSubmit,
        t,
        isEditMode,
        initialLoading,
        editReceiptId,
        isFieldEditable,
        isModalMode,
        onCancel: handleCancel,
        allowedInstrumentsForTarget,
        // Date validation
        effectiveDateRange,
        instrumentDateRange,
        maxDecimalPlaces,
    } = useSaveReceiptForm({
        mode,
        targetAllocation,
        sourceInstrument,
        reviewData,
        onSave,
        isSaving: isSavingReview,
        onSuccess,
        onCancel,
    })

    // Cast to FormData for sub-components that expect union types (PayerType, etc.)
    const formData = formDataRaw as unknown as FormData

    const effectiveIsFieldEditable = readOnly ? () => false : isFieldEditable

    // Get progress context and sync form data via subscription (not watch())
    // Using form.watch(callback) avoids re-render loops: watch() returns a new
    // object reference on every render → useEffect fires → setFormData updates
    // context state → context re-renders consumers → watch() returns new ref → loop.
    const { setFormData } = useFormProgress()

    useEffect(() => {
        // Set initial form data
        setFormData(form.getValues() as unknown as Record<string, unknown>)
        // Subscribe to form changes without causing component re-renders
        const subscription = form.watch((values) => {
            setFormData(values as unknown as Record<string, unknown>)
        })
        return () => subscription.unsubscribe()
    }, [form, setFormData])

    // Auto-fill intermediary ID from CD account when enabled
    const intermediaryAutoFilledRef = useRef(false)

    useEffect(() => {
        if (!autoFillIntermediaryFromCD) return
        if (formData.instrument !== 'CHDP') {
            intermediaryAutoFilledRef.current = false
            return
        }
        const cdAccountNo = formData.cashdepositaccountno
        if (!cdAccountNo) {
            intermediaryAutoFilledRef.current = false
            return
        }

        getAllCashDeposits(
            { CASHDEPOSITACCOUNTNO: cdAccountNo },
            { INTERMEDIARYDETAILS: {} }
        )
            .then((deposits) => {
                const intermediaryId =
                    deposits[0]?.intermediarydetails?.intermediaryid
                if (intermediaryId) {
                    updateField('intermediaryid', intermediaryId)
                    intermediaryAutoFilledRef.current = true
                } else {
                    intermediaryAutoFilledRef.current = false
                }
            })
            .catch(() => {
                intermediaryAutoFilledRef.current = false
            })
    }, [
        autoFillIntermediaryFromCD,
        formData.instrument,
        formData.cashdepositaccountno,
        updateField,
    ])

    // Wrap isFieldEditable to lock intermediary field when auto-filled from CD account
    const wrappedIsFieldEditable = useCallback(
        (field: string) => {
            if (
                autoFillIntermediaryFromCD &&
                intermediaryAutoFilledRef.current &&
                field === 'intermediaryid'
            ) {
                return false
            }
            return effectiveIsFieldEditable(field)
        },
        [autoFillIntermediaryFromCD, effectiveIsFieldEditable]
    )

    // Scroll to first editable field in edit mode
    const { containerRef: formContainerRef } = useScrollToEditable({
        isEditMode,
        isLoading: initialLoading,
        highlightFields: true,
    })

    // Load master keywords for dropdowns
    const { getOptions } = useMasterKeywordOptions([
        'PAYERTYPE',
        'RECEIPTSOURCE',
        'RECEIPTINSTRUMENT',
        'CURRENCY',
    ])
    const payerTypeOptions = getOptions('PAYERTYPE')
    const sourceOptions = getOptions('RECEIPTSOURCE')
    const { dropdownOptions: currencyOptions } = useCurrencyOptions()

    // Load receipt config
    const { data: receiptConfig } = useConfigSettings('ReceiptConfig')
    const cashDenominations =
        receiptConfig?.getValueAsJson<Record<string, number[]>>(
            'CashDenominations'
        )
    const denominations = cashDenominations?.[formData.currencycode] || []

    // Filter out orphan and payout instrument types
    const instrumentOptions = getOptions('RECEIPTINSTRUMENT').filter(
        (opt) => opt.value !== 'ORPH' && opt.value !== 'PYOT'
    )

    // Determine if mapping section should be shown
    // Show when: NOT edit mode AND payer AND instrument are selected AND NOT in modal mode with targetAllocation (Add Funds flow auto-allocates)
    // Mapping is only done during creation - edits to mappings are done via separate modal from listing
    const showMappingSection =
        !isEditMode &&
        formData.payerid &&
        formData.payertype &&
        formData.instrument &&
        !(isModalMode && targetAllocation)

    // Context-aware back navigation - in edit mode goes to details, otherwise to listing
    const goBack = useGoBack('/banking/receipts', {
        detailsPathPattern: '/banking/receipts/:id',
    })

    // Show loading state when loading existing receipt for edit
    if (initialLoading) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    return (
        <FormProvider {...form}>
            <div
                ref={formContainerRef}
                className={`${isModalMode || isReviewMode ? '' : 'max-w-7xl mx-auto'} space-y-6 animate-fade-in-stable`}
            >
                {/* Page Header - Hidden in modal and review mode */}
                {!isModalMode && !isReviewMode && (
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
                                <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500-25">
                                    <Receipt className="w-7 h-7 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight font-display">
                                        {isEditMode
                                            ? t(
                                                  'receipts.editReceipt',
                                                  'Edit Receipt'
                                              )
                                            : t(
                                                  'receipts.newReceipt',
                                                  'New Receipt'
                                              )}
                                    </h1>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {isEditMode
                                            ? `${t('receipts.editReceiptDesc', 'Update receipt details')} - ${editReceiptId}`
                                            : t(
                                                  'receipts.createReceiptDesc',
                                                  'Record a new payment receipt'
                                              )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Edit Mode Banner */}
                {isEditMode && !isModalMode && (
                    <EditModeBanner
                        entityType={t('receipts.receipt', 'Receipt')}
                        message={t(
                            'receipts.editModeMessage',
                            'Some fields are locked based on the current receipt status. Editable fields are highlighted.'
                        )}
                    />
                )}

                {/* Two-column layout (single column in review mode) */}
                <div
                    className={`flex flex-col ${isReviewMode ? '' : 'xl:flex-row'} gap-6`}
                >
                    {/* Left Column - Main Form */}
                    <div
                        className={`flex-1 ${isReviewMode ? '' : 'xl:w-2/3'} space-y-6`}
                    >
                        {/* 1. WHO is paying */}
                        <PayerSection
                            formData={formData}
                            onFieldChange={updateField}
                            payerTypes={payerTypeOptions}
                            errors={errors}
                            isFieldEditable={effectiveIsFieldEditable}
                        />

                        {/* 1b. WHICH customer (only for Agent payer type) */}
                        {formData.payertype === 'AGNT' && (
                            <CustomerDetailsSection
                                formData={formData}
                                onFieldChange={updateField}
                                errors={errors}
                                isFieldEditable={effectiveIsFieldEditable}
                            />
                        )}

                        {/* 2. WHERE is it coming from */}
                        <SourceDetailsSection
                            formData={formData}
                            onFieldChange={(field, value) =>
                                updateField(
                                    field as keyof typeof formData,
                                    value
                                )
                            }
                            sourceOptions={sourceOptions}
                            errors={errors}
                            isFieldEditable={wrappedIsFieldEditable}
                            translationPrefix="receipts"
                        />

                        {/* 3. HOW are they paying (unlocks validation configs) */}
                        <InstrumentWithDetailsSection
                            formData={formData}
                            onFieldChange={updateField}
                            onInstrumentChange={(instrument) =>
                                updateField('instrument', instrument)
                            }
                            onDenominationChange={updateDenomination}
                            onRemoveDenomination={removeDenomination}
                            instruments={instrumentOptions}
                            allowedInstruments={allowedInstrumentsForTarget}
                            denominations={denominations}
                            denominationTotal={denominationTotal}
                            errors={errors}
                            isFieldEditable={effectiveIsFieldEditable}
                            instrumentDateRange={instrumentDateRange}
                            payerId={formData.payerid}
                            payerType={formData.payertype}
                            excludeAccountId={targetAllocation?.accountId}
                            hideInstrumentDate={hideInstrumentDate}
                        />

                        {/* 4. WHAT are the details (validated by instrument rules) */}
                        <ReceiptDetailsSection
                            formData={formData}
                            onFieldChange={updateField}
                            currencyOptions={currencyOptions}
                            errors={errors}
                            isFieldEditable={effectiveIsFieldEditable}
                            effectiveDateRange={effectiveDateRange}
                            maxDecimalPlaces={maxDecimalPlaces}
                        />

                        {/* 5. WHERE to apply it (needs payer + instrument + amount) */}
                        {showMappingSection && (
                            <ReceiptMappingSection
                                mode="embedded"
                                payerId={formData.payerid}
                                payerType={
                                    formData.payertype as
                                        | 'CUST'
                                        | 'AGNT'
                                        | 'REIN'
                                        | 'OTHR'
                                }
                                availableAmount={
                                    parseFloat(formData.receivedamount) || 0
                                }
                                isMandatory={isMappingMandatory}
                                currencyCode={formData.currencycode}
                                initialMappings={
                                    isReviewMode
                                        ? reviewInitialMappingsRef.current
                                        : selectedMappings
                                }
                                initialPurpose={
                                    isReviewMode
                                        ? reviewInitialPurposeRef.current
                                        : selectedPurpose
                                }
                                allowMultiplePurposes={allowMultiplePurposes}
                                instrument={formData.instrument}
                                excludeReferenceId={
                                    formData.instrument === 'BKGT'
                                        ? formData.bankguaranteeno
                                        : formData.instrument === 'CRLN'
                                          ? formData.creditlineaccountno
                                          : formData.cashdepositaccountno
                                }
                                onAllocationsChange={handleAllocationsChange}
                                onPurposeChange={handlePurposeChange}
                                onValidationChange={
                                    handleMappingValidationChange
                                }
                                isEditable={effectiveIsFieldEditable('mapping')}
                            />
                        )}
                    </div>

                    {/* Right Column - Summary Sidebar (hidden in review mode) */}
                    {!isReviewMode && (
                        <div className="xl:w-1/3">
                            <div className="sticky top-20">
                                <ReceiptSummary
                                    formData={formData}
                                    payerTypeOptions={payerTypeOptions}
                                    sourceOptions={sourceOptions}
                                    instrumentOptions={instrumentOptions}
                                    isSubmitting={submitting}
                                    isEditMode={isEditMode}
                                    mappingCount={selectedMappings.length}
                                    isMappingMandatory={isMappingMandatory}
                                    mappingProgress={mappingProgress}
                                    onSubmit={() =>
                                        handleSubmit({
                                            preventDefault: () => {},
                                        } as React.FormEvent)
                                    }
                                    onCancel={() =>
                                        isModalMode && handleCancel
                                            ? handleCancel()
                                            : goBack()
                                    }
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Review mode action bar */}
                {isReviewMode && !readOnly && (
                    <div className="sticky bottom-0 z-10 flex items-center justify-end gap-3 px-5 py-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 -mx-5 mt-6">
                        {onCancel && (
                            <button
                                type="button"
                                onClick={onCancel}
                                disabled={submitting}
                                className="px-5 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                            >
                                {t('common.cancel', 'Cancel')}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() =>
                                handleSubmit({
                                    preventDefault: () => {},
                                } as React.FormEvent)
                            }
                            disabled={submitting}
                            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-primary-600 hover:bg-primary-700 text-white shadow-xs transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                            {submitting && (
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
 * Base component wrapped with FormProgressProvider (non-overridable).
 * Used by client overrides to avoid circular rendering.
 */
export const SaveReceiptBase: React.FC<SaveReceiptProps> = (props) => (
    <FormProgressProvider>
        <SaveReceiptContent {...props} />
    </FormProgressProvider>
)

/**
 * Main component - overridable by clients
 */
export const SaveReceipt = overridable('SaveReceipt', SaveReceiptBase)

export default SaveReceipt
