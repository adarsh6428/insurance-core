/**
 * SaveBankGuarantee - Create new bank guarantee account
 * Professional fintech design with bank details management
 * Uses FormProgressContext for dynamic progress tracking
 * Uses React Hook Form + Zod for form state management
 */
import React, { useEffect } from 'react'
import { FormProvider, useController } from 'react-hook-form'
import {
    Shield,
    User,
    Building2,
    Banknote,
    ArrowLeft,
    Save,
    Phone,
    Mail,
    Hash,
    Loader2,
    CreditCard,
    CheckCircle2,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { TrackedFormSection } from '@/components/ui'
import {
    RHFTextInput,
    RHFDropdown,
    RHFDateInput,
} from '@/components/ui/form-inputs/rhf'
import { formatCurrency, CURRENCY_OPTIONS } from '@/constants/currency'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useSaveBankGuaranteeForm } from './useSaveBankGuaranteeForm'
import { RMDetailsRepeater } from '@/modules/banking/components'
import {
    FormProgressProvider,
    useFormProgress,
} from '@/context/FormProgressContext'
import { useGoBack } from '@/hooks'
import type { CustomerType } from '@/types/financialInstruments.types'
import type { IReviewModeProps } from '@/pages/Operations/ServiceRequests/types'

/**
 * Inner component that uses FormProgressContext
 */
interface SaveBankGuaranteeContentProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    onCancel?: () => void
    isSaving?: boolean
    readOnly?: boolean
}

