/**
 * ClaimFilePage
 *
 * Multi-step claim filing wizard: select type, fill details,
 * upload documents, review and submit.
 */
import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
    ArrowLeft,
    ArrowRight,
    Check,
    FileText,
    Building2,
    Calendar,
    Stethoscope,
    IndianRupee,
    MessageSquare,
    Loader2,
    CheckCircle2,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'
import { CLAIM_DOCUMENT_TYPE_LABELS } from '../types/ghiEmployeePortal.types'

import { useClaimFiling, type ClaimFilingStep } from './hooks/useClaimFiling'
import { ClaimTypeSelector } from './components/ClaimTypeSelector'
import { ClaimDocumentUpload } from './components/ClaimDocumentUpload'

// ============================================================================
// Step Indicator
// ============================================================================

const STEP_KEYS: Array<{
    labelKey: string
    labelFallback: string
    key: ClaimFilingStep
}> = [
    { labelKey: 'ghi.employeePortal.stepType', labelFallback: 'Type', key: 1 },
    {
        labelKey: 'ghi.employeePortal.stepDetails',
        labelFallback: 'Details',
        key: 2,
    },
    {
        labelKey: 'ghi.employeePortal.stepDocuments',
        labelFallback: 'Documents',
        key: 3,
    },
    {
        labelKey: 'ghi.employeePortal.stepReview',
        labelFallback: 'Review',
        key: 4,
    },
]

