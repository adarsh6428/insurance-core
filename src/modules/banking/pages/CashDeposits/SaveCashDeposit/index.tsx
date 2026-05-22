/**
 * SaveCashDeposit - Create/Edit cash deposit account
 * Orchestrator component - delegates to section components
 * Uses FormProgressContext for dynamic progress tracking
 */
import React, { useCallback, useEffect, useRef } from 'react'
import { FormProvider } from 'react-hook-form'
import { Wallet, ArrowLeft } from 'lucide-react'
import { PageLoader, EditModeBanner } from '@/components/ui'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useSaveCashDepositForm } from './useSaveCashDepositForm'
import { AccountHolderWithDetailsSection } from '@/components/shared'
import { RMDetailsRepeater, LimitModal } from '@/modules/banking/components'
import type { LimitModalHandle } from '@/modules/banking/components'
import { useScrollToEditable } from '@/modules/banking/hooks'
import { IntermediarySection } from './IntermediarySection'
import { AccountSettingsSection } from './AccountSettingsSection'
import { ExistingLimitsSection } from './ExistingLimitsSection'
import { CashDepositSummary } from './CashDepositSummary'
import type { FormData } from './types'
import {
    FormProgressProvider,
    useFormProgress,
} from '@/context/FormProgressContext'
import { useGoBack } from '@/hooks'
import type { IReviewModeProps } from '@/pages/Operations/ServiceRequests/types'

interface SaveCashDepositContentProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    onCancel?: () => void
    isSaving?: boolean
    readOnly?: boolean
}

/**
 * Inner component that uses FormProgressContext
 */
