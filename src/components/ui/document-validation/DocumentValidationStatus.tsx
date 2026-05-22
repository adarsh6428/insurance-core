/**
 * DocumentValidationStatus Component
 * A precision-styled badge/indicator for document validation states
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    Loader2,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Scan,
} from 'lucide-react'
import type { DocumentValidationStatusProps, ValidationStatus } from './types'

// Status configuration for styling and content
const STATUS_CONFIG: Record<
    ValidationStatus,
    {
        icon: React.ElementType
        colorClass: string
        bgClass: string
        borderClass: string
        pulseClass?: string
        glowClass?: string
    }
> = {
    idle: {
        icon: Scan,
        colorClass: 'text-slate-500 dark:text-slate-400',
        bgClass: 'bg-slate-100 dark:bg-slate-800',
        borderClass: 'border-slate-200 dark:border-slate-700',
    },
    validating: {
        icon: Loader2,
        colorClass: 'text-primary-600 dark:text-primary-400',
        bgClass: 'bg-primary-50 dark:bg-slate-700',
        borderClass: 'border-primary-200 dark:border-primary-800',
        pulseClass: 'animate-pulse',
        glowClass: 'shadow-primary-500-20 dark:shadow-slate-400/10',
    },
    valid: {
        icon: CheckCircle2,
        colorClass: 'text-emerald-600 dark:text-emerald-400',
        bgClass: 'bg-emerald-50 dark:bg-emerald-900/30',
        borderClass: 'border-emerald-200 dark:border-emerald-800',
        glowClass: 'shadow-emerald-500/20 dark:shadow-slate-400/10',
    },
    invalid: {
        icon: XCircle,
        colorClass: 'text-rose-600 dark:text-rose-400',
        bgClass: 'bg-rose-50 dark:bg-rose-900/30',
        borderClass: 'border-rose-200 dark:border-rose-800',
        glowClass: 'shadow-rose-500/20 dark:shadow-slate-400/10',
    },
    warning: {
        icon: AlertTriangle,
        colorClass: 'text-amber-600 dark:text-amber-400',
        bgClass: 'bg-amber-50 dark:bg-amber-900/30',
        borderClass: 'border-amber-200 dark:border-amber-800',
        glowClass: 'shadow-amber-500/20 dark:shadow-slate-400/10',
    },
}

// Size configuration
const SIZE_CONFIG = {
    sm: {
        container: 'px-2 py-1 gap-1.5',
        icon: 'w-3.5 h-3.5',
        text: 'text-xs',
    },
    md: {
        container: 'px-3 py-1.5 gap-2',
        icon: 'w-4 h-4',
        text: 'text-sm',
    },
    lg: {
        container: 'px-4 py-2 gap-2.5',
        icon: 'w-5 h-5',
        text: 'text-base',
    },
}

export const DocumentValidationStatus: React.FC<DocumentValidationStatusProps> =
    React.memo(
        ({
            status,
            errorMessage,
            warningMessage,
            className,
            size = 'md',
            showLabel = true,
        }) => {
            const { t } = useTranslation()
            const config = STATUS_CONFIG[status]
            const sizeConfig = SIZE_CONFIG[size]
            const Icon = config.icon

            // Get display message based on status
            const getMessage = (): string => {
                switch (status) {
                    case 'idle':
                        return t(
                            'documentValidation.status.idle',
                            'Ready to validate'
                        )
                    case 'validating':
                        return t(
                            'documentValidation.status.validating',
                            'Analyzing document...'
                        )
                    case 'valid':
                        return t(
                            'documentValidation.status.valid',
                            'Document verified'
                        )
                    case 'invalid':
                        return (
                            errorMessage ||
                            t(
                                'documentValidation.status.invalid',
                                'Validation failed'
                            )
                        )
                    case 'warning':
                        return (
                            warningMessage ||
                            t(
                                'documentValidation.status.warning',
                                'Review required'
                            )
                        )
                    default:
                        return ''
                }
            }

            return (
                <div
                    className={clsx(
                        // Base styles
                        'inline-flex items-center rounded-full border',
                        'font-medium transition-all duration-300 ease-out',
                        // Status-specific styles
                        config.colorClass,
                        config.bgClass,
                        config.borderClass,
                        config.pulseClass,
                        // Glow effect for active states
                        config.glowClass && `shadow-lg ${config.glowClass}`,
                        // Size styles
                        sizeConfig.container,
                        // Backdrop blur for glass effect
                        'backdrop-blur-xs',
                        className
                    )}
                    role="status"
                    aria-live="polite"
                >
                    {/* Icon with animation for validating state */}
                    <span className="relative shrink-0">
                        <Icon
                            className={clsx(
                                sizeConfig.icon,
                                status === 'validating' && 'animate-spin'
                            )}
                        />
                        {/* Subtle ring animation for validating */}
                        {status === 'validating' && (
                            <span
                                className={clsx(
                                    'absolute inset-0 rounded-full',
                                    'animate-ping opacity-30',
                                    'bg-primary-400 dark:bg-primary-500'
                                )}
                                style={{ animationDuration: '1.5s' }}
                            />
                        )}
                    </span>

                    {/* Label text */}
                    {showLabel && (
                        <span
                            className={clsx(
                                sizeConfig.text,
                                'truncate max-w-[200px]'
                            )}
                        >
                            {getMessage()}
                        </span>
                    )}

                    {/* Success checkmark animation */}
                    {status === 'valid' && (
                        <span
                            className={clsx(
                                'absolute inset-0 rounded-full pointer-events-none',
                                'bg-emerald-400/20 dark:bg-emerald-400/10',
                                'animate-ping opacity-0'
                            )}
                            style={{
                                animation: 'ping 0.5s ease-out forwards',
                                animationIterationCount: 1,
                            }}
                        />
                    )}
                </div>
            )
        }
    )

