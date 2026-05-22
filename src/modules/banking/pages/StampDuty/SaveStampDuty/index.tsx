/**
 * SaveStampDuty - Create/Update Stamp Duty Record
 * Professional fintech design with validity tracking and certificate management
 * Uses FormProgressContext for dynamic progress tracking
 */
import React, { useEffect, useMemo } from 'react'
import { FormProvider, useWatch } from 'react-hook-form'
import {
    ArrowLeft,
    Stamp,
    Hash,
    CheckCircle2,
    Loader2,
    Save,
    ChevronDown,
    ChevronUp,
    IndianRupee,
    Clock,
    FileCheck,
    BadgeCheck,
    Sparkles,
    AlertCircle,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { TrackedFormSection } from '@/components/ui'
import {
    RHFTextInput,
    RHFDropdown,
    RHFDateInput,
} from '@/components/ui/form-inputs/rhf'
import {
    formatCurrency,
    convertNumberToWords,
    CURRENCY_OPTIONS,
} from '@/constants/currency'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useSaveStampDutyForm } from './useSaveStampDutyForm'
import type { ValidityStatus } from './types'
import {
    FormProgressProvider,
    useFormProgress,
} from '@/context/FormProgressContext'
import type { IReviewModeProps } from '@/pages/Operations/ServiceRequests/types'
import { overridable } from '@/lib/overridable'

/**
 * Inner component that uses FormProgressContext
 */
interface SaveStampDutyContentProps {
    mode?: 'page' | 'review'
    reviewData?: Record<string, unknown>
    onSave?: (updatedData: Record<string, unknown>) => Promise<void>
    onCancel?: () => void
    isSaving?: boolean
    readOnly?: boolean
    transactionTypeFilter?: string[]
}

