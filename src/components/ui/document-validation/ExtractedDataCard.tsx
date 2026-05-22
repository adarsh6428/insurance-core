/**
 * ExtractedDataCard Component
 * Displays OCR-extracted data with confidence indicators and edit capability
 */
import React, { useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    Edit3,
    Check,
    X,
    ShieldCheck,
    ShieldAlert,
    ShieldQuestion,
    ChevronDown,
    ChevronUp,
    Fingerprint,
    CreditCard,
    Car,
    Plane,
    Vote,
    Building2,
    Zap,
    Landmark,
    FileQuestion,
    Sparkles,
} from 'lucide-react'
import { Button, IconButton } from '../Button'
import type {
    ExtractedDataCardProps,
    ExtractedField,
    ConfidenceLevel,
    VerificationStatus,
    DocumentTypeCode,
} from './types'

// Document type icon mapping
const DOCUMENT_ICONS: Record<DocumentTypeCode, React.ElementType> = {
    AADHAAR: Fingerprint,
    PAN: CreditCard,
    DRIVING_LICENSE: Car,
    PASSPORT: Plane,
    VOTER_ID: Vote,
    GST_CERTIFICATE: Building2,
    UTILITY_BILL: Zap,
    BANK_STATEMENT: Landmark,
    UNKNOWN: FileQuestion,
}

// Confidence level styling
const CONFIDENCE_CONFIG: Record<
    ConfidenceLevel,
    { label: string; color: string; bgColor: string; barColor: string }
> = {
    high: {
        label: 'High',
        color: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-100 dark:bg-emerald-900/40',
        barColor: 'bg-emerald-500',
    },
    medium: {
        label: 'Medium',
        color: 'text-amber-600 dark:text-amber-400',
        bgColor: 'bg-amber-100 dark:bg-amber-900/40',
        barColor: 'bg-amber-500',
    },
    low: {
        label: 'Low',
        color: 'text-rose-600 dark:text-rose-400',
        bgColor: 'bg-rose-100 dark:bg-rose-900/40',
        barColor: 'bg-rose-500',
    },
}

// Verification status config
const VERIFICATION_CONFIG: Record<
    VerificationStatus,
    {
        icon: React.ElementType
        label: string
        colorClass: string
        bgClass: string
    }
> = {
    verified: {
        icon: ShieldCheck,
        label: 'Verified',
        colorClass: 'text-emerald-600 dark:text-emerald-400',
        bgClass: 'bg-emerald-50 dark:bg-emerald-900/30',
    },
    unverified: {
        icon: ShieldQuestion,
        label: 'Unverified',
        colorClass: 'text-slate-500 dark:text-slate-400',
        bgClass: 'bg-slate-100 dark:bg-slate-800',
    },
    needs_review: {
        icon: ShieldAlert,
        label: 'Needs Review',
        colorClass: 'text-amber-600 dark:text-amber-400',
        bgClass: 'bg-amber-50 dark:bg-amber-900/30',
    },
    rejected: {
        icon: ShieldAlert,
        label: 'Rejected',
        colorClass: 'text-rose-600 dark:text-rose-400',
        bgClass: 'bg-rose-50 dark:bg-rose-900/30',
    },
}