DocumentValidationStatus.displayName = 'DocumentValidationStatus'

// Detailed status component with more information
interface DetailedValidationStatusProps extends DocumentValidationStatusProps {
    processingTime?: number
    qualityScore?: number
}

export const DetailedValidationStatus: React.FC<DetailedValidationStatusProps> =
    React.memo(
        ({
            status,
            processingTime,
            qualityScore,
            errorMessage,
            warningMessage,
            className,
        }) => {
            const { t } = useTranslation()
            const config = STATUS_CONFIG[status]
            const Icon = config.icon

            return (
                <div
                    className={clsx(
                        'rounded-xl border p-4',
                        'backdrop-blur-xs transition-all duration-300',
                        config.bgClass,
                        config.borderClass,
                        config.glowClass && `shadow-lg ${config.glowClass}`,
                        className
                    )}
                >
                    <div className="flex items-start gap-3">
                        {/* Icon container with ring effect */}
                        <div
                            className={clsx(
                                'relative shrink-0 rounded-full p-2.5',
                                'bg-white/50 dark:bg-slate-900/50',
                                'ring-2',
                                status === 'valid' &&
                                    'ring-emerald-300 dark:ring-emerald-700',
                                status === 'invalid' &&
                                    'ring-rose-300 dark:ring-rose-700',
                                status === 'warning' &&
                                    'ring-amber-300 dark:ring-amber-700',
                                status === 'validating' &&
                                    'ring-primary-300 dark:ring-primary-700',
                                status === 'idle' &&
                                    'ring-slate-300 dark:ring-slate-700'
                            )}
                        >
                            <Icon
                                className={clsx(
                                    'w-6 h-6',
                                    config.colorClass,
                                    status === 'validating' && 'animate-spin'
                                )}
                            />
                            {status === 'validating' && (
                                <span
                                    className={clsx(
                                        'absolute inset-0 rounded-full',
                                        'border-2 border-primary-400 dark:border-primary-500',
                                        'animate-pulse opacity-50'
                                    )}
                                />
                            )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                            <h4
                                className={clsx(
                                    'font-semibold text-sm',
                                    config.colorClass
                                )}
                            >
                                {status === 'idle' &&
                                    t(
                                        'documentValidation.status.idle',
                                        'Ready to validate'
                                    )}
                                {status === 'validating' &&
                                    t(
                                        'documentValidation.status.validating',
                                        'Analyzing document...'
                                    )}
                                {status === 'valid' &&
                                    t(
                                        'documentValidation.status.valid',
                                        'Document verified'
                                    )}
                                {status === 'invalid' &&
                                    t(
                                        'documentValidation.status.invalid',
                                        'Validation failed'
                                    )}
                                {status === 'warning' &&
                                    t(
                                        'documentValidation.status.warning',
                                        'Review required'
                                    )}
                            </h4>

                            {/* Error or warning message */}
                            {(errorMessage || warningMessage) && (
                                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                                    {errorMessage || warningMessage}
                                </p>
                            )}

                            {/* Meta info */}
                            <div className="mt-2 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                                {processingTime !== undefined && (
                                    <span className="flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-600" />
                                        {t(
                                            'documentValidation.processingTime',
                                            'Processed in {{time}}ms',
                                            { time: processingTime }
                                        )}
                                    </span>
                                )}
                                {qualityScore !== undefined && (
                                    <span className="flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-600" />
                                        {t(
                                            'documentValidation.qualityScore',
                                            'Quality: {{score}}%',
                                            { score: qualityScore }
                                        )}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )
        }
    )

DetailedValidationStatus.displayName = 'DetailedValidationStatus'
