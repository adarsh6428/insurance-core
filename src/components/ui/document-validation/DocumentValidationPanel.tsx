/**
 * DocumentValidationPanel Component
 * Complete validation panel with quality meter, status, extracted data, and actions
 */
import React, { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    ChevronDown,
    ChevronUp,
    RotateCw,
    Check,
    X,
    FileText,
    AlertCircle,
    Image,
    Gauge,
    Sun,
    Contrast,
    Focus,
    Sparkles,
} from 'lucide-react'
import { DocumentValidationStatus } from './DocumentValidationStatus'
import { ExtractedDataCard } from './ExtractedDataCard'
import { Button } from '../Button'
import type {
    DocumentValidationPanelProps,
    ValidationError,
    ValidationWarning,
} from './types'
import { DOCUMENT_TYPE_INFO } from './types'

// Quality meter component - precision instrument style
const QualityMeter: React.FC<{
    score: number
    label: string
    icon: React.ElementType
}> = React.memo(({ score, label, icon: Icon }) => {
    // Determine color based on score
    const getColor = (s: number) => {
        if (s >= 80) return 'emerald'
        if (s >= 60) return 'amber'
        return 'rose'
    }

    const color = getColor(score)

    return (
        <div className="flex-1 min-w-[100px]">
            <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        {label}
                    </span>
                </div>
                <span
                    className={clsx(
                        'text-xs font-bold',
                        color === 'emerald' &&
                            'text-emerald-600 dark:text-emerald-400',
                        color === 'amber' &&
                            'text-amber-600 dark:text-amber-400',
                        color === 'rose' && 'text-rose-600 dark:text-rose-400'
                    )}
                >
                    {score}%
                </span>
            </div>
            {/* Precision meter track */}
            <div className="relative h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                {/* Track marks for precision look */}
                <div className="absolute inset-0 flex">
                    {[...Array(10)].map((_, i) => (
                        <div
                            key={i}
                            className="flex-1 border-r border-slate-300/50 dark:border-slate-600/50 last:border-r-0"
                        />
                    ))}
                </div>
                {/* Fill */}
                <div
                    className={clsx(
                        'absolute inset-y-0 left-0 rounded-full transition-all duration-500 ease-out',
                        color === 'emerald' &&
                            'bg-linear-to-r from-emerald-400 to-emerald-500',
                        color === 'amber' &&
                            'bg-linear-to-r from-amber-400 to-amber-500',
                        color === 'rose' &&
                            'bg-linear-to-r from-rose-400 to-rose-500'
                    )}
                    style={{ width: `${score}%` }}
                />
                {/* Glow effect */}
                <div
                    className={clsx(
                        'absolute inset-y-0 left-0 rounded-full blur-xs opacity-50 transition-all duration-500',
                        color === 'emerald' && 'bg-emerald-400',
                        color === 'amber' && 'bg-amber-400',
                        color === 'rose' && 'bg-rose-400'
                    )}
                    style={{ width: `${score}%` }}
                />
            </div>
        </div>
    )
})

QualityMeter.displayName = 'QualityMeter'