const SaveCashDepositContent: React.FC<SaveCashDepositContentProps> = ({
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
        formData,
        errors,
        isSubmitting,
        updateField,
        handleAccountTypeChange,
        handleSubmit,
        parsedLimit,
        getAccountHolderName,
        getAccountTypeLabel,
        t,
        isEditMode,
        initialLoading,
        editAccountNo,
        existingLimits,
        isFieldEditable,
        displayLimits,
        hasPendingLimitChanges,
        addRMEntry,
        removeRMEntry,
        updateRMEntry,
        // Inline limit management (create mode)
        limitSectionCollapsed,
        toggleLimitSection,
        addPendingLimit,
        removePendingLimit,
        updatePendingLimit,
        pendingLimits,
    } = useSaveCashDepositForm({
        mode,
        reviewData,
        onSave,
        isSaving: isSavingReview,
    })

    const effectiveIsFieldEditable = readOnly ? () => false : isFieldEditable

    // Ref to access LimitModal's unsaved form data on submit
    const limitModalRef = useRef<LimitModalHandle>(null)

    // Wraps handleSubmit to auto-capture any unsaved limit from the LimitModal before submitting
    const handleSubmitWithLimits = useCallback(() => {
        // If the user has filled out the limit form but not clicked "Add Limit", capture it now
        if (limitModalRef.current) {
            const unsavedLimit = limitModalRef.current.getCurrentFormLimit()
            if (unsavedLimit) {
                addPendingLimit(unsavedLimit)
                // Clear the form so re-submitting after validation errors doesn't add it again
                limitModalRef.current.clearForm()
            }
        }
        // Defer submit to next tick so the newly added limit state is committed
        setTimeout(() => handleSubmit(), 0)
    }, [handleSubmit, addPendingLimit])

    // Get progress context and sync form data via subscription (not watch())
    // Using form.watch(callback) avoids re-render loops: watch() returns a new
    // object reference on every render → useEffect fires → setFormData updates
    // context state → context re-renders consumers → watch() returns new ref → loop.
    const { setFormData } = useFormProgress()

    useEffect(() => {
        // Set initial form data
        setFormData(form.getValues() as Record<string, unknown>)
        // Subscribe to form changes without causing component re-renders
        const subscription = form.watch((values) => {
            setFormData(values as Record<string, unknown>)
        })
        return () => subscription.unsubscribe()
    }, [form, setFormData])

    // Fetch master keywords
    const { data: keywordsData } = useMasterKeywordOptions([
        'CDACCOUNTTYPE',
        'CUSTOMERTYPE',
    ])
    const accountTypes = (keywordsData?.CDACCOUNTTYPE || []).map((t) => ({
        value: t.value,
        label: t.label,
        description: t.label,
    }))

    // KIWI will remove this filter once GHI removes this from the list
    const customerTypes = (keywordsData?.CUSTOMERTYPE || [])
        .filter((t) => t.value.toUpperCase() !== 'GROUP')
        .map((t) => ({ value: t.value, label: t.label }))

    // Scroll to first editable field in edit mode
    const { containerRef: formContainerRef } = useScrollToEditable({
        isEditMode,
        isLoading: initialLoading,
        highlightFields: true,
    })

    // Context-aware back navigation - in edit mode goes to details, otherwise to listing
    const goBack = useGoBack('/banking/cash-deposits', {
        detailsPathPattern: '/banking/cash-deposits/:id',
    })

    // Loading state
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
                className={`${isReviewMode ? '' : 'max-w-7xl mx-auto'} space-y-6 animate-fade-in-stable`}
            >
                {/* Page Header - Hidden in review mode */}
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
                                <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/20">
                                    <Wallet className="w-7 h-7 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white font-display">
                                        {isEditMode
                                            ? t(
                                                  'cashDeposits.editAccount',
                                                  'Edit Cash Deposit Account'
                                              )
                                            : t(
                                                  'cashDeposits.createNew',
                                                  'Create Cash Deposit Account'
                                              )}
                                    </h1>
                                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                                        {isEditMode
                                            ? `${t('cashDeposits.editDesc', 'Update cash deposit account details')} - ${editAccountNo}`
                                            : t(
                                                  'cashDeposits.createDesc',
                                                  'Set up a new cash deposit account for agents, customers, or financiers'
                                              )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Edit Mode Banner */}
                {isEditMode && (
                    <EditModeBanner
                        entityType={t(
                            'cashDeposits.cashDeposit',
                            'Cash Deposit'
                        )}
                        message={t(
                            'cashDeposits.editModeMessage',
                            'Some fields are locked based on the current account status. Editable fields are highlighted.'
                        )}
                    />
                )}

                {/* Two-column layout */}
                <div
                    className={`flex flex-col ${isReviewMode ? '' : 'xl:flex-row'} gap-6`}
                >
                    {/* Left Column - Main Form */}
                    <div
                        className={`flex-1 ${isReviewMode ? '' : 'xl:w-2/3'} space-y-6`}
                    >
                        {/* Account Holder Details */}
                        <AccountHolderWithDetailsSection
                            formData={{
                                accounttype: formData.accounttype,
                                agentid: formData.agentid,
                                agentname: formData.agentname,
                                customertype: formData.customertype,
                                customerid: formData.customerid,
                                customername: formData.customername,
                                financierid: formData.financierid,
                                financiername: formData.financiername,
                                pan: formData.pan,
                            }}
                            onFieldChange={(field: string, value: string) =>
                                updateField(field, value)
                            }
                            onAccountTypeChange={(type) =>
                                handleAccountTypeChange(
                                    type as 'ACD' | 'CCD' | 'FCD'
                                )
                            }
                            accountTypes={accountTypes}
                            customerTypes={customerTypes}
                            errors={errors}
                            isFieldEditable={effectiveIsFieldEditable}
                            isEditMode={isEditMode}
                            theme="primary"
                        />

                        {/* Intermediary Details (Required for CCD/FCD) */}
                        {(formData.accounttype === 'CCD' ||
                            formData.accounttype === 'FCD') && (
                            <IntermediarySection
                                formData={formData as unknown as FormData}
                                onFieldChange={
                                    updateField as (
                                        field: keyof FormData,
                                        value: string
                                    ) => void
                                }
                                errors={errors}
                                isFieldEditable={effectiveIsFieldEditable}
                            />
                        )}

                        {/* Account Settings */}
                        <AccountSettingsSection
                            formData={formData as unknown as FormData}
                            onFieldChange={
                                updateField as (
                                    field: keyof FormData,
                                    value: string
                                ) => void
                            }
                            errors={errors}
                            isFieldEditable={effectiveIsFieldEditable}
                            isEditMode={isEditMode}
                        />

                        {/* RM Details - Repeater */}
                        <RMDetailsRepeater
                            rmdetails={formData.rmdetails}
                            onAdd={addRMEntry}
                            onRemove={removeRMEntry}
                            onUpdate={updateRMEntry}
                            disabled={!effectiveIsFieldEditable('rmdetails')}
                            className="animate-fade-in animate-delay-4"
                        />

                        {/* Existing Limits Section (Edit Mode Only) */}
                        {isEditMode && (
                            <ExistingLimitsSection
                                existingLimits={existingLimits}
                                displayLimits={displayLimits}
                                hasPendingLimitChanges={hasPendingLimitChanges}
                            />
                        )}

                        {/* Inline Limit Configuration (Create Mode Only) */}
                        {!isEditMode && (
                            <LimitModal
                                mode="inline"
                                onSave={addPendingLimit}
                                onUpdate={updatePendingLimit}
                                pendingLimits={pendingLimits}
                                onRemoveLimit={removePendingLimit}
                                currencyCode={formData.currencycode}
                                effectiveDate={formData.effectivedate}
                                collapsed={limitSectionCollapsed}
                                onToggleCollapse={toggleLimitSection}
                                limitModalRef={limitModalRef}
                            />
                        )}
                    </div>

                    {/* Right Column - Summary Sidebar */}
                    {!isReviewMode && (
                        <div className="xl:w-1/3">
                            <CashDepositSummary
                                accountTypeLabel={getAccountTypeLabel()}
                                accountHolderName={getAccountHolderName()}
                                parsedLimit={parsedLimit}
                                effectiveDate={formData.effectivedate}
                                isEditMode={isEditMode}
                                isSubmitting={isSubmitting}
                                onSubmit={handleSubmitWithLimits}
                                onCancel={goBack}
                            />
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
                            onClick={handleSubmitWithLimits}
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
export const SaveCashDeposit: React.FC<
    SaveCashDepositContentProps & Partial<IReviewModeProps>
> = (props) => (
    <FormProgressProvider>
        <SaveCashDepositContent {...props} />
    </FormProgressProvider>
)

export default SaveCashDeposit