const StepIndicator: React.FC<{
    current: ClaimFilingStep
    t: (key: string, fallback: string) => string
}> = ({ current, t }) => (
    <div className="mb-6 flex items-center justify-center gap-2">
        {STEP_KEYS.map((s, idx) => (
            <React.Fragment key={s.key}>
                <div className="flex items-center gap-1.5">
                    <div
                        className={
                            'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ' +
                            (s.key < current
                                ? 'bg-blue-500 text-white dark:bg-blue-400'
                                : s.key === current
                                  ? 'border-2 border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-blue-900/30 dark:text-blue-400'
                                  : 'border-2 border-slate-200 text-slate-400 dark:border-slate-600 dark:text-slate-500')
                        }
                    >
                        {s.key < current ? (
                            <Check className="h-3.5 w-3.5" />
                        ) : (
                            s.key
                        )}
                    </div>
                    <span
                        className={
                            'hidden text-xs font-medium sm:inline ' +
                            (s.key === current
                                ? 'text-slate-900 dark:text-slate-100'
                                : 'text-slate-400 dark:text-slate-500')
                        }
                    >
                        {t(s.labelKey, s.labelFallback)}
                    </span>
                </div>
                {idx < STEP_KEYS.length - 1 && (
                    <div
                        className={
                            'h-0.5 w-8 ' +
                            (s.key < current
                                ? 'bg-blue-500 dark:bg-blue-400'
                                : 'bg-slate-200 dark:bg-slate-600')
                        }
                    />
                )}
            </React.Fragment>
        ))}
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const ClaimFilePage: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()
    const navigate = useNavigate()

    const {
        step,
        formData,
        documents,
        errors,
        isSubmitting,
        submittedClaimId,
        handleNext,
        handleBack,
        updateField,
        addDocument,
        removeDocument,
        handleSubmit,
    } = useClaimFiling()

    // ---- Success state ----
    if (submittedClaimId) {
        return (
            <div className="flex flex-col items-center justify-center p-6 py-20">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                    <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                </div>
                <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">
                    {t('ghi.employeePortal.claimSubmitted', 'Claim Submitted!')}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {t('ghi.employeePortal.claimRef', 'Your claim reference')}:{' '}
                    <strong>{submittedClaimId}</strong>
                </p>
                <div className="mt-6 flex gap-3">
                    <button
                        type="button"
                        onClick={() => navigate('/product/ghi/employee/claims')}
                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                        {t('ghi.employeePortal.viewClaims', 'View Claims')}
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            navigate('/product/ghi/employee/dashboard')
                        }
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                    >
                        {t(
                            'ghi.employeePortal.backToDashboard',
                            'Back to Dashboard'
                        )}
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="p-6">
            {/* Header */}
            <div className="mb-5 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/30">
                    <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {t('ghi.employeePortal.fileClaim', 'File a Claim')}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.fileClaimDesc',
                            'Submit a new insurance claim'
                        )}
                    </p>
                </div>
            </div>

            <StepIndicator current={step} t={t} />

            {/* Step content */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                {/* Step 1: Claim Type */}
                {step === 1 && (
                    <div>
                        <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                            {t(
                                'ghi.employeePortal.selectClaimType',
                                'Select Claim Type'
                            )}
                        </h3>
                        <ClaimTypeSelector
                            value={formData.claimType}
                            onChange={(type) => updateField('claimType', type)}
                            error={errors.claimType}
                        />
                    </div>
                )}

                {/* Step 2: Claim Details */}
                {step === 2 && (
                    <div className="space-y-4">
                        <h3 className="mb-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                            {t(
                                'ghi.employeePortal.claimDetails',
                                'Claim Details'
                            )}
                        </h3>
                        <FieldInput
                            icon={<Building2 className="h-4 w-4" />}
                            label={t(
                                'ghi.claims.hospitalName',
                                'Hospital Name'
                            )}
                            value={formData.hospitalName}
                            onChange={(v) => updateField('hospitalName', v)}
                            error={errors.hospitalName}
                            placeholder={t(
                                'ghi.claims.enterHospitalName',
                                'Enter hospital name'
                            )}
                        />
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <FieldInput
                                icon={<Calendar className="h-4 w-4" />}
                                label={t(
                                    'ghi.claims.admissionDate',
                                    'Admission Date'
                                )}
                                type="date"
                                value={formData.admissionDate}
                                onChange={(v) =>
                                    updateField('admissionDate', v)
                                }
                                error={errors.admissionDate}
                            />
                            <FieldInput
                                icon={<Calendar className="h-4 w-4" />}
                                label={t(
                                    'ghi.claims.dischargeDate',
                                    'Discharge Date'
                                )}
                                type="date"
                                value={formData.dischargeDate}
                                onChange={(v) =>
                                    updateField('dischargeDate', v)
                                }
                            />
                        </div>
                        <FieldInput
                            icon={<Stethoscope className="h-4 w-4" />}
                            label={t('ghi.claims.diagnosis', 'Diagnosis')}
                            value={formData.diagnosis}
                            onChange={(v) => updateField('diagnosis', v)}
                            error={errors.diagnosis}
                            placeholder={t(
                                'ghi.claims.enterDiagnosis',
                                'Enter diagnosis details'
                            )}
                        />
                        <FieldInput
                            icon={<IndianRupee className="h-4 w-4" />}
                            label={t(
                                'ghi.claims.estimatedAmount',
                                'Estimated Amount'
                            )}
                            type="number"
                            value={formData.estimatedAmount}
                            onChange={(v) => updateField('estimatedAmount', v)}
                            error={errors.estimatedAmount}
                            placeholder="0"
                        />
                        <FieldInput
                            icon={<MessageSquare className="h-4 w-4" />}
                            label={t(
                                'ghi.claims.remarksOptional',
                                'Remarks (Optional)'
                            )}
                            value={formData.remarks}
                            onChange={(v) => updateField('remarks', v)}
                            placeholder={t(
                                'ghi.claims.additionalNotes',
                                'Any additional notes'
                            )}
                        />
                    </div>
                )}

                {/* Step 3: Documents */}
                {step === 3 && (
                    <div>
                        <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                            {t(
                                'ghi.employeePortal.uploadDocuments',
                                'Upload Documents'
                            )}
                        </h3>
                        <ClaimDocumentUpload
                            documents={documents}
                            onAdd={addDocument}
                            onRemove={removeDocument}
                        />
                    </div>
                )}

                {/* Step 4: Review */}
                {step === 4 && (
                    <div className="space-y-4">
                        <h3 className="mb-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                            {t(
                                'ghi.employeePortal.reviewClaim',
                                'Review Your Claim'
                            )}
                        </h3>
                        <ReviewRow
                            label={t('ghi.claims.claimType', 'Claim Type')}
                            value={
                                formData.claimType === 'CASHLESS'
                                    ? t('ghi.claims.type.cashless', 'Cashless')
                                    : t(
                                          'ghi.claims.type.reimbursement',
                                          'Reimbursement'
                                      )
                            }
                        />
                        <ReviewRow
                            label={t('ghi.claims.hospital', 'Hospital')}
                            value={formData.hospitalName}
                        />
                        <ReviewRow
                            label={t(
                                'ghi.claims.admissionDate',
                                'Admission Date'
                            )}
                            value={formData.admissionDate}
                        />
                        {formData.dischargeDate && (
                            <ReviewRow
                                label={t(
                                    'ghi.claims.dischargeDate',
                                    'Discharge Date'
                                )}
                                value={formData.dischargeDate}
                            />
                        )}
                        <ReviewRow
                            label={t('ghi.claims.diagnosis', 'Diagnosis')}
                            value={formData.diagnosis}
                        />
                        {formData.estimatedAmount && (
                            <ReviewRow
                                label={t(
                                    'ghi.claims.estimatedAmount',
                                    'Estimated Amount'
                                )}
                                value={formatAmount(
                                    Number(formData.estimatedAmount)
                                )}
                            />
                        )}
                        {formData.remarks && (
                            <ReviewRow
                                label={t('ghi.claims.remarks', 'Remarks')}
                                value={formData.remarks}
                            />
                        )}
                        <div className="border-t border-slate-100 pt-3 dark:border-slate-700">
                            <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                                {t('ghi.employeePortal.documents', 'Documents')}{' '}
                                ({documents.length})
                            </p>
                            {documents.length > 0 ? (
                                <ul className="space-y-1">
                                    {documents.map((doc) => (
                                        <li
                                            key={`${doc.documentType}-${doc.fileName}`}
                                            className="text-sm text-slate-600 dark:text-slate-400"
                                        >
                                            {
                                                CLAIM_DOCUMENT_TYPE_LABELS[
                                                    doc.documentType
                                                ]
                                            }
                                            : {doc.fileName}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-slate-400 dark:text-slate-500">
                                    {t(
                                        'ghi.employeePortal.noDocsUploaded',
                                        'No documents uploaded'
                                    )}
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Navigation buttons */}
            <div className="mt-4 flex items-center justify-between">
                <button
                    type="button"
                    onClick={step === 1 ? () => navigate(-1) : handleBack}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                    <ArrowLeft className="h-4 w-4" />
                    {t('ghi.employeePortal.back', 'Back')}
                </button>

                {step < 4 ? (
                    <button
                        type="button"
                        onClick={handleNext}
                        className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                    >
                        {t('ghi.employeePortal.next', 'Next')}
                        <ArrowRight className="h-4 w-4" />
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                    >
                        {isSubmitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Check className="h-4 w-4" />
                        )}
                        {t('ghi.employeePortal.submitClaim', 'Submit Claim')}
                    </button>
                )}
            </div>
        </div>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

const FieldInput: React.FC<{
    icon: React.ReactNode
    label: string
    value: string
    onChange: (v: string) => void
    error?: string
    type?: string
    placeholder?: string
}> = ({ icon, label, value, onChange, error, type = 'text', placeholder }) => (
    <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
            {icon}
            {label}
        </label>
        <input
            type={type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={
                'w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ' +
                'focus:outline-none focus:ring-1 ' +
                'dark:bg-slate-800 dark:text-slate-100 ' +
                (error
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500 dark:border-rose-600'
                    : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500 dark:border-slate-600')
            }
        />
        {error && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {error}
            </p>
        )}
    </div>
)

const ReviewRow: React.FC<{ label: string; value: string }> = ({
    label,
    value,
}) => (
    <div className="flex items-start justify-between gap-4 text-sm">
        <span className="shrink-0 text-slate-500 dark:text-slate-400">
            {label}
        </span>
        <span className="text-right font-medium text-slate-900 dark:text-slate-100">
            {value}
        </span>
    </div>
)