const SaveStampDutyContent: React.FC<SaveStampDutyContentProps> = ({
    mode = 'page',
    reviewData,
    onSave,
    onCancel: reviewOnCancel,
    isSaving: isSavingReview,
    readOnly,
    transactionTypeFilter,
}) => {
    const isReviewMode = mode === 'review'
    const {
        form,
        isSubmitting,
        showCertificateDetails,
        setShowCertificateDetails,
        isEditMode,
        handleSubmit,
        goBack,
        t,
    } = useSaveStampDutyForm({
        mode,
        reviewData,
        onSave,
        isSaving: isSavingReview,
    })

    // useWatch: subscribe only to the 7 sidebar fields (not all 14)
    const [
        stampdutydate,
        currencycode,
        validfrom,
        validtill,
        certificatenumber,
        stampamount,
        thresholdamount,
    ] = useWatch({
        control: form.control,
        name: [
            'stampdutydate',
            'currencycode',
            'validfrom',
            'validtill',
            'certificatenumber',
            'stampamount',
            'thresholdamount',
        ],
    })

    // Validity status (computed from watched date fields)
    const validityStatus = useMemo<ValidityStatus>(() => {
        if (!validfrom || !validtill) return null
        const today = new Date()
        const from = new Date(validfrom)
        const till = new Date(validtill)
        if (today < from)
            return {
                status: 'pending',
                label: 'Not Yet Active',
                color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20',
            }
        if (today > till)
            return {
                status: 'expired',
                label: 'Expired',
                color: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20',
            }
        return {
            status: 'active',
            label: 'Active',
            color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20',
        }
    }, [validfrom, validtill])

    // Auto-clear validtill when validfrom moves past it
    useEffect(() => {
        if (
            validfrom &&
            validtill &&
            new Date(validfrom) > new Date(validtill)
        ) {
            form.setValue('validtill', '', { shouldValidate: false })
        }
    }, [validfrom, validtill, form])

    // Sync form data with progress context (subscription — no re-render)
    const { progress, setFormData } = useFormProgress()
    useEffect(() => {
        setFormData(form.getValues() as unknown as Record<string, unknown>)
        const subscription = form.watch((values) => {
            setFormData(values as unknown as Record<string, unknown>)
        })
        return () => subscription.unsubscribe()
    }, [form, setFormData])

    // Load master keywords with fallback
    const { getOptions } = useMasterKeywordOptions([
        'CURRENCY',
        'TRANSACTIONTYPE',
    ])
    const currencyOptions =
        getOptions('CURRENCY').length > 0
            ? getOptions('CURRENCY')
            : CURRENCY_OPTIONS
    const allTransactionTypeOptions = getOptions('TRANSACTIONTYPE')
    const transactionTypeOptions = transactionTypeFilter
        ? allTransactionTypeOptions.filter((opt) =>
              transactionTypeFilter.includes(opt.value)
          )
        : allTransactionTypeOptions

    return (
        <FormProvider {...form}>
            <div
                className={`${isReviewMode ? '' : 'max-w-7xl mx-auto'} space-y-6 animate-fade-in-stable`}
            >
                {/* Premium Header Card - Hidden in review mode */}
                {!isReviewMode && (
                    <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                        {/* Top gradient line */}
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
                                    <Stamp className="w-7 h-7 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight font-display">
                                        {isEditMode
                                            ? t(
                                                  'stampDuty.editStampDuty',
                                                  'Edit Stamp Duty'
                                              )
                                            : t(
                                                  'stampDuty.createStampDuty',
                                                  'Create Stamp Duty'
                                              )}
                                    </h1>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t(
                                            'stampDuty.createStampDutyDesc',
                                            'Record stamp duty payments and certificates'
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
                    {/* Left Column - Main Form */}
                    <div
                        className={`flex-1 ${isReviewMode ? '' : 'xl:w-2/3'} space-y-6`}
                    >
                        {/* Stamp Details */}
                        <TrackedFormSection
                            sectionId="stampDetails"
                            icon={<Stamp />}
                            title={t('stampDuty.stampDetails', 'Stamp Details')}
                            subtitle={t(
                                'stampDuty.stampDetailsDesc',
                                'Basic stamp duty information'
                            )}
                            theme="primary"
                            className="animate-fade-in"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div
                                    data-field-name="stampid"
                                    data-required={!isEditMode}
                                >
                                    <RHFTextInput
                                        name="stampid"
                                        label={t(
                                            'stampDuty.stampId',
                                            'Stamp ID'
                                        )}
                                        readOnly={isEditMode}
                                        required={!isEditMode}
                                        startAdornment={<Hash />}
                                        inputClassName="font-mono"
                                        placeholder={
                                            isEditMode
                                                ? ''
                                                : t(
                                                      'stampDuty.enterStampId',
                                                      'Enter stamp ID'
                                                  )
                                        }
                                    />
                                </div>

                                <div
                                    data-field-name="stampdutydate"
                                    data-required="true"
                                >
                                    <RHFDateInput
                                        name="stampdutydate"
                                        label={t(
                                            'stampDuty.stampDutyDate',
                                            'Stamp Duty Date'
                                        )}
                                        required
                                        storeAsString
                                    />
                                </div>

                                <RHFDropdown
                                    name="currencycode"
                                    label={t('stampDuty.currency', 'Currency')}
                                    options={currencyOptions}
                                    size="md"
                                />

                                <div
                                    data-field-name="stampamount"
                                    data-required="true"
                                >
                                    <RHFTextInput
                                        name="stampamount"
                                        fieldType="amount"
                                        label={t(
                                            'stampDuty.stampAmount',
                                            'Stamp Duty Amount'
                                        )}
                                        required
                                        placeholder="0.00"
                                        startAdornment={<IndianRupee />}
                                        step={0.01}
                                        min={0}
                                        inputClassName="text-right font-mono"
                                    />
                                </div>

                                <div
                                    data-field-name="transactiontypecode"
                                    data-required="true"
                                >
                                    <RHFDropdown
                                        name="transactiontypecode"
                                        label={t(
                                            'stampDuty.transactionType',
                                            'Transaction Type'
                                        )}
                                        options={transactionTypeOptions}
                                        placeholder={t(
                                            'stampDuty.selectTransactionType',
                                            'Select transaction type'
                                        )}
                                        required
                                        size="md"
                                    />
                                </div>
                            </div>
                        </TrackedFormSection>

                        {/* Validity Period */}
                        <TrackedFormSection
                            sectionId="validityPeriod"
                            icon={<Clock />}
                            title={t(
                                'stampDuty.validityPeriod',
                                'Validity Period'
                            )}
                            subtitle={t(
                                'stampDuty.validityPeriodDesc',
                                'When the stamp duty is valid'
                            )}
                            theme="blue"
                            className="animate-fade-in animate-delay-1"
                            action={
                                validityStatus?.label ? (
                                    <span
                                        className={`px-2.5 py-1 text-xs font-medium rounded-full ${validityStatus.color}`}
                                    >
                                        {validityStatus.label}
                                    </span>
                                ) : undefined
                            }
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                <div
                                    data-field-name="validfrom"
                                    data-required="true"
                                >
                                    <RHFDateInput
                                        name="validfrom"
                                        label={t(
                                            'stampDuty.validFrom',
                                            'Valid From'
                                        )}
                                        required
                                        storeAsString
                                    />
                                </div>

                                <div
                                    data-field-name="validtill"
                                    data-required="true"
                                >
                                    <RHFDateInput
                                        name="validtill"
                                        label={t(
                                            'stampDuty.validTill',
                                            'Valid Till'
                                        )}
                                        required
                                        storeAsString
                                        minDate={
                                            validfrom
                                                ? new Date(validfrom)
                                                : undefined
                                        }
                                    />
                                </div>
                            </div>

                            {validityStatus && (
                                <div
                                    className={`mt-4 p-3 rounded-lg flex items-center gap-2 ${validityStatus.color}`}
                                >
                                    {validityStatus.status === 'active' ? (
                                        <CheckCircle2 className="w-4 h-4" />
                                    ) : validityStatus.status === 'expired' ? (
                                        <AlertCircle className="w-4 h-4" />
                                    ) : (
                                        <Clock className="w-4 h-4" />
                                    )}
                                    <span className="text-sm font-medium">
                                        {validityStatus.status === 'active'
                                            ? t(
                                                  'stampDuty.validityActive',
                                                  'This stamp duty is currently active'
                                              )
                                            : validityStatus.status ===
                                                'expired'
                                              ? t(
                                                    'stampDuty.validityExpired',
                                                    'This stamp duty has expired'
                                                )
                                              : t(
                                                    'stampDuty.validityPending',
                                                    'This stamp duty is not yet active'
                                                )}
                                    </span>
                                </div>
                            )}
                        </TrackedFormSection>

                        {/* Threshold Amount */}
                        <TrackedFormSection
                            sectionId="thresholdSettings"
                            icon={<Sparkles />}
                            title={t(
                                'stampDuty.thresholdSettings',
                                'Threshold Settings'
                            )}
                            subtitle={t(
                                'stampDuty.thresholdSettingsDesc',
                                'Amount threshold for stamp duty calculation'
                            )}
                            theme="amber"
                            className="animate-fade-in animate-delay-2"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                <RHFTextInput
                                    name="thresholdamount"
                                    fieldType="amount"
                                    label={t(
                                        'stampDuty.thresholdAmount',
                                        'Threshold Amount'
                                    )}
                                    placeholder="0.00"
                                    startAdornment={<IndianRupee />}
                                    helperText={t(
                                        'stampDuty.thresholdHint',
                                        'Minimum transaction amount for stamp duty'
                                    )}
                                    step={0.01}
                                    min={0}
                                    inputClassName="text-right font-mono"
                                />
                            </div>
                        </TrackedFormSection>

                        {/* Certificate Details */}
                        <TrackedFormSection
                            sectionId="certificateDetails"
                            icon={<FileCheck />}
                            title={t(
                                'stampDuty.certificateDetails',
                                'Certificate Details'
                            )}
                            subtitle={t(
                                'stampDuty.certificateDetailsDesc',
                                'Certificate and deface numbers'
                            )}
                            theme="emerald"
                            className="animate-fade-in animate-delay-3"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                <div
                                    data-field-name="certificatenumber"
                                    data-required="true"
                                >
                                    <RHFTextInput
                                        name="certificatenumber"
                                        label={t(
                                            'stampDuty.certificateNumber',
                                            'Certificate Number'
                                        )}
                                        required
                                        placeholder={t(
                                            'stampDuty.certificateNumberPlaceholder',
                                            'e.g., CERT-2024-001'
                                        )}
                                        startAdornment={<BadgeCheck />}
                                        inputClassName="font-mono"
                                    />
                                </div>

                                <div
                                    data-field-name="defacenumber"
                                    data-required="true"
                                >
                                    <RHFTextInput
                                        name="defacenumber"
                                        label={t(
                                            'stampDuty.defaceNumber',
                                            'Deface Number'
                                        )}
                                        required
                                        placeholder={t(
                                            'stampDuty.defaceNumberPlaceholder',
                                            'e.g., DEF-2024-001'
                                        )}
                                        startAdornment={<Hash />}
                                        inputClassName="font-mono"
                                    />
                                </div>
                            </div>
                        </TrackedFormSection>
                    </div>

                    {/* Right Column - Summary Sidebar */}
                    {!isReviewMode && (
                        <div className="xl:w-1/3">
                            <div className="sticky top-20 space-y-4">
                                {/* Summary Card */}
                                <Card className="animate-fade-in overflow-hidden">
                                    {/* Progress Header */}
                                    <div className="relative pb-4 mb-4 border-b border-slate-100 dark:border-slate-700">
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white shadow-lg shadow-primary-500-30">
                                                    <Stamp className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                        {t(
                                                            'stampDuty.summary',
                                                            'Stamp Duty Summary'
                                                        )}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'stampDuty.summaryDesc',
                                                            'Review before saving'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            {/* Circular Progress */}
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
                                        {/* Progress Bar */}
                                        <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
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

                                    <div className="space-y-3">
                                        {/* Date */}
                                        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t('stampDuty.date', 'Date')}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {stampdutydate
                                                    ? new Date(
                                                          stampdutydate
                                                      ).toLocaleDateString()
                                                    : '—'}
                                            </span>
                                        </div>

                                        {/* Currency */}
                                        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'stampDuty.currency',
                                                    'Currency'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {currencycode}
                                            </span>
                                        </div>

                                        {/* Validity */}
                                        {(validfrom || validtill) && (
                                            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'stampDuty.validity',
                                                        'Validity'
                                                    )}
                                                </span>
                                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                    {validfrom && validtill
                                                        ? `${new Date(validfrom).toLocaleDateString()} - ${new Date(validtill).toLocaleDateString()}`
                                                        : validfrom
                                                          ? `From ${new Date(validfrom).toLocaleDateString()}`
                                                          : `Till ${new Date(validtill).toLocaleDateString()}`}
                                                </span>
                                            </div>
                                        )}

                                        {/* Certificate */}
                                        {certificatenumber && (
                                            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'stampDuty.certificate',
                                                        'Certificate'
                                                    )}
                                                </span>
                                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200 font-mono">
                                                    {certificatenumber}
                                                </span>
                                            </div>
                                        )}

                                        {/* Amount */}
                                        <div className="pt-3">
                                            <div className="flex flex-col items-end">
                                                <div className="flex items-center justify-between w-full">
                                                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                                        {t(
                                                            'stampDuty.stampAmount',
                                                            'Stamp Amount'
                                                        )}
                                                    </span>
                                                    <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                                                        {stampamount
                                                            ? formatCurrency(
                                                                  parseFloat(
                                                                      stampamount
                                                                  )
                                                              )
                                                            : '₹0.00'}
                                                    </span>
                                                </div>
                                                {parseFloat(stampamount) >
                                                    0 && (
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 italic mt-1">
                                                        {convertNumberToWords(
                                                            parseFloat(
                                                                stampamount
                                                            ),
                                                            currencycode
                                                        )}
                                                    </p>
                                                )}
                                            </div>
                                            {thresholdamount && (
                                                <div className="flex items-center justify-between mt-1">
                                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'stampDuty.threshold',
                                                            'Threshold'
                                                        )}
                                                    </span>
                                                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                                        {formatCurrency(
                                                            parseFloat(
                                                                thresholdamount
                                                            )
                                                        )}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </Card>

                                {/* Action Buttons */}
                                <div className="space-y-3">
                                    <button
                                        onClick={handleSubmit}
                                        disabled={isSubmitting}
                                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl bg-linear-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white transition-all shadow-lg shadow-primary-500-20 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isSubmitting ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Save className="w-4 h-4" />
                                        )}
                                        {isEditMode
                                            ? t(
                                                  'stampDuty.updateStampDuty',
                                                  'Update Stamp Duty'
                                              )
                                            : t(
                                                  'stampDuty.createStampDuty',
                                                  'Create Stamp Duty'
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

                                {/* Help Text */}
                                <div className="p-4 rounded-xl bg-linear-to-br from-slate-50 to-slate-100 dark:from-slate-800/50 dark:to-slate-800 border border-slate-200 dark:border-slate-700">
                                    <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                                        <Stamp className="w-4 h-4 text-primary-500" />
                                        {t(
                                            'stampDuty.aboutStampDuty',
                                            'About Stamp Duty'
                                        )}
                                    </h4>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                        {t(
                                            'stampDuty.helpText',
                                            'Stamp duty is a government tax on legal documents. Record the certificate and deface numbers for official tracking.'
                                        )}
                                    </p>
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
 * Base component wrapped with FormProgressProvider (non-overridable).
 * Used by client overrides to avoid circular rendering.
 */
export const SaveStampDutyBase: React.FC<
    SaveStampDutyContentProps & Partial<IReviewModeProps>
> = (props) => (
    <FormProgressProvider>
        <SaveStampDutyContent {...props} />
    </FormProgressProvider>
)

/**
 * Main component - overridable by clients
 */
export const SaveStampDuty = overridable('SaveStampDuty', SaveStampDutyBase)

export default SaveStampDuty