// Confidence indicator component
const ConfidenceIndicator: React.FC<{
    level: ConfidenceLevel
    score: number
    compact?: boolean
}> = React.memo(({ level, score, compact = false }) => {
    const { t } = useTranslation()
    const config = CONFIDENCE_CONFIG[level]

    if (compact) {
        return (
            <div
                className={clsx(
                    'flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium',
                    config.bgColor,
                    config.color
                )}
                title={t(
                    'documentValidation.confidence',
                    'Confidence: {{score}}%',
                    { score }
                )}
            >
                <div className="flex gap-0.5">
                    {[1, 2, 3].map((bar) => (
                        <div
                            key={bar}
                            className={clsx(
                                'w-1 h-2.5 rounded-xs transition-colors',
                                bar <=
                                    (level === 'high'
                                        ? 3
                                        : level === 'medium'
                                          ? 2
                                          : 1)
                                    ? config.barColor
                                    : 'bg-slate-300 dark:bg-slate-600'
                            )}
                        />
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="flex items-center gap-2">
            <div className="flex gap-0.5">
                {[1, 2, 3].map((bar) => (
                    <div
                        key={bar}
                        className={clsx(
                            'w-1.5 h-4 rounded-xs transition-all duration-300',
                            bar <=
                                (level === 'high'
                                    ? 3
                                    : level === 'medium'
                                      ? 2
                                      : 1)
                                ? config.barColor
                                : 'bg-slate-200 dark:bg-slate-700'
                        )}
                    />
                ))}
            </div>
            <span className={clsx('text-xs font-medium', config.color)}>
                {t(`documentValidation.confidenceLevel.${level}`, config.label)}
            </span>
        </div>
    )
})

ConfidenceIndicator.displayName = 'ConfidenceIndicator'

// Editable field row component
const FieldRow: React.FC<{
    field: ExtractedField
    onEdit?: (newValue: string) => void
    readOnly: boolean
}> = React.memo(({ field, onEdit, readOnly }) => {
    const { t } = useTranslation()
    const [isEditing, setIsEditing] = useState(false)
    const [editValue, setEditValue] = useState(field.value)

    const handleSave = useCallback(() => {
        if (editValue !== field.value && onEdit) {
            onEdit(editValue)
        }
        setIsEditing(false)
    }, [editValue, field.value, onEdit])

    const handleCancel = useCallback(() => {
        setEditValue(field.value)
        setIsEditing(false)
    }, [field.value])

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Enter') handleSave()
            if (e.key === 'Escape') handleCancel()
        },
        [handleSave, handleCancel]
    )

    return (
        <div
            className={clsx(
                'group flex items-start justify-between gap-3 py-3 px-4',
                'border-b border-slate-100 dark:border-slate-800',
                'last:border-b-0',
                'hover:bg-slate-50/50 dark:hover:bg-slate-800/50',
                'transition-colors duration-200'
            )}
        >
            {/* Label and value */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                        {t(
                            `documentValidation.fields.${field.key}`,
                            field.label
                        )}
                    </span>
                    <ConfidenceIndicator
                        level={field.confidence}
                        score={field.confidenceScore}
                        compact
                    />
                    {field.isEdited && (
                        <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-secondary-100 text-secondary-700 dark:bg-slate-700 dark:text-secondary-400">
                            {t('common.edited', 'Edited')}
                        </span>
                    )}
                </div>

                {isEditing ? (
                    <div className="flex items-center gap-2">
                        <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            autoFocus
                            className={clsx(
                                'flex-1 px-2 py-1 text-sm rounded-md',
                                'bg-white dark:bg-slate-900',
                                'border border-primary-300 dark:border-primary-600',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500-30',
                                'text-slate-900 dark:text-slate-100'
                            )}
                        />
                        <IconButton
                            variant="ghost"
                            onClick={handleSave}
                            className="p-1 rounded text-emerald-600 hover:bg-emerald-100 dark:hover:bg-emerald-900/30"
                            aria-label={t('common.save', 'Save')}
                            icon={<Check className="w-4 h-4" />}
                        />
                        <IconButton
                            variant="ghost"
                            onClick={handleCancel}
                            className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            aria-label={t('common.cancel', 'Cancel')}
                            icon={<X className="w-4 h-4" />}
                        />
                    </div>
                ) : (
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {field.value || '—'}
                        </span>
                        {field.originalValue &&
                            field.originalValue !== field.value && (
                                <span className="text-xs text-slate-400 line-through">
                                    {field.originalValue}
                                </span>
                            )}
                    </div>
                )}
            </div>

            {/* Edit button */}
            {!readOnly && !isEditing && onEdit && (
                <IconButton
                    variant="ghost"
                    onClick={() => setIsEditing(true)}
                    className={clsx(
                        'p-1.5 rounded-lg opacity-0 group-hover:opacity-100',
                        'text-slate-400 hover:text-primary-600 dark:hover:text-primary-400',
                        'hover:bg-primary-50 dark:hover:bg-slate-600',
                        'transition-all duration-200'
                    )}
                    aria-label={t('common.edit', 'Edit')}
                    icon={<Edit3 className="w-4 h-4" />}
                />
            )}
        </div>
    )
})

FieldRow.displayName = 'FieldRow'

// Main component
export const ExtractedDataCard: React.FC<ExtractedDataCardProps> = React.memo(
    ({
        documentType,
        fields,
        verificationStatus,
        onEdit,
        onVerify,
        readOnly = false,
        className,
        isExpanded: controlledExpanded,
    }) => {
        const { t } = useTranslation()
        const [internalExpanded, setInternalExpanded] = useState(true)
        const isExpanded = controlledExpanded ?? internalExpanded

        const DocIcon = DOCUMENT_ICONS[documentType] || FileQuestion
        const verificationConfig = VERIFICATION_CONFIG[verificationStatus]
        const VerifyIcon = verificationConfig.icon

        const handleFieldEdit = useCallback(
            (fieldKey: string, newValue: string) => {
                if (onEdit) {
                    onEdit(fieldKey, newValue)
                }
            },
            [onEdit]
        )

        // Calculate overall confidence
        const avgConfidence =
            fields.length > 0
                ? Math.round(
                      fields.reduce((sum, f) => sum + f.confidenceScore, 0) /
                          fields.length
                  )
                : 0

        return (
            <div
                className={clsx(
                    'rounded-xl overflow-hidden',
                    'bg-white dark:bg-slate-900',
                    'border border-slate-200 dark:border-slate-700',
                    'shadow-xs hover:shadow-md transition-shadow duration-300',
                    className
                )}
            >
                {/* Header */}
                <div
                    className={clsx(
                        'flex items-center justify-between p-4',
                        'bg-linear-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-850',
                        'border-b border-slate-100 dark:border-slate-800',
                        controlledExpanded === undefined && 'cursor-pointer'
                    )}
                    onClick={() =>
                        controlledExpanded === undefined &&
                        setInternalExpanded(!isExpanded)
                    }
                >
                    <div className="flex items-center gap-3">
                        {/* Document type icon */}
                        <div
                            className={clsx(
                                'w-10 h-10 rounded-lg flex items-center justify-center',
                                'bg-linear-to-br from-primary-100 to-primary-50',
                                'dark:from-slate-700 dark:to-slate-800'
                            )}
                        >
                            <DocIcon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>

                        <div>
                            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                                {t(
                                    `documentValidation.documentType.${documentType}`,
                                    documentType.replace('_', ' ')
                                )}
                            </h3>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {t(
                                        'documentValidation.fieldsExtracted',
                                        '{{count}} fields extracted',
                                        { count: fields.length }
                                    )}
                                </span>
                                <span className="text-slate-300 dark:text-slate-600">
                                    •
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                    <Sparkles className="w-3 h-3" />
                                    {avgConfidence}%{' '}
                                    {t(
                                        'documentValidation.avgConfidence',
                                        'avg confidence'
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Verification status badge */}
                        <div
                            className={clsx(
                                'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                                verificationConfig.bgClass,
                                verificationConfig.colorClass
                            )}
                        >
                            <VerifyIcon className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">
                                {t(
                                    `documentValidation.verification.${verificationStatus}`,
                                    verificationConfig.label
                                )}
                            </span>
                        </div>

                        {/* Expand/collapse button */}
                        {controlledExpanded === undefined && (
                            <button
                                className={clsx(
                                    'p-1.5 rounded-lg',
                                    'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300',
                                    'hover:bg-slate-100 dark:hover:bg-slate-800',
                                    'transition-colors duration-200'
                                )}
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

                {/* Content - Fields list */}
                <div
                    className={clsx(
                        'transition-all duration-300 ease-out overflow-hidden',
                        isExpanded
                            ? 'max-h-[600px] opacity-100'
                            : 'max-h-0 opacity-0'
                    )}
                >
                    {fields.length > 0 ? (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {fields.map((field) => (
                                <FieldRow
                                    key={field.key}
                                    field={field}
                                    onEdit={
                                        onEdit
                                            ? (newValue) =>
                                                  handleFieldEdit(
                                                      field.key,
                                                      newValue
                                                  )
                                            : undefined
                                    }
                                    readOnly={readOnly}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="py-8 text-center">
                            <FileQuestion className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'documentValidation.noFieldsExtracted',
                                    'No data could be extracted'
                                )}
                            </p>
                        </div>
                    )}

                    {/* Verify action */}
                    {verificationStatus === 'needs_review' &&
                        onVerify &&
                        !readOnly && (
                            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
                                <Button
                                    variant="primary"
                                    onClick={onVerify}
                                    icon={<ShieldCheck className="w-4 h-4" />}
                                    fullWidth
                                    className={clsx(
                                        'rounded-lg',
                                        'bg-linear-to-r from-primary-600 to-primary-700',
                                        'hover:from-primary-700 hover:to-primary-800',
                                        'text-white',
                                        'shadow-lg shadow-primary-500-25',
                                        'transition-all duration-200',
                                        'hover:scale-[1.02] active:scale-[0.98]'
                                    )}
                                >
                                    {t(
                                        'documentValidation.markAsVerified',
                                        'Mark as Verified'
                                    )}
                                </Button>
                            </div>
                        )}
                </div>
            </div>
        )
    }
)

ExtractedDataCard.displayName = 'ExtractedDataCard'
