/**
 * GTLClaimFilePage
 *
 * Multi-step death benefit claim filing wizard: select type, fill details,
 * upload documents, review and submit.
 */
import {
    ArrowLeft,
    ArrowRight,
    Check,
    FileText,
    User,
    Calendar,
    Phone,
    MessageSquare,
    CheckCircle2,
    Skull,
} from 'lucide-react'
import React from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'

import { ClaimDocumentUpload } from './components/ClaimDocumentUpload'
import { ClaimTypeSelector } from './components/ClaimTypeSelector'
import { useClaimFiling, type GTLClaimFilingStep } from './hooks/useClaimFiling'

// ============================================================================
// Step Indicator
// ============================================================================

const STEP_KEYS: Array<{
    labelKey: string
    labelFallback: string
    key: GTLClaimFilingStep
}> = [
    { labelKey: 'gtl.claims.stepType', labelFallback: 'Type', key: 1 },
    { labelKey: 'gtl.claims.stepDetails', labelFallback: 'Details', key: 2 },
    {
        labelKey: 'gtl.claims.stepDocuments',
        labelFallback: 'Documents',
        key: 3,
    },
    { labelKey: 'gtl.claims.stepReview', labelFallback: 'Review', key: 4 },
]

const StepIndicator: React.FC<{
    current: GTLClaimFilingStep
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

export const GTLClaimFilePage: React.FC = () => {
    const { t } = useTranslation()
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
                    {t('gtl.claims.submitted', 'Claim Submitted!')}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {t('gtl.claims.claimRef', 'Your claim reference')}:{' '}
                    <strong>{submittedClaimId}</strong>
                </p>
                <div className="mt-6 flex gap-3">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate('/product/gtl/employee/claims')}
                    >
                        {t('gtl.claims.viewClaims', 'View Claims')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                            navigate('/product/gtl/employee/dashboard')
                        }
                    >
                        {t('gtl.claims.backToDashboard', 'Back to Dashboard')}
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <ErrorBoundary label="GTL Claim File">
            <div className="p-6">
                {/* Header */}
                <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-900/30">
                        <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t(
                                'gtl.claims.fileClaim',
                                'File a Death Benefit Claim'
                            )}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.claims.fileClaimDesc',
                                'Submit a new term life insurance claim'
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
                                    'gtl.claims.selectClaimType',
                                    'Select Claim Type'
                                )}
                            </h3>
                            <ClaimTypeSelector
                                value={formData.claimType}
                                onChange={(type) =>
                                    updateField('claimType', type)
                                }
                                error={errors.claimType}
                            />
                        </div>
                    )}

                    {/* Step 2: Claim Details */}
                    {step === 2 && (
                        <div className="space-y-4">
                            <h3 className="mb-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                                {t('gtl.claims.claimDetails', 'Claim Details')}
                            </h3>
                            <FieldInput
                                icon={<Skull className="h-4 w-4" />}
                                label={t(
                                    'gtl.claims.deceasedName',
                                    'Deceased Name'
                                )}
                                value={formData.deceasedName}
                                onChange={(v) => updateField('deceasedName', v)}
                                error={errors.deceasedName}
                                placeholder={t(
                                    'gtl.claims.enterDeceasedName',
                                    'Full name of deceased'
                                )}
                            />
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <FieldInput
                                    icon={<Calendar className="h-4 w-4" />}
                                    label={t(
                                        'gtl.claims.dateOfDeath',
                                        'Date of Death'
                                    )}
                                    type="date"
                                    value={formData.dateOfDeath}
                                    onChange={(v) =>
                                        updateField('dateOfDeath', v)
                                    }
                                    error={errors.dateOfDeath}
                                />
                                <FieldInput
                                    icon={<MessageSquare className="h-4 w-4" />}
                                    label={t(
                                        'gtl.claims.causeOfDeath',
                                        'Cause of Death'
                                    )}
                                    value={formData.causeOfDeath}
                                    onChange={(v) =>
                                        updateField('causeOfDeath', v)
                                    }
                                    error={errors.causeOfDeath}
                                    placeholder={t(
                                        'gtl.claims.enterCauseOfDeath',
                                        'Brief description'
                                    )}
                                />
                            </div>
                            <FieldInput
                                icon={<User className="h-4 w-4" />}
                                label={t(
                                    'gtl.claims.claimantName',
                                    'Claimant Name'
                                )}
                                value={formData.claimantName}
                                onChange={(v) => updateField('claimantName', v)}
                                error={errors.claimantName}
                                placeholder={t(
                                    'gtl.claims.enterClaimantName',
                                    'Name of person filing claim'
                                )}
                            />
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <FieldInput
                                    icon={<User className="h-4 w-4" />}
                                    label={t(
                                        'gtl.claims.claimantRelationship',
                                        'Claimant Relationship'
                                    )}
                                    value={formData.claimantRelationship}
                                    onChange={(v) =>
                                        updateField('claimantRelationship', v)
                                    }
                                    placeholder={t(
                                        'gtl.claims.enterRelationship',
                                        'e.g., Spouse, Son'
                                    )}
                                />
                                <FieldInput
                                    icon={<Phone className="h-4 w-4" />}
                                    label={t(
                                        'gtl.claims.claimantPhone',
                                        'Claimant Phone'
                                    )}
                                    type="tel"
                                    value={formData.claimantPhone}
                                    onChange={(v) =>
                                        updateField('claimantPhone', v)
                                    }
                                    placeholder="+91 XXXXX XXXXX"
                                />
                            </div>
                        </div>
                    )}

                    {/* Step 3: Documents */}
                    {step === 3 && (
                        <div>
                            <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                                {t(
                                    'gtl.claims.uploadDocuments',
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
                                    'gtl.claims.reviewClaim',
                                    'Review Your Claim'
                                )}
                            </h3>
                            <ReviewRow
                                label={t('gtl.claims.claimType', 'Claim Type')}
                                value={formData.claimType}
                            />
                            <ReviewRow
                                label={t(
                                    'gtl.claims.deceasedName',
                                    'Deceased Name'
                                )}
                                value={formData.deceasedName}
                            />
                            <ReviewRow
                                label={t(
                                    'gtl.claims.dateOfDeath',
                                    'Date of Death'
                                )}
                                value={formData.dateOfDeath}
                            />
                            <ReviewRow
                                label={t(
                                    'gtl.claims.causeOfDeath',
                                    'Cause of Death'
                                )}
                                value={formData.causeOfDeath}
                            />
                            <ReviewRow
                                label={t(
                                    'gtl.claims.claimantName',
                                    'Claimant Name'
                                )}
                                value={formData.claimantName}
                            />
                            {formData.claimantRelationship && (
                                <ReviewRow
                                    label={t(
                                        'gtl.claims.claimantRelationship',
                                        'Relationship'
                                    )}
                                    value={formData.claimantRelationship}
                                />
                            )}
                            {formData.claimantPhone && (
                                <ReviewRow
                                    label={t(
                                        'gtl.claims.claimantPhone',
                                        'Phone'
                                    )}
                                    value={formData.claimantPhone}
                                />
                            )}
                            <div className="border-t border-slate-100 pt-3 dark:border-slate-700">
                                <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t('gtl.claims.documents', 'Documents')} (
                                    {documents.length})
                                </p>
                                {documents.length > 0 ? (
                                    <ul className="space-y-1">
                                        {documents.map((doc) => (
                                            <li
                                                key={`${doc.documentType}-${doc.fileName}`}
                                                className="text-sm text-slate-600 dark:text-slate-400"
                                            >
                                                {doc.documentType}:{' '}
                                                {doc.fileName}
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-slate-400 dark:text-slate-500">
                                        {t(
                                            'gtl.claims.noDocsUploaded',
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
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<ArrowLeft />}
                        onClick={step === 1 ? () => navigate(-1) : handleBack}
                    >
                        {t('common.back', 'Back')}
                    </Button>

                    {step < 4 ? (
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<ArrowRight />}
                            iconPosition="right"
                            onClick={handleNext}
                        >
                            {t('common.next', 'Next')}
                        </Button>
                    ) : (
                        <Button
                            variant="success"
                            size="sm"
                            icon={<Check />}
                            onClick={handleSubmit}
                            loading={isSubmitting}
                            loadingText={t(
                                'gtl.claims.submitClaim',
                                'Submit Claim'
                            )}
                        >
                            {t('gtl.claims.submitClaim', 'Submit Claim')}
                        </Button>
                    )}
                </div>
            </div>
        </ErrorBoundary>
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
                'w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-1 dark:bg-slate-800 dark:text-slate-100 ' +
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
