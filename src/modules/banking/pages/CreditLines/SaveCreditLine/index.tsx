/**
 * SaveCreditLine - Create new credit line provision
 * Professional fintech design with party details management
 * Uses FormProgressContext for dynamic progress tracking
 * Uses React Hook Form + Zod for form state management
 */
import React, { useEffect } from 'react'
import { FormProvider, useController } from 'react-hook-form'
import {
    CreditCard,
    User,
    Banknote,
    ArrowLeft,
    Save,
    Phone,
    Mail,
    Hash,
    FileText,
    Loader2,
    Percent,
    Clock,
    Shield,
    CheckCircle2,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { TrackedFormSection } from '@/components/ui'
import {
    RHFTextInput,
    RHFDropdown,
    RHFDateInput,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'
import { formatCurrency, CURRENCY_OPTIONS } from '@/constants/currency'
import { useSaveCreditLineForm } from './useSaveCreditLineForm'
import { PARTY_TYPES } from './constants'
import { RMDetailsRepeater } from '@/modules/banking/components'
import {
    FormProgressProvider,
    useFormProgress,
} from '@/context/FormProgressContext'
import { useGoBack } from '@/hooks'
import type { IReviewModeProps } from '@/pages/Operations/ServiceRequests/types'

/**
 * Inner component that uses FormProgressContext
 */
interface SaveCreditLineContentProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    onCancel?: () => void
    isSaving?: boolean
    readOnly?: boolean
}

const SaveCreditLineContent: React.FC<SaveCreditLineContentProps> = ({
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
        handleSubmit,
        parsedLimit,
        getPartyTypeLabel,
        t,
        // RM repeater
        rmFields,
        addRMEntry,
        removeRMEntry,
        updateRMEntry,
    } = useSaveCreditLineForm({
        mode,
        reviewData,
        onSave,
        isSaving: isSavingReview,
    })

    const isSubmitting = form.formState.isSubmitting

    // PartyType button selector via useController
    const { field: partyTypeField } = useController({
        name: 'partytype',
        control: form.control,
    })

    // Sync form data with progress context via watch subscription (zero re-renders)
    const { progress, setFormData } = useFormProgress()
    useEffect(() => {
        const subscription = form.watch((data) => {
            setFormData(data as Record<string, unknown>)
        })
        return () => subscription.unsubscribe()
    }, [form, setFormData])

    // Targeted watch for sidebar summary
    const [
        watchPartyType,
        watchPartyName,
        watchEffectiveDate,
        watchExpiryDate,
        watchInterestRate,
    ] = form.watch([
        'partytype',
        'partyname',
        'effectivedate',
        'expirydate',
        'interestrate',
    ])

    // Context-aware back navigation
    const goBack = useGoBack('/banking/credit-lines', {
        detailsPathPattern: '/banking/credit-lines/:id',
    })

    return (
        <FormProvider {...form}>
            <div
                className={`${isReviewMode ? '' : 'max-w-7xl mx-auto'} space-y-6 animate-fade-in-stable`}
            >
                {/* Premium Header Card - Hidden in review mode */}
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
                                    <CreditCard className="w-7 h-7 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight font-display">
                                        {t(
                                            'creditLines.provision',
                                            'New Credit Line'
                                        )}
                                    </h1>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t(
                                            'creditLines.provisionDesc',
                                            'Create a new credit line provision'
                                        )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div
                    className={`flex flex-col ${isReviewMode ? '' : 'xl:flex-row'} gap-6`}
                >
                    {/* Main Form */}
                    <div
                        className={`flex-1 ${isReviewMode ? '' : 'xl:w-2/3'} space-y-6`}
                    >
                        {/* Party Details */}
                        <TrackedFormSection
                            sectionId="partyDetails"
                            icon={<User />}
                            title={t(
                                'creditLines.partyDetails',
                                'Party Details'
                            )}
                            subtitle={t(
                                'creditLines.partyDetailsDesc',
                                'Information about the credit beneficiary'
                            )}
                            theme="primary"
                            className="animate-fade-in"
                        >
                            {/* Party Type Selection — custom button grid via useController */}
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                                    {t('creditLines.partyType', 'Party Type')}
                                    <span className="text-rose-500 ml-1">
                                        *
                                    </span>
                                </label>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {PARTY_TYPES.map((type) => (
                                        <button
                                            key={type.value}
                                            type="button"
                                            onClick={() =>
                                                partyTypeField.onChange(
                                                    partyTypeField.value ===
                                                        type.value
                                                        ? ''
                                                        : type.value
                                                )
                                            }
                                            className={`relative flex flex-col items-center gap-2 p-3 rounded-lg border transition-all duration-200 ${
                                                partyTypeField.value ===
                                                type.value
                                                    ? 'border-primary-400 dark:border-primary-500 bg-primary-50/50 dark:bg-primary-900/20'
                                                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                            }`}
                                        >
                                            {partyTypeField.value ===
                                                type.value && (
                                                <CheckCircle2 className="absolute top-1.5 right-1.5 w-4 h-4 text-primary-500" />
                                            )}
                                            <div
                                                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                                    partyTypeField.value ===
                                                    type.value
                                                        ? 'bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400'
                                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                                }`}
                                            >
                                                {type.icon}
                                            </div>
                                            <span
                                                className={`text-sm font-medium ${partyTypeField.value === type.value ? 'text-primary-700 dark:text-primary-300' : 'text-slate-700 dark:text-slate-300'}`}
                                            >
                                                {type.label}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                <RHFTextInput
                                    name="partyid"
                                    label={t('creditLines.partyId', 'Party ID')}
                                    required
                                    placeholder={t(
                                        'creditLines.enterPartyId',
                                        'Enter party ID'
                                    )}
                                    startAdornment={
                                        <Hash className="w-4 h-4" />
                                    }
                                />
                                <RHFTextInput
                                    name="partyname"
                                    label={t(
                                        'creditLines.partyName',
                                        'Party Name'
                                    )}
                                    required
                                    placeholder={t(
                                        'creditLines.enterPartyName',
                                        'Enter party name'
                                    )}
                                />
                                <RHFTextInput
                                    name="contactnumber"
                                    label={t(
                                        'creditLines.contactNumber',
                                        'Contact Number'
                                    )}
                                    placeholder={t(
                                        'creditLines.enterPhone',
                                        'Enter phone number'
                                    )}
                                    startAdornment={
                                        <Phone className="w-4 h-4" />
                                    }
                                />
                                <RHFTextInput
                                    name="email"
                                    fieldType="email"
                                    label={t('creditLines.email', 'Email')}
                                    placeholder={t(
                                        'creditLines.enterEmail',
                                        'Enter email address'
                                    )}
                                    startAdornment={
                                        <Mail className="w-4 h-4" />
                                    }
                                />
                            </div>
                        </TrackedFormSection>

                        {/* Credit Line Details */}
                        <TrackedFormSection
                            sectionId="creditDetails"
                            icon={<Banknote />}
                            title={t(
                                'creditLines.creditDetails',
                                'Credit Line Details'
                            )}
                            subtitle={t(
                                'creditLines.creditDetailsDesc',
                                'Limit and validity information'
                            )}
                            theme="blue"
                            className="animate-fade-in animate-delay-1"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                <RHFDropdown
                                    name="currencycode"
                                    label={t(
                                        'creditLines.currency',
                                        'Currency'
                                    )}
                                    options={CURRENCY_OPTIONS}
                                />
                                <RHFTextInput
                                    name="sanctionedlimit"
                                    fieldType="number"
                                    label={t(
                                        'creditLines.sanctionedLimit',
                                        'Sanctioned Limit'
                                    )}
                                    required
                                    placeholder="0.00"
                                    startAdornment={
                                        <Banknote className="w-4 h-4" />
                                    }
                                    min={0}
                                    step={0.01}
                                    inputClassName="text-right font-mono"
                                />
                                <RHFDateInput
                                    name="effectivedate"
                                    label={t(
                                        'creditLines.effectiveDate',
                                        'Effective Date'
                                    )}
                                    required
                                    storeAsString
                                />
                                <RHFDateInput
                                    name="expirydate"
                                    label={t(
                                        'creditLines.expiryDate',
                                        'Expiry Date'
                                    )}
                                    required
                                    storeAsString
                                />
                                <RHFTextInput
                                    name="interestrate"
                                    fieldType="number"
                                    label={t(
                                        'creditLines.interestRate',
                                        'Interest Rate (%)'
                                    )}
                                    placeholder="e.g., 12.5"
                                    startAdornment={
                                        <Percent className="w-4 h-4" />
                                    }
                                    min={0}
                                    max={100}
                                    step={0.01}
                                />
                                <RHFTextInput
                                    name="paymentterms"
                                    label={t(
                                        'creditLines.paymentTerms',
                                        'Payment Terms'
                                    )}
                                    placeholder={t(
                                        'creditLines.enterPaymentTerms',
                                        'e.g., Net 30, Monthly'
                                    )}
                                    startAdornment={
                                        <Clock className="w-4 h-4" />
                                    }
                                />
                            </div>
                        </TrackedFormSection>

                        {/* Collateral Details */}
                        <TrackedFormSection
                            sectionId="collateralDetails"
                            icon={<Shield />}
                            title={t(
                                'creditLines.collateralDetails',
                                'Collateral Details'
                            )}
                            subtitle={t(
                                'creditLines.collateralDetailsDesc',
                                'Optional security or collateral information'
                            )}
                            theme="emerald"
                            className="animate-fade-in animate-delay-2"
                        >
                            <RHFTextarea
                                name="collateraldetails"
                                placeholder={t(
                                    'creditLines.enterCollateralDetails',
                                    'Enter details about collateral or security provided...'
                                )}
                                rows={3}
                            />
                        </TrackedFormSection>

                        {/* Remarks */}
                        <TrackedFormSection
                            sectionId="remarks"
                            icon={<FileText />}
                            title={t('creditLines.remarks', 'Remarks')}
                            subtitle={t(
                                'creditLines.remarksDesc',
                                'Additional notes or comments'
                            )}
                            theme="amber"
                            className="animate-fade-in animate-delay-3"
                        >
                            <RHFTextarea
                                name="remarks"
                                placeholder={t(
                                    'creditLines.enterRemarks',
                                    'Enter any additional remarks...'
                                )}
                                rows={4}
                            />
                        </TrackedFormSection>

                        {/* RM Details */}
                        <RMDetailsRepeater
                            rmdetails={rmFields}
                            onAdd={addRMEntry}
                            onRemove={removeRMEntry}
                            onUpdate={updateRMEntry}
                            className="animate-fade-in animate-delay-4"
                        />
                    </div>

                    {/* Summary Sidebar - Hidden in review mode */}
                    {!isReviewMode && (
                        <div className="xl:w-1/3">
                            <div className="sticky top-20 space-y-6">
                                <Card className="bg-linear-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700 overflow-hidden animate-fade-in">
                                    {/* Progress Header */}
                                    <div className="relative pb-4 mb-4 border-b border-slate-200 dark:border-slate-700">
                                        <div className="flex items-center justify-between mb-3">
                                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                                <CreditCard className="w-5 h-5 text-primary-500" />
                                                {t(
                                                    'creditLines.summary',
                                                    'Credit Line Summary'
                                                )}
                                            </h3>
                                            <div className="relative w-12 h-12">
                                                <svg
                                                    className="w-12 h-12 -rotate-90"
                                                    viewBox="0 0 36 36"
                                                >
                                                    <path
                                                        d="M18 2.0845
                          a 15.9155 15.9155 0 0 1 0 31.831
                          a 15.9155 15.9155 0 0 1 0 -31.831"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        className="text-slate-200 dark:text-slate-700"
                                                        strokeWidth="3"
                                                    />
                                                    <path
                                                        d="M18 2.0845
                          a 15.9155 15.9155 0 0 1 0 31.831
                          a 15.9155 15.9155 0 0 1 0 -31.831"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        className={
                                                            progress.percentage ===
                                                            100
                                                                ? 'text-emerald-500'
                                                                : 'text-primary-500'
                                                        }
                                                        strokeWidth="3"
                                                        strokeDasharray={`${progress.percentage}, 100`}
                                                        strokeLinecap="round"
                                                    />
                                                </svg>
                                                <span
                                                    className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${progress.percentage === 100 ? 'text-emerald-600 dark:text-emerald-400' : 'text-primary-600 dark:text-primary-400'}`}
                                                >
                                                    {progress.percentage}%
                                                </span>
                                            </div>
                                        </div>
                                        <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-500 ease-out ${progress.percentage === 100 ? 'bg-emerald-500' : 'bg-linear-to-r from-primary-500 to-primary-400'}`}
                                                style={{
                                                    width: `${progress.percentage}%`,
                                                }}
                                            />
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                                            {progress.completed} of{' '}
                                            {progress.total}{' '}
                                            {t(
                                                'common.stepsComplete',
                                                'steps complete'
                                            )}
                                        </p>
                                    </div>

                                    <div className="space-y-4">
                                        {/* Party Type */}
                                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'creditLines.type',
                                                    'Party Type'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {getPartyTypeLabel(
                                                    watchPartyType as Parameters<
                                                        typeof getPartyTypeLabel
                                                    >[0]
                                                )}
                                            </span>
                                        </div>

                                        {/* Party Name */}
                                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'creditLines.party',
                                                    'Party'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200 text-right max-w-[150px] truncate">
                                                {watchPartyName || '-'}
                                            </span>
                                        </div>

                                        {/* Effective Date */}
                                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'creditLines.effectiveDate',
                                                    'Effective Date'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {watchEffectiveDate
                                                    ? new Date(
                                                          watchEffectiveDate
                                                      ).toLocaleDateString(
                                                          'en-IN',
                                                          {
                                                              day: '2-digit',
                                                              month: 'short',
                                                              year: 'numeric',
                                                          }
                                                      )
                                                    : '-'}
                                            </span>
                                        </div>

                                        {/* Expiry Date */}
                                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'creditLines.expiryDate',
                                                    'Expiry Date'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {watchExpiryDate
                                                    ? new Date(
                                                          watchExpiryDate
                                                      ).toLocaleDateString(
                                                          'en-IN',
                                                          {
                                                              day: '2-digit',
                                                              month: 'short',
                                                              year: 'numeric',
                                                          }
                                                      )
                                                    : '-'}
                                            </span>
                                        </div>

                                        {/* Interest Rate */}
                                        {watchInterestRate && (
                                            <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'creditLines.interestRate',
                                                        'Interest Rate'
                                                    )}
                                                </span>
                                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                    {watchInterestRate}%
                                                </span>
                                            </div>
                                        )}

                                        {/* Sanctioned Limit */}
                                        <div className="pt-4 mt-4 border-t-2 border-slate-300 dark:border-slate-600">
                                            <div className="flex justify-between items-center">
                                                <span className="text-base font-medium text-slate-700 dark:text-slate-300">
                                                    {t(
                                                        'creditLines.sanctionedLimit',
                                                        'Sanctioned Limit'
                                                    )}
                                                </span>
                                                <span className="text-xl font-bold text-primary-600 dark:text-primary-400 tabular-nums">
                                                    {formatCurrency(
                                                        parsedLimit
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </Card>

                                {/* Action Buttons */}
                                <div className="flex flex-col gap-3">
                                    <button
                                        onClick={handleSubmit}
                                        disabled={isSubmitting}
                                        className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl bg-primary-600 hover:bg-primary-700 text-white shadow-lg shadow-primary-500-25 hover:shadow-primary-500-40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                {t(
                                                    'common.saving',
                                                    'Saving...'
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <Save className="w-4 h-4" />
                                                {t(
                                                    'creditLines.saveCreditLine',
                                                    'Create Credit Line'
                                                )}
                                            </>
                                        )}
                                    </button>

                                    <button
                                        onClick={goBack}
                                        disabled={isSubmitting}
                                        className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                                    >
                                        {t('common.cancel', 'Cancel')}
                                    </button>
                                </div>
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
export const SaveCreditLine: React.FC<
    SaveCreditLineContentProps & Partial<IReviewModeProps>
> = (props) => (
    <FormProgressProvider>
        <SaveCreditLineContent {...props} />
    </FormProgressProvider>
)

export default SaveCreditLine