// Overall quality gauge - circular style
const OverallQualityGauge: React.FC<{ score: number }> = React.memo(
    ({ score }) => {
        const { t } = useTranslation()

        const getColor = (s: number) => {
            if (s >= 80)
                return {
                    primary: 'emerald',
                    text: 'text-emerald-600 dark:text-emerald-400',
                }
            if (s >= 60)
                return {
                    primary: 'amber',
                    text: 'text-amber-600 dark:text-amber-400',
                }
            return { primary: 'rose', text: 'text-rose-600 dark:text-rose-400' }
        }

        const { primary, text } = getColor(score)

        // SVG circular progress
        const radius = 40
        const circumference = 2 * Math.PI * radius
        const offset = circumference - (score / 100) * circumference

        return (
            <div className="relative w-24 h-24 shrink-0">
                <svg
                    className="w-full h-full transform -rotate-90"
                    viewBox="0 0 100 100"
                >
                    {/* Background track */}
                    <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-slate-200 dark:text-slate-700"
                    />
                    {/* Progress arc */}
                    <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="none"
                        stroke="url(#qualityGradient)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        className="transition-all duration-1000 ease-out"
                    />
                    {/* Gradient definition */}
                    <defs>
                        <linearGradient
                            id="qualityGradient"
                            x1="0%"
                            y1="0%"
                            x2="100%"
                            y2="100%"
                        >
                            <stop
                                offset="0%"
                                className={clsx(
                                    primary === 'emerald' &&
                                        'stop-color-emerald-400',
                                    primary === 'amber' &&
                                        'stop-color-amber-400',
                                    primary === 'rose' && 'stop-color-rose-400'
                                )}
                                style={{
                                    stopColor:
                                        primary === 'emerald'
                                            ? '#34d399'
                                            : primary === 'amber'
                                              ? '#fbbf24'
                                              : '#fb7185',
                                }}
                            />
                            <stop
                                offset="100%"
                                className={clsx(
                                    primary === 'emerald' &&
                                        'stop-color-emerald-600',
                                    primary === 'amber' &&
                                        'stop-color-amber-600',
                                    primary === 'rose' && 'stop-color-rose-600'
                                )}
                                style={{
                                    stopColor:
                                        primary === 'emerald'
                                            ? '#059669'
                                            : primary === 'amber'
                                              ? '#d97706'
                                              : '#e11d48',
                                }}
                            />
                        </linearGradient>
                    </defs>
                </svg>
                {/* Center text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={clsx('text-2xl font-bold', text)}>
                        {score}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t('documentValidation.quality', 'Quality')}
                    </span>
                </div>
            </div>
        )
    }
)

OverallQualityGauge.displayName = 'OverallQualityGauge'

// Error/Warning list component
const ValidationMessages: React.FC<{
    errors: ValidationError[]
    warnings: ValidationWarning[]
}> = React.memo(({ errors, warnings }) => {
    const { t } = useTranslation()

    if (errors.length === 0 && warnings.length === 0) return null

    return (
        <div className="space-y-2">
            {errors.map((error, index) => (
                <div
                    key={`error-${index}`}
                    className={clsx(
                        'flex items-start gap-2 p-3 rounded-lg',
                        'bg-rose-50 dark:bg-rose-900/20',
                        'border border-rose-200 dark:border-rose-800'
                    )}
                >
                    <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
                            {t(
                                `documentValidation.errors.${error.code}`,
                                error.message
                            )}
                        </p>
                        {error.suggestion && (
                            <p className="text-xs text-rose-600/70 dark:text-rose-400/70 mt-0.5">
                                {t(
                                    `documentValidation.suggestions.${error.code}`,
                                    error.suggestion
                                )}
                            </p>
                        )}
                    </div>
                </div>
            ))}

            {warnings.map((warning, index) => (
                <div
                    key={`warning-${index}`}
                    className={clsx(
                        'flex items-start gap-2 p-3 rounded-lg',
                        'bg-amber-50 dark:bg-amber-900/20',
                        'border border-amber-200 dark:border-amber-800'
                    )}
                >
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
                            {t(
                                `documentValidation.warnings.${warning.code}`,
                                warning.message
                            )}
                        </p>
                        {warning.suggestion && (
                            <p className="text-xs text-amber-600/70 dark:text-amber-400/70 mt-0.5">
                                {warning.suggestion}
                            </p>
                        )}
                    </div>
                </div>
            ))}
        </div>
    )
})

ValidationMessages.displayName = 'ValidationMessages'

// Main panel component
export const DocumentValidationPanel: React.FC<DocumentValidationPanelProps> =
    React.memo(
        ({
            validationResult,
            documentName,
            expectedDocumentType,
            onReupload,
            onAccept,
            onReject,
            onFieldEdit,
            isCollapsible = true,
            defaultExpanded = true,
            className,
            readOnly = false,
            isSaving = false,
        }) => {
            const { t } = useTranslation()
            const [isExpanded, setIsExpanded] = useState(defaultExpanded)

            const {
                status,
                isValid,
                errors,
                warnings,
                imageQuality,
                extraction,
                verificationStatus,
            } = validationResult

            // Detected document type info
            const detectedType = extraction?.documentType || 'UNKNOWN'
            const detectedTypeInfo = DOCUMENT_TYPE_INFO[detectedType]

            // Check if detected type matches expected
            const typeMatches =
                !expectedDocumentType || detectedType === expectedDocumentType

            // Summary for collapsed state
            const summaryText = useMemo(() => {
                if (status === 'validating')
                    return t('documentValidation.analyzing', 'Analyzing...')
                if (status === 'valid')
                    return t('documentValidation.verified', 'Document verified')
                if (status === 'invalid')
                    return (
                        errors[0]?.message ||
                        t('documentValidation.failed', 'Validation failed')
                    )
                if (status === 'warning')
                    return (
                        warnings[0]?.message ||
                        t('documentValidation.review', 'Review required')
                    )
                return t('documentValidation.ready', 'Ready to validate')
            }, [status, errors, warnings, t])

            return (
                <div
                    className={clsx(
                        'rounded-2xl overflow-hidden',
                        'bg-white dark:bg-slate-900',
                        'border border-slate-200 dark:border-slate-700',
                        'shadow-xl shadow-slate-200/50 dark:shadow-slate-900/50',
                        className
                    )}
                >
                    {/* Header */}
                    <div
                        className={clsx(
                            'relative p-4 sm:p-5',
                            'bg-linear-to-r from-slate-50 via-white to-slate-50',
                            'dark:from-slate-800 dark:via-slate-850 dark:to-slate-800',
                            'border-b border-slate-100 dark:border-slate-800',
                            isCollapsible && 'cursor-pointer'
                        )}
                        onClick={() =>
                            isCollapsible && setIsExpanded(!isExpanded)
                        }
                    >
                        {/* Background pattern */}
                        <div
                            className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none"
                            style={{
                                backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
                                backgroundSize: '20px 20px',
                            }}
                        />

                        <div className="relative flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                {/* File icon */}
                                <div
                                    className={clsx(
                                        'w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
                                        'bg-linear-to-br',
                                        status === 'valid' &&
                                            'from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-800/20',
                                        status === 'invalid' &&
                                            'from-rose-100 to-rose-50 dark:from-rose-900/40 dark:to-rose-800/20',
                                        status === 'warning' &&
                                            'from-amber-100 to-amber-50 dark:from-amber-900/40 dark:to-amber-800/20',
                                        (status === 'idle' ||
                                            status === 'validating') &&
                                            'from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800'
                                    )}
                                >
                                    {status === 'validating' ? (
                                        <div className="relative">
                                            <Image className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                                            <Sparkles className="absolute -top-1 -right-1 w-4 h-4 text-secondary-500 animate-pulse" />
                                        </div>
                                    ) : (
                                        <FileText
                                            className={clsx(
                                                'w-6 h-6',
                                                status === 'valid' &&
                                                    'text-emerald-600 dark:text-emerald-400',
                                                status === 'invalid' &&
                                                    'text-rose-600 dark:text-rose-400',
                                                status === 'warning' &&
                                                    'text-amber-600 dark:text-amber-400',
                                                status === 'idle' &&
                                                    'text-primary-600 dark:text-primary-400'
                                            )}
                                        />
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <h3 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                        {documentName ||
                                            t(
                                                'documentValidation.document',
                                                'Document'
                                            )}
                                    </h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                                        {summaryText}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <DocumentValidationStatus
                                    status={status}
                                    errorMessage={errors[0]?.message}
                                    warningMessage={warnings[0]?.message}
                                    size="sm"
                                    showLabel={false}
                                />

                                {isCollapsible && (
                                    <button
                                        className={clsx(
                                            'p-2 rounded-lg',
                                            'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300',
                                            'hover:bg-slate-100 dark:hover:bg-slate-800',
                                            'transition-all duration-200'
                                        )}
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            setIsExpanded(!isExpanded)
                                        }}
                                    >
                                        {isExpanded ? (
                                            <ChevronUp className="w-5 h-5" />
                                        ) : (
                                            <ChevronDown className="w-5 h-5" />
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Expandable content */}
                    <div
                        className={clsx(
                            'transition-all duration-300 ease-out overflow-hidden',
                            isExpanded
                                ? 'max-h-[2000px] opacity-100'
                                : 'max-h-0 opacity-0'
                        )}
                    >
                        <div className="p-4 sm:p-5 space-y-5">
                            {/* Image Quality Section */}
                            <div
                                className={clsx(
                                    'rounded-xl p-4',
                                    'bg-linear-to-br from-slate-50 to-slate-100/50',
                                    'dark:from-slate-800 dark:to-slate-850',
                                    'border border-slate-200/60 dark:border-slate-700/60'
                                )}
                            >
                                <div className="flex items-center gap-2 mb-4">
                                    <Gauge className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                    <h4 className="font-semibold text-sm text-slate-700 dark:text-slate-300">
                                        {t(
                                            'documentValidation.imageQuality',
                                            'Image Quality Analysis'
                                        )}
                                    </h4>
                                </div>

                                <div className="flex flex-col sm:flex-row items-center gap-6">
                                    {/* Overall gauge */}
                                    <OverallQualityGauge
                                        score={imageQuality.overallScore}
                                    />

                                    {/* Individual metrics */}
                                    <div className="flex-1 w-full space-y-3">
                                        <QualityMeter
                                            score={imageQuality.sharpness}
                                            label={t(
                                                'documentValidation.sharpness',
                                                'Sharpness'
                                            )}
                                            icon={Focus}
                                        />
                                        <QualityMeter
                                            score={imageQuality.brightness}
                                            label={t(
                                                'documentValidation.brightness',
                                                'Brightness'
                                            )}
                                            icon={Sun}
                                        />
                                        <QualityMeter
                                            score={imageQuality.contrast}
                                            label={t(
                                                'documentValidation.contrast',
                                                'Contrast'
                                            )}
                                            icon={Contrast}
                                        />
                                    </div>
                                </div>

                                {/* Resolution info */}
                                <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-700/60">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-slate-500 dark:text-slate-400">
                                            {t(
                                                'documentValidation.resolution',
                                                'Resolution'
                                            )}
                                        </span>
                                        <span
                                            className={clsx(
                                                'font-medium',
                                                imageQuality.resolution
                                                    .isAdequate
                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                    : 'text-amber-600 dark:text-amber-400'
                                            )}
                                        >
                                            {imageQuality.resolution.width} ×{' '}
                                            {imageQuality.resolution.height}
                                            {!imageQuality.resolution
                                                .isAdequate && (
                                                <span className="ml-1 text-amber-500">
                                                    (
                                                    {t(
                                                        'documentValidation.lowResolution',
                                                        'Low'
                                                    )}
                                                    )
                                                </span>
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Document Type Detection */}
                            {extraction && (
                                <div
                                    className={clsx(
                                        'rounded-xl p-4',
                                        typeMatches
                                            ? 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800'
                                            : 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800'
                                    )}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className={clsx(
                                                    'w-10 h-10 rounded-lg flex items-center justify-center',
                                                    typeMatches
                                                        ? 'bg-emerald-100 dark:bg-emerald-900/40'
                                                        : 'bg-amber-100 dark:bg-amber-900/40'
                                                )}
                                            >
                                                <FileText
                                                    className={clsx(
                                                        'w-5 h-5',
                                                        typeMatches
                                                            ? 'text-emerald-600 dark:text-emerald-400'
                                                            : 'text-amber-600 dark:text-amber-400'
                                                    )}
                                                />
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                    {t(
                                                        'documentValidation.detectedAs',
                                                        'Detected as'
                                                    )}
                                                </p>
                                                <p
                                                    className={clsx(
                                                        'text-base font-semibold',
                                                        typeMatches
                                                            ? 'text-emerald-700 dark:text-emerald-300'
                                                            : 'text-amber-700 dark:text-amber-300'
                                                    )}
                                                >
                                                    {t(
                                                        `documentValidation.documentType.${detectedType}`,
                                                        detectedTypeInfo.label
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="text-right">
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'documentValidation.confidence',
                                                    'Confidence'
                                                )}
                                            </p>
                                            <p
                                                className={clsx(
                                                    'text-lg font-bold',
                                                    typeMatches
                                                        ? 'text-emerald-600 dark:text-emerald-400'
                                                        : 'text-amber-600 dark:text-amber-400'
                                                )}
                                            >
                                                {
                                                    extraction.documentTypeConfidence
                                                }
                                                %
                                            </p>
                                        </div>
                                    </div>

                                    {!typeMatches && expectedDocumentType && (
                                        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                                            {t(
                                                'documentValidation.expectedType',
                                                'Expected: {{type}}',
                                                {
                                                    type: t(
                                                        `documentValidation.documentType.${expectedDocumentType}`,
                                                        expectedDocumentType
                                                    ),
                                                }
                                            )}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Validation Errors/Warnings */}
                            <ValidationMessages
                                errors={errors}
                                warnings={warnings}
                            />

                            {/* Extracted Data */}
                            {extraction && extraction.fields.length > 0 && (
                                <ExtractedDataCard
                                    documentType={extraction.documentType}
                                    fields={extraction.fields}
                                    verificationStatus={verificationStatus}
                                    onEdit={onFieldEdit}
                                    readOnly={readOnly}
                                    isExpanded
                                />
                            )}

                            {/* Action Buttons - hide when already verified */}
                            {!readOnly &&
                                verificationStatus !== 'verified' &&
                                (onReupload || onAccept || onReject) && (
                                    <div
                                        className={clsx(
                                            'flex flex-wrap items-center gap-3 pt-4',
                                            'border-t border-slate-200 dark:border-slate-700'
                                        )}
                                    >
                                        {onReupload && (
                                            <Button
                                                variant="outline"
                                                onClick={onReupload}
                                                icon={
                                                    <RotateCw className="w-4 h-4" />
                                                }
                                                className={clsx(
                                                    'rounded-lg',
                                                    'border-slate-300 dark:border-slate-600',
                                                    'text-slate-700 dark:text-slate-300',
                                                    'hover:bg-slate-100 dark:hover:bg-slate-800',
                                                    'transition-all duration-200'
                                                )}
                                            >
                                                {t(
                                                    'documentValidation.reupload',
                                                    'Re-upload'
                                                )}
                                            </Button>
                                        )}

                                        <div className="flex-1" />

                                        {onReject && (
                                            <Button
                                                variant="danger"
                                                onClick={onReject}
                                                icon={<X className="w-4 h-4" />}
                                                className={clsx(
                                                    'rounded-lg',
                                                    'bg-rose-50 dark:bg-rose-900/30',
                                                    'border border-rose-200 dark:border-rose-800',
                                                    'text-rose-700 dark:text-rose-300',
                                                    'hover:bg-rose-100 dark:hover:bg-rose-900/50',
                                                    'transition-all duration-200'
                                                )}
                                            >
                                                {t(
                                                    'documentValidation.reject',
                                                    'Reject'
                                                )}
                                            </Button>
                                        )}

                                        {onAccept && (
                                            <Button
                                                variant="success"
                                                onClick={onAccept}
                                                disabled={
                                                    isSaving ||
                                                    (!isValid &&
                                                        status !== 'warning')
                                                }
                                                loading={isSaving}
                                                icon={
                                                    !isSaving ? (
                                                        <Check className="w-4 h-4" />
                                                    ) : undefined
                                                }
                                                className={clsx(
                                                    'px-5 rounded-lg',
                                                    'bg-linear-to-r from-emerald-600 to-emerald-700',
                                                    'hover:from-emerald-700 hover:to-emerald-800',
                                                    'disabled:from-slate-400 disabled:to-slate-500 disabled:cursor-not-allowed',
                                                    'text-white',
                                                    'shadow-lg shadow-emerald-500/25 disabled:shadow-none',
                                                    'transition-all duration-200',
                                                    'hover:scale-[1.02] active:scale-[0.98] disabled:hover:scale-100'
                                                )}
                                            >
                                                {isSaving
                                                    ? t(
                                                          'documentValidation.saving',
                                                          'Saving...'
                                                      )
                                                    : t(
                                                          'documentValidation.accept',
                                                          'Accept Document'
                                                      )}
                                            </Button>
                                        )}
                                    </div>
                                )}
                        </div>
                    </div>
                </div>
            )
        }
    )

DocumentValidationPanel.displayName = 'DocumentValidationPanel'