const SaveBankGuaranteeContent: React.FC<SaveBankGuaranteeContentProps> = ({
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
        t,
        // RM repeater
        rmFields,
        addRMEntry,
        removeRMEntry,
        updateRMEntry,
    } = useSaveBankGuaranteeForm({
        mode,
        reviewData,
        onSave,
        isSaving: isSavingReview,
    })

    const isSubmitting = form.formState.isSubmitting

    // CustomerType button selector via useController
    const { field: customerTypeField } = useController({
        name: 'customertype',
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

    // Targeted watch for sidebar summary (only re-renders when these fields change)
    const [
        watchBgNo,
        watchCustomerType,
        ,
        watchBankName,
        watchStartDate,
        watchEndDate,
    ] = form.watch([
        'bankguaranteeno',
        'customertype',
        'limitamount',
        'bankname',
        'startdate',
        'enddate',
    ])

    // Fetch master keywords
    const { data: keywordsData } = useMasterKeywordOptions(['CUSTOMERTYPE'])
    const customerTypes = (keywordsData?.CUSTOMERTYPE || []).map((ct) => ({
        value: ct.value,
        label: ct.label,
    }))

    // Context-aware back navigation
    const goBack = useGoBack('/banking/bank-guarantees', {
        detailsPathPattern: '/banking/bank-guarantees/:id',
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
                                    <Shield className="w-7 h-7 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white font-display">
                                        {t(
                                            'bankGuarantees.createNew',
                                            'Create Bank Guarantee'
                                        )}
                                    </h1>
                                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                                        {t(
                                            'bankGuarantees.createDesc',
                                            'Register a new bank guarantee from an issuing bank'
                                        )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Form */}
                <div
                    className={`flex flex-col ${isReviewMode ? '' : 'xl:flex-row'} gap-6`}
                >
                    {/* Main Form */}
                    <div
                        className={`flex-1 ${isReviewMode ? '' : 'xl:w-2/3'} space-y-6`}
                    >
                        {/* Guarantee Details */}
                        <TrackedFormSection
                            sectionId="guaranteeDetails"
                            icon={<Shield />}
                            title={t(
                                'bankGuarantees.guaranteeDetails',
                                'Bank Guarantee Details'
                            )}
                            subtitle={t(
                                'bankGuarantees.guaranteeDetailsDesc',
                                'Enter the bank guarantee information'
                            )}
                            theme="primary"
                            className="animate-fade-in"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                <RHFTextInput
                                    name="bankguaranteeno"
                                    label={t(
                                        'bankGuarantees.guaranteeNumber',
                                        'Bank Guarantee Number'
                                    )}
                                    required
                                    placeholder={t(
                                        'bankGuarantees.enterGuaranteeNumber',
                                        'e.g., HDFC-BG-2025-001'
                                    )}
                                    startAdornment={
                                        <Hash className="w-4 h-4" />
                                    }
                                />
                                <RHFDropdown
                                    name="currencycode"
                                    label={t('common.currency', 'Currency')}
                                    options={CURRENCY_OPTIONS}
                                />
                                <RHFTextInput
                                    name="limitamount"
                                    fieldType="number"
                                    label={t(
                                        'bankGuarantees.limitAmount',
                                        'Bank Guarantee Amount'
                                    )}
                                    required
                                    placeholder={t(
                                        'bankGuarantees.enterAmount',
                                        'Enter guarantee amount'
                                    )}
                                    startAdornment={
                                        <Banknote className="w-4 h-4" />
                                    }
                                    min={0}
                                    step={0.01}
                                />
                                <RHFDateInput
                                    name="startdate"
                                    label={t(
                                        'bankGuarantees.startDate',
                                        'Start Date'
                                    )}
                                    required
                                    storeAsString
                                />
                                <RHFDateInput
                                    name="enddate"
                                    label={t(
                                        'bankGuarantees.endDate',
                                        'End/Expiry Date'
                                    )}
                                    required
                                    storeAsString
                                />
                                <RHFDateInput
                                    name="paymentduedate"
                                    label={t(
                                        'bankGuarantees.paymentDueDate',
                                        'Payment Due Date'
                                    )}
                                    required
                                    storeAsString
                                />
                            </div>
                        </TrackedFormSection>

                        {/* Customer Details */}
                        <TrackedFormSection
                            sectionId="customerDetails"
                            icon={<User />}
                            title={t(
                                'bankGuarantees.customerDetails',
                                'Customer Details'
                            )}
                            subtitle={t(
                                'bankGuarantees.customerDetailsDesc',
                                'Enter the customer who holds this guarantee'
                            )}
                            theme="blue"
                            className="animate-fade-in animate-delay-1"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {/* CustomerType — custom button grid via useController */}
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                        {t(
                                            'bankGuarantees.customerType',
                                            'Customer Type'
                                        )}
                                        <span className="text-rose-500 ml-1">
                                            *
                                        </span>
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {customerTypes.map((ct) => (
                                            <button
                                                key={ct.value}
                                                type="button"
                                                onClick={() =>
                                                    customerTypeField.onChange(
                                                        customerTypeField.value ===
                                                            ct.value
                                                            ? ''
                                                            : (ct.value as CustomerType)
                                                    )
                                                }
                                                className={`relative flex items-center justify-center gap-2 p-2.5 rounded-lg border transition-all duration-200 ${
                                                    customerTypeField.value ===
                                                    ct.value
                                                        ? 'border-primary-400 dark:border-primary-500 bg-primary-50/50 dark:bg-primary-900/20'
                                                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                                }`}
                                            >
                                                {customerTypeField.value ===
                                                    ct.value && (
                                                    <CheckCircle2 className="absolute top-1 right-1 w-3.5 h-3.5 text-primary-500" />
                                                )}
                                                <span
                                                    className={`text-sm font-medium ${customerTypeField.value === ct.value ? 'text-primary-700 dark:text-primary-300' : 'text-slate-700 dark:text-slate-300'}`}
                                                >
                                                    {ct.label}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <RHFTextInput
                                    name="customerid"
                                    label={t(
                                        'bankGuarantees.customerId',
                                        'Customer ID'
                                    )}
                                    required
                                    placeholder={t(
                                        'bankGuarantees.enterCustomerId',
                                        'Enter customer ID'
                                    )}
                                    startAdornment={
                                        <Hash className="w-4 h-4" />
                                    }
                                />
                                <RHFTextInput
                                    name="customername"
                                    label={t(
                                        'bankGuarantees.customerName',
                                        'Customer Name'
                                    )}
                                    placeholder={t(
                                        'bankGuarantees.enterCustomerName',
                                        'Enter customer name'
                                    )}
                                    startAdornment={
                                        <User className="w-4 h-4" />
                                    }
                                />
                                <RHFTextInput
                                    name="email"
                                    fieldType="email"
                                    label={t('common.email', 'Email')}
                                    placeholder={t(
                                        'common.enterEmail',
                                        'Enter email address'
                                    )}
                                    startAdornment={
                                        <Mail className="w-4 h-4" />
                                    }
                                />
                                <RHFTextInput
                                    name="mobile"
                                    label={t('common.mobile', 'Mobile Number')}
                                    placeholder={t(
                                        'common.enterMobile',
                                        'Enter mobile number'
                                    )}
                                    startAdornment={
                                        <Phone className="w-4 h-4" />
                                    }
                                />
                            </div>
                        </TrackedFormSection>

                        {/* Bank Details */}
                        <TrackedFormSection
                            sectionId="bankDetails"
                            icon={<Building2 />}
                            title={t(
                                'bankGuarantees.bankDetails',
                                'Bank Details'
                            )}
                            subtitle={t(
                                'bankGuarantees.bankDetailsDesc',
                                'Enter the issuing bank information'
                            )}
                            theme="emerald"
                            className="animate-fade-in animate-delay-2"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                <RHFTextInput
                                    name="bankname"
                                    label={t(
                                        'bankGuarantees.bankName',
                                        'Bank Name'
                                    )}
                                    required
                                    placeholder={t(
                                        'bankGuarantees.enterBankName',
                                        'Enter bank name'
                                    )}
                                    startAdornment={
                                        <Building2 className="w-4 h-4" />
                                    }
                                />
                                <RHFTextInput
                                    name="bankcode"
                                    label={t(
                                        'bankGuarantees.bankCode',
                                        'Bank Code'
                                    )}
                                    placeholder={t(
                                        'bankGuarantees.enterBankCode',
                                        'Enter bank code'
                                    )}
                                    startAdornment={
                                        <Hash className="w-4 h-4" />
                                    }
                                />
                                <RHFTextInput
                                    name="branchname"
                                    label={t(
                                        'bankGuarantees.branchName',
                                        'Branch Name'
                                    )}
                                    placeholder={t(
                                        'bankGuarantees.enterBranchName',
                                        'Enter branch name'
                                    )}
                                    startAdornment={
                                        <Building2 className="w-4 h-4" />
                                    }
                                />
                                <RHFTextInput
                                    name="ifsccode"
                                    label={t(
                                        'bankGuarantees.ifscCode',
                                        'IFSC Code'
                                    )}
                                    placeholder={t(
                                        'bankGuarantees.enterIfscCode',
                                        'Enter IFSC code'
                                    )}
                                    startAdornment={
                                        <CreditCard className="w-4 h-4" />
                                    }
                                    transform={(v) => v.toUpperCase()}
                                />
                            </div>
                        </TrackedFormSection>

                        {/* RM Details */}
                        <RMDetailsRepeater
                            rmdetails={rmFields}
                            onAdd={addRMEntry}
                            onRemove={removeRMEntry}
                            onUpdate={updateRMEntry}
                            className="animate-fade-in animate-delay-3"
                        />
                    </div>

                    {/* Summary Sidebar */}
                    {!isReviewMode && (
                        <div className="xl:w-1/3">
                            <div className="sticky top-20 space-y-6">
                                <Card className="bg-linear-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border-slate-200 dark:border-slate-700 overflow-hidden animate-fade-in">
                                    {/* Progress Header */}
                                    <div className="relative pb-4 mb-4 border-b border-slate-200 dark:border-slate-700">
                                        <div className="flex items-center justify-between mb-3">
                                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                                <Shield className="w-5 h-5 text-primary-500" />
                                                {t(
                                                    'bankGuarantees.summary',
                                                    'Bank Guarantee Summary'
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
                                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'bankGuarantees.number',
                                                    'BG Number'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate max-w-[150px]">
                                                {watchBgNo || '-'}
                                            </span>
                                        </div>

                                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'bankGuarantees.type',
                                                    'Customer Type'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {watchCustomerType === 'INDI'
                                                    ? 'Individual'
                                                    : watchCustomerType ===
                                                        'CORP'
                                                      ? 'Corporate'
                                                      : '-'}
                                            </span>
                                        </div>

                                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'bankGuarantees.amount',
                                                    'Amount'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {parsedLimit > 0
                                                    ? formatCurrency(
                                                          parsedLimit
                                                      )
                                                    : '-'}
                                            </span>
                                        </div>

                                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'bankGuarantees.bank',
                                                    'Bank'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate max-w-[150px]">
                                                {watchBankName || '-'}
                                            </span>
                                        </div>

                                        <div className="flex justify-between items-center py-2">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'bankGuarantees.validity',
                                                    'Validity'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {watchStartDate && watchEndDate
                                                    ? `${watchStartDate} to ${watchEndDate}`
                                                    : '-'}
                                            </span>
                                        </div>
                                    </div>
                                </Card>

                                {/* Action Buttons */}
                                <div className="space-y-3">
                                    <button
                                        onClick={handleSubmit}
                                        disabled={isSubmitting}
                                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-all shadow-lg shadow-primary-500-20 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isSubmitting ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Save className="w-4 h-4" />
                                        )}
                                        {t(
                                            'common.createGuarantee',
                                            'Create Guarantee'
                                        )}
                                    </button>

                                    <button
                                        onClick={goBack}
                                        disabled={isSubmitting}
                                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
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
export const SaveBankGuarantee: React.FC<
    SaveBankGuaranteeContentProps & Partial<IReviewModeProps>
> = (props) => (
    <FormProgressProvider>
        <SaveBankGuaranteeContent {...props} />
    </FormProgressProvider>
)

export default SaveBankGuarantee
