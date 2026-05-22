import React, { useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    Download,
    X,
    Loader2,
    ZoomIn,
    ZoomOut,
    RotateCw,
    Maximize2,
    FileText,
    ExternalLink,
    ChevronDown,
    CheckCircle2,
    AlertTriangle,
    FileSearch,
    EyeOff,
    Pencil,
    AlertCircle,
    Sparkles,
    Scan,
    Focus,
    Sun,
    Contrast,
    Monitor,
} from 'lucide-react'
import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import type {
    ApiQualityAnalysis,
    ApiExtractedFields,
} from '@/services/documentService'
import { formatFileSize, getFileTypeIcon, downloadDocument } from './utils'

/**
 * CircularProgress - SVG-based circular progress indicator
 */
interface CircularProgressProps {
    value: number
    size?: number
    strokeWidth?: number
    className?: string
    showValue?: boolean
    colorClass?: string
}

const CircularProgress: React.FC<CircularProgressProps> = ({
    value,
    size = 80,
    strokeWidth = 6,
    className,
    showValue = true,
    colorClass,
}) => {
    const radius = (size - strokeWidth) / 2
    const circumference = radius * 2 * Math.PI
    const offset = circumference - (value / 100) * circumference

    const getStrokeColor = () => {
        if (colorClass) return colorClass
        if (value >= 70) return 'stroke-emerald-500'
        if (value >= 50) return 'stroke-amber-500'
        return 'stroke-rose-500'
    }

    const getTextColor = () => {
        if (value >= 70) return 'text-emerald-600 dark:text-emerald-400'
        if (value >= 50) return 'text-amber-600 dark:text-amber-400'
        return 'text-rose-600 dark:text-rose-400'
    }

    return (
        <div
            className={clsx(
                'relative inline-flex items-center justify-center',
                className
            )}
        >
            <svg width={size} height={size} className="transform -rotate-90">
                {/* Background circle */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    strokeWidth={strokeWidth}
                    className="stroke-slate-200 dark:stroke-slate-700"
                />
                {/* Progress circle */}
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    className={clsx(
                        getStrokeColor(),
                        'transition-all duration-700 ease-out'
                    )}
                />
            </svg>
            {showValue && (
                <div
                    className={clsx(
                        'absolute inset-0 flex items-center justify-center',
                        'font-bold tabular-nums',
                        getTextColor()
                    )}
                >
                    <span className="text-lg">{value}</span>
                </div>
            )}
        </div>
    )
}

/**
 * MiniProgressRing - Smaller progress indicator for metrics
 */
interface MiniProgressRingProps {
    value: number
    label: string
    icon: React.ReactNode
}

const MiniProgressRing: React.FC<MiniProgressRingProps> = ({
    value,
    label,
    icon,
}) => {
    const getColor = () => {
        if (value >= 70)
            return {
                ring: 'stroke-emerald-500',
                text: 'text-emerald-600 dark:text-emerald-400',
                bg: 'bg-emerald-50 dark:bg-emerald-900/20',
            }
        if (value >= 50)
            return {
                ring: 'stroke-amber-500',
                text: 'text-amber-600 dark:text-amber-400',
                bg: 'bg-amber-50 dark:bg-amber-900/20',
            }
        return {
            ring: 'stroke-rose-500',
            text: 'text-rose-600 dark:text-rose-400',
            bg: 'bg-rose-50 dark:bg-rose-900/20',
        }
    }

    const colors = getColor()
    const radius = 18
    const circumference = radius * 2 * Math.PI
    const offset = circumference - (value / 100) * circumference

    return (
        <div
            className={clsx(
                'relative p-3 rounded-xl',
                'bg-white/60 dark:bg-slate-800/60',
                'backdrop-blur-xs',
                'border border-slate-200/50 dark:border-slate-700/50',
                'transition-all duration-200 hover:scale-[1.02]'
            )}
        >
            <div className="flex items-center gap-3">
                <div className="relative">
                    <svg
                        width={44}
                        height={44}
                        className="transform -rotate-90"
                    >
                        <circle
                            cx={22}
                            cy={22}
                            r={radius}
                            fill="none"
                            strokeWidth={4}
                            className="stroke-slate-200 dark:stroke-slate-700"
                        />
                        <circle
                            cx={22}
                            cy={22}
                            r={radius}
                            fill="none"
                            strokeWidth={4}
                            strokeDasharray={circumference}
                            strokeDashoffset={offset}
                            strokeLinecap="round"
                            className={clsx(
                                colors.ring,
                                'transition-all duration-500'
                            )}
                        />
                    </svg>
                    <div
                        className={clsx(
                            'absolute inset-0 flex items-center justify-center',
                            colors.bg,
                            'rounded-full m-1'
                        )}
                    >
                        <span className="text-slate-600 dark:text-slate-400">
                            {icon}
                        </span>
                    </div>
                </div>
                <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                        {label}
                    </p>
                    <p
                        className={clsx(
                            'text-lg font-bold tabular-nums',
                            colors.text
                        )}
                    >
                        {value}%
                    </p>
                </div>
            </div>
        </div>
    )
}

/**
 * ValidationDetailsPanel - Shows quality analysis and extracted data details
 */
interface ValidationDetailsPanelProps {
    qualityAnalysis?: ApiQualityAnalysis | null
    extractedData?: ApiExtractedFields | null
    t: (key: string, fallback: string) => string
}

const ValidationDetailsPanel: React.FC<ValidationDetailsPanelProps> = ({
    qualityAnalysis,
    extractedData,
    t,
}) => {
    const [showQuality, setShowQuality] = useState(true)
    const [showFields, setShowFields] = useState(true)

    // Get status color and icon based on review status
    const getStatusInfo = (status?: string) => {
        switch (status) {
            case 'VERIFIED':
                return {
                    color: 'text-emerald-600 dark:text-emerald-400',
                    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
                    ringColor: 'ring-emerald-500/20',
                    icon: CheckCircle2,
                }
            case 'REJECTED':
                return {
                    color: 'text-rose-600 dark:text-rose-400',
                    bg: 'bg-rose-100 dark:bg-rose-900/30',
                    ringColor: 'ring-rose-500/20',
                    icon: X,
                }
            case 'NEEDS_REVIEW':
                return {
                    color: 'text-amber-600 dark:text-amber-400',
                    bg: 'bg-amber-100 dark:bg-amber-900/30',
                    ringColor: 'ring-amber-500/20',
                    icon: AlertTriangle,
                }
            default:
                return {
                    color: 'text-slate-600 dark:text-slate-400',
                    bg: 'bg-slate-100 dark:bg-slate-700',
                    ringColor: 'ring-slate-500/20',
                    icon: AlertCircle,
                }
        }
    }

    // Get confidence color
    const getConfidenceColor = (confidence: number) => {
        if (confidence >= 90) return 'text-emerald-600 dark:text-emerald-400'
        if (confidence >= 70) return 'text-primary-600 dark:text-primary-400'
        if (confidence >= 50) return 'text-amber-600 dark:text-amber-400'
        return 'text-rose-600 dark:text-rose-400'
    }

    const getConfidenceBg = (confidence: number) => {
        if (confidence >= 90) return 'bg-emerald-500'
        if (confidence >= 70) return 'bg-primary-500'
        if (confidence >= 50) return 'bg-amber-500'
        return 'bg-rose-500'
    }

    const statusInfo = getStatusInfo(extractedData?.reviewStatus)
    const StatusIcon = statusInfo.icon

    return (
        <div className="relative">
            {/* Subtle pattern background */}
            <div className="absolute inset-0 opacity-[0.02] dark:opacity-[0.05] pointer-events-none">
                <svg
                    className="w-full h-full"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <defs>
                        <pattern
                            id="validation-grid"
                            width="20"
                            height="20"
                            patternUnits="userSpaceOnUse"
                        >
                            <circle cx="1" cy="1" r="1" fill="currentColor" />
                        </pattern>
                    </defs>
                    <rect
                        width="100%"
                        height="100%"
                        fill="url(#validation-grid)"
                    />
                </svg>
            </div>

            <div className="relative border-t border-slate-200/80 dark:border-slate-700/80">
                {/* Quality Analysis Section */}
                {qualityAnalysis && (
                    <div className="border-b border-slate-200/60 dark:border-slate-700/60">
                        <button
                            type="button"
                            onClick={() => setShowQuality(!showQuality)}
                            className={clsx(
                                'w-full flex items-center justify-between p-4 sm:p-5',
                                'hover:bg-slate-50/50 dark:hover:bg-slate-800/30',
                                'transition-all duration-200'
                            )}
                        >
                            <div className="flex items-center gap-4">
                                {/* Animated Score Ring */}
                                <CircularProgress
                                    value={qualityAnalysis.score}
                                    size={56}
                                    strokeWidth={5}
                                />
                                <div className="text-left">
                                    <div className="flex items-center gap-2">
                                        <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                            {t(
                                                'documents.qualityAnalysis',
                                                'Quality Analysis'
                                            )}
                                        </h4>
                                        <Sparkles className="w-3.5 h-3.5 text-secondary-500" />
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {t(
                                            'documents.imageQualityMetrics',
                                            'Image quality metrics & document detection'
                                        )}
                                    </p>
                                </div>
                            </div>
                            <div
                                className={clsx(
                                    'p-2 rounded-lg transition-all duration-200',
                                    'bg-slate-100 dark:bg-slate-800',
                                    showQuality && 'rotate-180'
                                )}
                            >
                                <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            </div>
                        </button>

                        <div
                            className={clsx(
                                'overflow-hidden transition-all duration-300 ease-out',
                                showQuality
                                    ? 'max-h-[600px] opacity-100'
                                    : 'max-h-0 opacity-0'
                            )}
                        >
                            <div className="px-4 sm:px-5 pb-5 space-y-4">
                                {/* Metrics Grid with Mini Rings */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <MiniProgressRing
                                        value={
                                            qualityAnalysis.metrics.sharpness
                                        }
                                        label={t(
                                            'documents.sharpness',
                                            'Sharpness'
                                        )}
                                        icon={<Focus className="w-4 h-4" />}
                                    />
                                    <MiniProgressRing
                                        value={
                                            qualityAnalysis.metrics.brightness
                                        }
                                        label={t(
                                            'documents.brightness',
                                            'Brightness'
                                        )}
                                        icon={<Sun className="w-4 h-4" />}
                                    />
                                    <MiniProgressRing
                                        value={qualityAnalysis.metrics.contrast}
                                        label={t(
                                            'documents.contrast',
                                            'Contrast'
                                        )}
                                        icon={<Contrast className="w-4 h-4" />}
                                    />
                                </div>

                                {/* Resolution & Detection Cards */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {/* Resolution Card */}
                                    <div
                                        className={clsx(
                                            'p-4 rounded-xl',
                                            'bg-linear-to-br from-slate-50 to-slate-100/50',
                                            'dark:from-slate-800/80 dark:to-slate-800/40',
                                            'border border-slate-200/60 dark:border-slate-700/60'
                                        )}
                                    >
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="p-2 rounded-lg bg-primary-100 dark:bg-slate-700">
                                                <Monitor className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                            </div>
                                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'documents.resolution',
                                                    'Resolution'
                                                )}
                                            </p>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <p className="text-base font-semibold text-slate-800 dark:text-slate-100 font-mono">
                                                {
                                                    qualityAnalysis.resolution
                                                        .width
                                                }{' '}
                                                ×{' '}
                                                {
                                                    qualityAnalysis.resolution
                                                        .height
                                                }
                                            </p>
                                            <span
                                                className={clsx(
                                                    'px-2.5 py-1 rounded-full text-xs font-medium',
                                                    qualityAnalysis.resolution
                                                        .level === 'High'
                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                                                        : qualityAnalysis
                                                                .resolution
                                                                .level ===
                                                            'Medium'
                                                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
                                                          : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400'
                                                )}
                                            >
                                                {
                                                    qualityAnalysis.resolution
                                                        .level
                                                }
                                            </span>
                                        </div>
                                    </div>

                                    {/* Detection Card */}
                                    <div
                                        className={clsx(
                                            'p-4 rounded-xl',
                                            'bg-linear-to-br from-slate-50 to-slate-100/50',
                                            'dark:from-slate-800/80 dark:to-slate-800/40',
                                            'border border-slate-200/60 dark:border-slate-700/60'
                                        )}
                                    >
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="p-2 rounded-lg bg-secondary-100 dark:bg-slate-700">
                                                <Scan className="w-4 h-4 text-secondary-600 dark:text-secondary-400" />
                                            </div>
                                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'documents.documentDetection',
                                                    'Detection'
                                                )}
                                            </p>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
                                                {qualityAnalysis.detection.type}
                                            </p>
                                            <span
                                                className={clsx(
                                                    'px-2.5 py-1 rounded-full text-xs font-bold tabular-nums',
                                                    getConfidenceColor(
                                                        qualityAnalysis
                                                            .detection
                                                            .confidence
                                                    )
                                                )}
                                            >
                                                {
                                                    qualityAnalysis.detection
                                                        .confidence
                                                }
                                                %
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Issues */}
                                {qualityAnalysis.issues &&
                                    qualityAnalysis.issues.length > 0 && (
                                        <div
                                            className={clsx(
                                                'p-4 rounded-xl',
                                                'bg-amber-50/80 dark:bg-amber-900/10',
                                                'border border-amber-200/60 dark:border-amber-800/40'
                                            )}
                                        >
                                            <div className="flex items-center gap-2 mb-3">
                                                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                                                    {t(
                                                        'documents.issues',
                                                        'Issues'
                                                    )}{' '}
                                                    (
                                                    {
                                                        qualityAnalysis.issues
                                                            .length
                                                    }
                                                    )
                                                </p>
                                            </div>
                                            <div className="space-y-2">
                                                {qualityAnalysis.issues.map(
                                                    (issue, idx) => (
                                                        <div
                                                            key={idx}
                                                            className={clsx(
                                                                'flex items-center justify-between px-3 py-2 rounded-lg text-sm',
                                                                'bg-white/60 dark:bg-slate-800/60'
                                                            )}
                                                        >
                                                            <span className="text-amber-800 dark:text-amber-200">
                                                                {issue.message}
                                                            </span>
                                                            <code className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 font-mono">
                                                                {issue.code}
                                                            </code>
                                                        </div>
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Extracted Data Section */}
                {extractedData &&
                    extractedData.fields &&
                    extractedData.fields.length > 0 && (
                        <div>
                            <button
                                type="button"
                                onClick={() => setShowFields(!showFields)}
                                className={clsx(
                                    'w-full flex items-center justify-between p-4 sm:p-5',
                                    'hover:bg-slate-50/50 dark:hover:bg-slate-800/30',
                                    'transition-all duration-200'
                                )}
                            >
                                <div className="flex items-center gap-4">
                                    {/* Status indicator */}
                                    <div
                                        className={clsx(
                                            'w-14 h-14 rounded-xl flex items-center justify-center',
                                            'ring-4',
                                            statusInfo.bg,
                                            statusInfo.ringColor
                                        )}
                                    >
                                        <FileSearch
                                            className={clsx(
                                                'w-6 h-6',
                                                statusInfo.color
                                            )}
                                        />
                                    </div>
                                    <div className="text-left">
                                        <div className="flex items-center gap-2">
                                            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                {t(
                                                    'documents.extractedData',
                                                    'Extracted Data'
                                                )}
                                            </h4>
                                            {/* Status badge */}
                                            <span
                                                className={clsx(
                                                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide',
                                                    statusInfo.bg,
                                                    statusInfo.color
                                                )}
                                            >
                                                <StatusIcon className="w-3 h-3" />
                                                {extractedData.reviewStatus}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            {extractedData.fieldsCount}{' '}
                                            {t('documents.fields', 'fields')} •{' '}
                                            {t(
                                                'documents.avgConfidence',
                                                'Avg'
                                            )}
                                            : {extractedData.avgConfidence}%
                                        </p>
                                    </div>
                                </div>
                                <div
                                    className={clsx(
                                        'p-2 rounded-lg transition-all duration-200',
                                        'bg-slate-100 dark:bg-slate-800',
                                        showFields && 'rotate-180'
                                    )}
                                >
                                    <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                </div>
                            </button>

                            <div
                                className={clsx(
                                    'overflow-hidden transition-all duration-300 ease-out',
                                    showFields
                                        ? 'max-h-[800px] opacity-100'
                                        : 'max-h-0 opacity-0'
                                )}
                            >
                                <div className="px-4 sm:px-5 pb-5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {extractedData.fields.map(
                                            (field, idx) => (
                                                <div
                                                    key={idx}
                                                    className={clsx(
                                                        'group relative p-4 rounded-xl',
                                                        'bg-linear-to-br from-white to-slate-50',
                                                        'dark:from-slate-800/80 dark:to-slate-800/40',
                                                        'border border-slate-200/60 dark:border-slate-700/60',
                                                        'hover:border-primary-300 dark:hover:border-primary-700',
                                                        'hover:shadow-lg hover:shadow-primary-500-5',
                                                        'transition-all duration-200'
                                                    )}
                                                    style={{
                                                        animationDelay: `${idx * 50}ms`,
                                                    }}
                                                >
                                                    {/* Field Header */}
                                                    <div className="flex items-center justify-between mb-2">
                                                        <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                            {field.key.replace(
                                                                /_/g,
                                                                ' '
                                                            )}
                                                        </p>
                                                        <div className="flex items-center gap-1.5">
                                                            {/* Masked indicator */}
                                                            {field.masked && (
                                                                <span
                                                                    className={clsx(
                                                                        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-medium',
                                                                        'bg-primary-100 text-primary-700 dark:bg-slate-700 dark:text-primary-400'
                                                                    )}
                                                                >
                                                                    <EyeOff className="w-2.5 h-2.5" />
                                                                    {t(
                                                                        'documents.masked',
                                                                        'Masked'
                                                                    )}
                                                                </span>
                                                            )}
                                                            {/* Edited indicator */}
                                                            {field.edited && (
                                                                <span
                                                                    className={clsx(
                                                                        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-medium',
                                                                        'bg-secondary-100 text-secondary-700 dark:bg-slate-700 dark:text-secondary-400'
                                                                    )}
                                                                >
                                                                    <Pencil className="w-2.5 h-2.5" />
                                                                    {t(
                                                                        'documents.edited',
                                                                        'Edited'
                                                                    )}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Field Value */}
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 break-words">
                                                                {field.value}
                                                            </p>
                                                            {field.edited &&
                                                                field.originalValue && (
                                                                    <p className="text-xs text-slate-400 line-through mt-0.5">
                                                                        {
                                                                            field.originalValue
                                                                        }
                                                                    </p>
                                                                )}
                                                        </div>

                                                        {/* Confidence Ring */}
                                                        <div className="shrink-0">
                                                            <div className="relative w-10 h-10">
                                                                <svg className="w-10 h-10 transform -rotate-90">
                                                                    <circle
                                                                        cx={20}
                                                                        cy={20}
                                                                        r={16}
                                                                        fill="none"
                                                                        strokeWidth={
                                                                            3
                                                                        }
                                                                        className="stroke-slate-200 dark:stroke-slate-700"
                                                                    />
                                                                    <circle
                                                                        cx={20}
                                                                        cy={20}
                                                                        r={16}
                                                                        fill="none"
                                                                        strokeWidth={
                                                                            3
                                                                        }
                                                                        strokeDasharray={
                                                                            100.53
                                                                        }
                                                                        strokeDashoffset={
                                                                            100.53 -
                                                                            (field.confidence /
                                                                                100) *
                                                                                100.53
                                                                        }
                                                                        strokeLinecap="round"
                                                                        className={clsx(
                                                                            getConfidenceBg(
                                                                                field.confidence
                                                                            ),
                                                                            'transition-all duration-500'
                                                                        )}
                                                                        style={{
                                                                            stroke: 'currentColor',
                                                                        }}
                                                                    />
                                                                </svg>
                                                                <span
                                                                    className={clsx(
                                                                        'absolute inset-0 flex items-center justify-center text-[10px] font-bold',
                                                                        getConfidenceColor(
                                                                            field.confidence
                                                                        )
                                                                    )}
                                                                >
                                                                    {
                                                                        field.confidence
                                                                    }
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
            </div>
        </div>
    )
}

interface DocumentViewerModalProps {
    document: UploadedDocument
    onClose: () => void
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> =
    React.memo(({ document, onClose }) => {
        const { t } = useTranslation()
        const [imageError, setImageError] = useState(false)
        const [loading, setLoading] = useState(true)
        const [zoom, setZoom] = useState(1)
        const [rotation, setRotation] = useState(0)

        const isImage = document.type?.startsWith('image/')
        const isPdf = document.type === 'application/pdf'

        // Get preview URL
        const getPreviewSrc = useCallback(() => {
            if (document.previewUrl) return document.previewUrl
            if (document.file && document.file instanceof File) {
                return URL.createObjectURL(document.file)
            }
            return null
        }, [document.previewUrl, document.file])

        const previewSrc = getPreviewSrc()

        const [isDownloading, setIsDownloading] = useState(false)

        const handleDownload = async () => {
            setIsDownloading(true)
            try {
                await downloadDocument(document, t)
            } finally {
                setIsDownloading(false)
            }
        }

        /**
         * Open document in new tab - useful when preview doesn't work due to CORS
         */
        const handleOpenInNewTab = () => {
            const url = previewSrc || document.previewUrl
            if (url) {
                window.open(url, '_blank', 'noopener,noreferrer')
            }
        }

        const handleZoomIn = () => setZoom((z) => Math.min(z + 0.25, 3))
        const handleZoomOut = () => setZoom((z) => Math.max(z - 0.25, 0.5))
        const handleRotate = () => setRotation((r) => (r + 90) % 360)
        const handleResetView = () => {
            setZoom(1)
            setRotation(0)
        }

        const canShowImage = isImage && previewSrc && !imageError
        const canShowPdf = isPdf && previewSrc
        const showFallback = !canShowImage && !canShowPdf

        const hasValidationData =
            document.metadata?.qualityAnalysis ||
            document.metadata?.extractedData

        return createPortal(
            <div
                className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 dark:bg-black/80 p-4 backdrop-blur-xs"
                onClick={onClose}
            >
                <div
                    className={clsx(
                        'relative bg-white dark:bg-slate-800 rounded-2xl max-w-5xl w-full',
                        'shadow-2xl dark:shadow-black/50',
                        'border border-slate-200/50 dark:border-slate-700/50',
                        'animate-fade-in',
                        'max-h-[90vh] flex flex-col'
                    )}
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div
                        className={clsx(
                            'flex items-center justify-between p-4 sm:p-5',
                            'border-b border-slate-200 dark:border-slate-700',
                            'bg-linear-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-750'
                        )}
                    >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                                className={clsx(
                                    'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
                                    'bg-linear-to-br from-primary-100 to-primary-50',
                                    'dark:bg-slate-700'
                                )}
                            >
                                {getFileTypeIcon(document.type, 'w-5 h-5')}
                            </div>
                            <div className="min-w-0">
                                <h3 className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                                    {document.name}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {document.size
                                        ? formatFileSize(document.size)
                                        : null}
                                </p>
                            </div>
                        </div>

                        {/* Controls */}
                        <div className="flex items-center gap-1 sm:gap-2">
                            {canShowImage && (
                                <>
                                    <button
                                        type="button"
                                        onClick={handleZoomOut}
                                        className={clsx(
                                            'p-2 rounded-lg transition-all duration-200',
                                            'text-slate-600 dark:text-slate-400',
                                            'hover:bg-slate-100 dark:hover:bg-slate-700',
                                            'hover:text-slate-900 dark:hover:text-slate-200'
                                        )}
                                        title={t(
                                            'documents.zoomOut',
                                            'Zoom out'
                                        )}
                                    >
                                        <ZoomOut className="w-4 h-4 sm:w-5 sm:h-5" />
                                    </button>
                                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400 min-w-[3rem] text-center hidden sm:block">
                                        {Math.round(zoom * 100)}%
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleZoomIn}
                                        className={clsx(
                                            'p-2 rounded-lg transition-all duration-200',
                                            'text-slate-600 dark:text-slate-400',
                                            'hover:bg-slate-100 dark:hover:bg-slate-700',
                                            'hover:text-slate-900 dark:hover:text-slate-200'
                                        )}
                                        title={t('documents.zoomIn', 'Zoom in')}
                                    >
                                        <ZoomIn className="w-4 h-4 sm:w-5 sm:h-5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleRotate}
                                        className={clsx(
                                            'p-2 rounded-lg transition-all duration-200',
                                            'text-slate-600 dark:text-slate-400',
                                            'hover:bg-slate-100 dark:hover:bg-slate-700',
                                            'hover:text-slate-900 dark:hover:text-slate-200'
                                        )}
                                        title={t('documents.rotate', 'Rotate')}
                                    >
                                        <RotateCw className="w-4 h-4 sm:w-5 sm:h-5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleResetView}
                                        className={clsx(
                                            'p-2 rounded-lg transition-all duration-200',
                                            'text-slate-600 dark:text-slate-400',
                                            'hover:bg-slate-100 dark:hover:bg-slate-700',
                                            'hover:text-slate-900 dark:hover:text-slate-200'
                                        )}
                                        title={t(
                                            'documents.resetView',
                                            'Reset view'
                                        )}
                                    >
                                        <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />
                                    </button>
                                    <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block" />
                                </>
                            )}
                            {/* Only show header download/open buttons when preview is visible (not fallback) */}
                            {!showFallback && (
                                <>
                                    <button
                                        type="button"
                                        onClick={handleDownload}
                                        disabled={isDownloading}
                                        className={clsx(
                                            'p-2 rounded-lg transition-all duration-200',
                                            'text-emerald-600 dark:text-emerald-400',
                                            'hover:bg-emerald-100 dark:hover:bg-emerald-900',
                                            'disabled:opacity-50 disabled:cursor-not-allowed'
                                        )}
                                        title={t('common.download', 'Download')}
                                    >
                                        {isDownloading ? (
                                            <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                                        ) : (
                                            <Download className="w-4 h-4 sm:w-5 sm:h-5" />
                                        )}
                                    </button>
                                    {/* Open in new tab button for server documents */}
                                    {document.metadata?.isServerDocument &&
                                        previewSrc && (
                                            <button
                                                type="button"
                                                onClick={handleOpenInNewTab}
                                                className={clsx(
                                                    'p-2 rounded-lg transition-all duration-200',
                                                    'text-primary-600 dark:text-primary-400',
                                                    'hover:bg-primary-100 dark:hover:bg-primary-900'
                                                )}
                                                title={t(
                                                    'documents.openInNewTab',
                                                    'Open in new tab'
                                                )}
                                            >
                                                <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5" />
                                            </button>
                                        )}
                                </>
                            )}
                            <button
                                type="button"
                                onClick={onClose}
                                className={clsx(
                                    'p-2 rounded-lg transition-all duration-200',
                                    'text-slate-600 dark:text-slate-400',
                                    'hover:bg-slate-100 dark:hover:bg-slate-700',
                                    'hover:text-slate-900 dark:hover:text-slate-200'
                                )}
                                title={t('common.close', 'Close')}
                            >
                                <X className="w-4 h-4 sm:w-5 sm:h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Scrollable Body */}
                    <div className="flex-1 overflow-y-auto">
                        {/* Content */}
                        <div
                            className={clsx(
                                'p-4 sm:p-6',
                                'flex items-center justify-center',
                                'bg-linear-to-br from-slate-100 to-slate-50',
                                'dark:from-slate-900 dark:to-slate-800',
                                'min-h-[300px] relative'
                            )}
                        >
                            {/* Loading indicator */}
                            {loading && canShowImage && (
                                <div className="absolute inset-0 flex items-center justify-center bg-slate-100/80 dark:bg-slate-900">
                                    <div className="flex flex-col items-center gap-3">
                                        <Loader2 className="w-10 h-10 text-primary-500 animate-spin" />
                                        <p className="text-sm text-slate-600 dark:text-slate-400">
                                            {t(
                                                'documents.loadingPreview',
                                                'Loading preview...'
                                            )}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Image preview */}
                            {canShowImage && (
                                <div className="overflow-hidden rounded-lg">
                                    <img
                                        src={previewSrc}
                                        alt={document.name}
                                        className={clsx(
                                            'max-w-full max-h-[65vh] object-contain rounded-lg',
                                            'transition-all duration-300 ease-out',
                                            'shadow-lg'
                                        )}
                                        style={{
                                            transform: `scale(${zoom}) rotate(${rotation}deg)`,
                                        }}
                                        onLoad={() => setLoading(false)}
                                        onError={() => {
                                            setImageError(true)
                                            setLoading(false)
                                        }}
                                    />
                                </div>
                            )}

                            {/* PDF preview */}
                            {canShowPdf && (
                                <iframe
                                    src={previewSrc}
                                    className="w-full h-[65vh] rounded-lg shadow-lg border border-slate-200 dark:border-slate-700"
                                    title={document.name}
                                    onLoad={() => setLoading(false)}
                                />
                            )}

                            {/* Fallback for unsupported types or errors */}
                            {showFallback && (
                                <div
                                    className={clsx(
                                        'text-center py-16 px-8 rounded-2xl',
                                        'bg-white dark:bg-slate-800',
                                        'border border-slate-200 dark:border-slate-700'
                                    )}
                                >
                                    <div
                                        className={clsx(
                                            'w-20 h-20 rounded-2xl mx-auto mb-6 flex items-center justify-center',
                                            'bg-linear-to-br from-slate-100 to-slate-200',
                                            'dark:from-slate-700 dark:to-slate-600'
                                        )}
                                    >
                                        <FileText className="w-10 h-10 text-slate-400 dark:text-slate-500" />
                                    </div>
                                    <p className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
                                        {imageError
                                            ? t(
                                                  'documents.failedToLoad',
                                                  'Failed to load preview'
                                              )
                                            : t(
                                                  'documents.previewNotAvailable',
                                                  'Preview not available'
                                              )}
                                    </p>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                                        {document.name}
                                    </p>
                                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                        <button
                                            type="button"
                                            onClick={handleDownload}
                                            disabled={isDownloading}
                                            className={clsx(
                                                'inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg',
                                                'bg-linear-to-r from-primary-600 to-primary-700',
                                                'hover:from-primary-700 hover:to-primary-800',
                                                'text-white font-medium text-sm',
                                                'shadow-lg shadow-primary-500-25',
                                                'transition-all duration-200',
                                                'hover:scale-105 active:scale-95',
                                                'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100'
                                            )}
                                        >
                                            {isDownloading ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                <Download className="w-4 h-4" />
                                            )}
                                            {isDownloading
                                                ? t(
                                                      'documents.downloading',
                                                      'Downloading...'
                                                  )
                                                : t(
                                                      'documents.downloadFile',
                                                      'Download File'
                                                  )}
                                        </button>
                                        {document.metadata?.isServerDocument &&
                                            previewSrc && (
                                                <button
                                                    type="button"
                                                    onClick={handleOpenInNewTab}
                                                    className={clsx(
                                                        'inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg',
                                                        'bg-slate-100 dark:bg-slate-700',
                                                        'hover:bg-slate-200 dark:hover:bg-slate-600',
                                                        'text-slate-700 dark:text-slate-300 font-medium text-sm',
                                                        'transition-all duration-200',
                                                        'hover:scale-105 active:scale-95'
                                                    )}
                                                >
                                                    <ExternalLink className="w-4 h-4" />
                                                    {t(
                                                        'documents.openInNewTab',
                                                        'Open in New Tab'
                                                    )}
                                                </button>
                                            )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Validation Details Panel - Only show if validation data exists */}
                        {hasValidationData && (
                            <ValidationDetailsPanel
                                qualityAnalysis={
                                    document.metadata?.qualityAnalysis
                                }
                                extractedData={document.metadata?.extractedData}
                                t={t}
                            />
                        )}
                    </div>
                </div>
            </div>,
            window.document.body
        )
    })

DocumentViewerModal.displayName = 'DocumentViewerModal'
