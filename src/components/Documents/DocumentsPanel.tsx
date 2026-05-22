/**
 * DocumentsPanel - Premium document display component
 *
 * Design: Refined luxury fintech with glassmorphism and sophisticated micro-interactions
 * Features: Animated cards, shimmer skeletons, premium stats header, smooth transitions
 */
import React, { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    FileText,
    Loader2,
    FolderOpen,
    AlertCircle,
    RefreshCw,
    ChevronDown,
    Files,
    FileCheck,
    FileClock,
    Sparkles,
} from 'lucide-react'
import {
    useSavedDocuments,
    type SavedDocumentItem,
    type GetDocsPathOptions,
} from '@/services/documentService'
import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import {
    DocumentItem,
    DocumentViewerModal,
    downloadDocument,
} from '@/pages/NewBusiness/Shared/components/documents'
import { Button } from '@/components/ui/Button'
import { DataEmptyState } from '@/components/ui/DataEmptyState'

/**
 * Document types that are system-generated (PDFs, schedules, etc.)
 * Everything else is treated as user-submitted.
 */
const SYSTEM_GENERATED_DOCTYPES = new Set([
    'QUOTATION',
    'PROPOSAL',
    'POLICY_DOC',
    'POLICY',
    'ENDORSEMENT',
    'CLAIM_DOC',
    'RECEIPT',
    'SCHEDULE',
    'CERTIFICATE',
    'RENEWAL',
    'DEBIT_NOTE',
    'CREDIT_NOTE',
    'INVOICE',
])

/** Filter category for documents */
export type DocumentCategory = 'all' | 'user' | 'system'

export interface DocumentsPanelProps {
    /** Reference ID key (e.g., 'quotationid', 'proposalid') */
    referenceIdKey: 'quotationid' | 'proposalid' | string
    /** Reference ID value (e.g., 'Q000000004266') */
    referenceIdValue: string | undefined
    /** Journey types for filtering */
    journeyApplicable?: string[]
    /** Product configuration options for GetDocsPath API */
    productConfig?: GetDocsPathOptions
    /** Filter by document category */
    category?: DocumentCategory
    /** Show compact layout */
    compact?: boolean
    /** Custom class name */
    className?: string
    /** Show loading skeleton while fetching */
    showSkeleton?: boolean
    /** Collapsible groups */
    collapsible?: boolean
    /** Default expanded state for groups */
    defaultExpanded?: boolean
}

/**
 * Map SavedDocumentItem to UploadedDocument format for DocumentItem component
 */
const mapToUploadedDocument = (doc: SavedDocumentItem): UploadedDocument => ({
    id: String(doc.docid),
    name: doc.docname,
    type:
        doc.extension?.replace('.', 'application/') ||
        'application/octet-stream',
    size: 0, // Size not available from API
    previewUrl: doc.docpath,
    file: null as unknown as File, // Server document - no local file
    uploadedAt: new Date(doc.addeddate),
    status: doc.filestatus === 'NOTFOUND' ? 'error' : 'success',
    metadata: {
        isServerDocument: true,
        docid: doc.docid,
        subtype: doc.shortname,
        subtypeDisplay: doc.subtypedisplay,
        doctype: doc.type,
        qualityScore: doc.qualityanalysis?.score,
        isValidated: doc.isocrchecked,
        fileStatus: doc.filestatus, // AVAILABLE or NOTFOUND
        qualityAnalysis: doc.qualityanalysis || undefined,
        extractedData: doc.extractedfields || undefined,
    },
})

/**
 * Group documents by doctype
 */
interface DocumentGroup {
    doctype: string
    label: string
    documents: UploadedDocument[]
}

const groupDocuments = (docs: SavedDocumentItem[]): DocumentGroup[] => {
    const groups: Record<string, { label: string; docs: UploadedDocument[] }> =
        {}

    docs.forEach((doc) => {
        const doctype = doc.type || 'OTHER'
        if (!groups[doctype]) {
            const formattedLabel = doctype
                .replace(/_/g, ' ')
                .toLowerCase()
                .replace(/\b\w/g, (c) => c.toUpperCase())
            groups[doctype] = { label: formattedLabel, docs: [] }
        }
        groups[doctype].docs.push(mapToUploadedDocument(doc))
    })

    return Object.entries(groups).map(([doctype, { label, docs }]) => ({
        doctype,
        label,
        documents: docs,
    }))
}

/**
 * Premium shimmer loading skeleton
 */
const DocumentsSkeleton: React.FC<{ count?: number }> = ({ count = 3 }) => (
    <div className="space-y-4">
        {/* Header skeleton */}
        <div
            className={clsx(
                'relative overflow-hidden rounded-2xl p-5',
                'bg-linear-to-br from-slate-100 via-slate-50 to-slate-100',
                'dark:from-slate-800 dark:via-slate-800/80 dark:to-slate-800'
            )}
        >
            <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-700 skeleton-shimmer" />
                <div className="flex-1 space-y-2">
                    <div className="h-5 w-40 bg-slate-200 dark:bg-slate-700 rounded-lg skeleton-shimmer" />
                    <div className="h-3 w-24 bg-slate-200 dark:bg-slate-700 rounded skeleton-shimmer" />
                </div>
            </div>
            {/* Shimmer overlay */}
            <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-linear-to-r from-transparent via-white/20 to-transparent dark:via-white/5" />
        </div>

        {/* Card skeletons */}
        {Array.from({ length: count }).map((_, i) => (
            <div
                key={i}
                className={clsx(
                    'relative overflow-hidden rounded-xl p-4',
                    'bg-white dark:bg-slate-800/50',
                    'border border-slate-200/60 dark:border-slate-700/60'
                )}
                style={{ animationDelay: `${i * 150}ms` }}
            >
                <div className="flex items-center gap-4">
                    <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-700 skeleton-shimmer" />
                    <div className="flex-1 space-y-2">
                        <div className="h-4 w-48 bg-slate-100 dark:bg-slate-700 rounded skeleton-shimmer" />
                        <div className="h-3 w-32 bg-slate-100 dark:bg-slate-700 rounded skeleton-shimmer" />
                    </div>
                    <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 skeleton-shimmer" />
                </div>
                {/* Shimmer overlay */}
                <div
                    className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-linear-to-r from-transparent via-white/40 to-transparent dark:via-white/5"
                    style={{ animationDelay: `${i * 200}ms` }}
                />
            </div>
        ))}
    </div>
)

/**
 * Documents empty state — uses shared DataEmptyState
 */
const DocumentsEmptyState: React.FC = () => {
    const { t } = useTranslation()
    return (
        <DataEmptyState
            icon={FolderOpen}
            title={t('documents.noDocuments', 'No Documents')}
            message={t(
                'documents.noDocumentsUploaded',
                'No documents have been uploaded yet'
            )}
        />
    )
}

/**
 * Premium error state with decorative elements
 */
const ErrorState: React.FC<{ onRetry?: () => void }> = ({ onRetry }) => {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'relative overflow-hidden',
                'flex flex-col items-center justify-center py-16 px-8',
                'bg-linear-to-br from-rose-50 via-white to-rose-50/50',
                'dark:from-rose-900/10 dark:via-slate-800 dark:to-rose-900/5',
                'rounded-2xl',
                'border border-dashed border-rose-200/60 dark:border-rose-800/40',
                'animate-fade-in'
            )}
        >
            {/* Decorative background pattern */}
            <div className="absolute inset-0 opacity-[0.02] pointer-events-none">
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            'radial-gradient(circle at 2px 2px, #f43f5e 1px, transparent 0)',
                        backgroundSize: '20px 20px',
                    }}
                />
            </div>

            {/* Icon container */}
            <div className="relative mb-6">
                <div className="absolute inset-0 w-20 h-20 rounded-2xl bg-rose-300/30 dark:bg-rose-800/20 blur-lg transform scale-110" />
                <div
                    className={clsx(
                        'relative w-20 h-20 rounded-2xl flex items-center justify-center',
                        'bg-linear-to-br from-rose-100 to-white',
                        'dark:from-rose-900/30 dark:to-slate-800',
                        'border border-rose-200/60 dark:border-rose-800/40',
                        'shadow-lg shadow-rose-200/50 dark:shadow-rose-900/30'
                    )}
                >
                    <AlertCircle className="w-9 h-9 text-rose-500 dark:text-rose-400" />
                </div>
            </div>

            <h3 className="text-lg font-semibold text-rose-800 dark:text-rose-300 mb-2 font-display">
                {t('documents.loadError', 'Failed to Load Documents')}
            </h3>
            <p className="text-sm text-rose-600 dark:text-rose-400 text-center max-w-sm mb-6 leading-relaxed">
                {t(
                    'documents.loadErrorDesc',
                    'There was a problem loading the documents. Please try again.'
                )}
            </p>

            {onRetry && (
                <Button
                    variant="danger"
                    onClick={onRetry}
                    icon={
                        <RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
                    }
                    className={clsx(
                        'group rounded-xl',
                        'bg-linear-to-r from-rose-500 to-rose-600',
                        'shadow-lg shadow-rose-500/25',
                        'hover:shadow-xl hover:shadow-rose-500/30 hover:-translate-y-0.5',
                        'active:translate-y-0'
                    )}
                >
                    {t('common.retry', 'Retry')}
                </Button>
            )}
        </div>
    )
}

/**
 * Stats badge component for header
 */
interface StatBadgeProps {
    icon: React.ReactNode
    label: string
    value: number
    colorClass: string
}

const StatBadge: React.FC<StatBadgeProps> = ({
    icon,
    label,
    value,
    colorClass,
}) => (
    <div
        className={clsx(
            'flex items-center gap-2.5 px-3 py-2 rounded-xl',
            'bg-white/60 dark:bg-slate-800/60',
            'backdrop-blur-xs',
            'border border-slate-200/40 dark:border-slate-700/40',
            'transition-all duration-200',
            'hover:scale-[1.02] hover:shadow-md'
        )}
    >
        <div
            className={clsx(
                'w-8 h-8 rounded-lg flex items-center justify-center',
                colorClass
            )}
        >
            {icon}
        </div>
        <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-none mb-0.5">
                {label}
            </p>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {value}
            </p>
        </div>
    </div>
)

/**
 * Document group with glassmorphism and smooth animations
 */
interface DocumentGroupSectionProps {
    group: DocumentGroup
    collapsible: boolean
    defaultExpanded: boolean
    onView: (doc: UploadedDocument) => void
    onDownload: (doc: UploadedDocument) => void
    index: number
}

const DocumentGroupSection: React.FC<DocumentGroupSectionProps> = ({
    group,
    collapsible,
    defaultExpanded,
    onView,
    onDownload,
    index,
}) => {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(defaultExpanded)

    const toggleExpanded = () => {
        if (collapsible) {
            setIsExpanded(!isExpanded)
        }
    }

    // Get icon color based on doctype
    const getIconStyle = (doctype: string) => {
        const typeColors: Record<string, { bg: string; icon: string }> = {
            ID_PROOF: { bg: 'from-blue-500 to-blue-600', icon: 'text-white' },
            ADDRESS_PROOF: {
                bg: 'from-emerald-500 to-emerald-600',
                icon: 'text-white',
            },
            QUOTATION: { bg: 'from-cyan-500 to-cyan-600', icon: 'text-white' },
            INCOME_PROOF: {
                bg: 'from-orange-500 to-orange-600',
                icon: 'text-white',
            },
            POLICY_DOC: {
                bg: 'from-primary-500 to-primary-600',
                icon: 'text-white',
            },
            CLAIM_DOC: {
                bg: 'from-amber-500 to-amber-600',
                icon: 'text-white',
            },
            PROPOSAL: {
                bg: 'from-violet-500 to-violet-600',
                icon: 'text-white',
            },
            OTHER: { bg: 'from-slate-500 to-slate-600', icon: 'text-white' },
        }
        return typeColors[doctype] || typeColors.OTHER
    }

    const iconStyle = getIconStyle(group.doctype)

    return (
        <div
            className={clsx(
                'group relative overflow-hidden rounded-2xl',
                'bg-white/70 dark:bg-slate-800/70',
                'backdrop-blur-xs',
                'border border-slate-200/60 dark:border-slate-700/50',
                'shadow-xs hover:shadow-lg',
                'transition-all duration-300',
                'animate-fade-in'
            )}
            style={{ animationDelay: `${index * 80}ms` }}
        >
            {/* Subtle gradient accent on hover */}
            <div
                className={clsx(
                    'absolute top-0 left-0 w-1 h-full',
                    'bg-linear-to-b opacity-0 group-hover:opacity-100',
                    'transition-opacity duration-300',
                    `${iconStyle.bg.replace('from-', 'from-').replace('to-', 'to-')}`
                )}
                style={{
                    background: `linear-gradient(to bottom, var(--color-primary-400), var(--color-secondary-400))`,
                }}
            />

            {/* Group Header */}
            <button
                type="button"
                onClick={toggleExpanded}
                disabled={!collapsible}
                className={clsx(
                    'w-full flex items-center justify-between p-4',
                    'bg-linear-to-r from-transparent via-transparent to-transparent',
                    'hover:from-slate-50/50 hover:to-transparent',
                    'dark:hover:from-slate-700/30 dark:hover:to-transparent',
                    collapsible && 'cursor-pointer',
                    'transition-all duration-200'
                )}
            >
                <div className="flex items-center gap-4">
                    {/* Icon with gradient background */}
                    <div
                        className={clsx(
                            'relative w-12 h-12 rounded-xl flex items-center justify-center',
                            'bg-linear-to-br shadow-lg',
                            iconStyle.bg,
                            'group-hover:scale-105 transition-transform duration-200'
                        )}
                    >
                        <FileText className={clsx('w-6 h-6', iconStyle.icon)} />
                        {/* Shine effect */}
                        <div className="absolute inset-0 rounded-xl bg-linear-to-tr from-white/20 to-transparent pointer-events-none" />
                    </div>

                    <div className="text-left">
                        <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-slate-800 dark:text-slate-100 font-display">
                                {t(
                                    `documents.doctype.${group.doctype}`,
                                    group.label
                                )}
                            </h3>
                            {/* Count badge */}
                            <span
                                className={clsx(
                                    'inline-flex items-center justify-center',
                                    'min-w-[1.5rem] h-6 px-2 rounded-full',
                                    'text-xs font-bold',
                                    'bg-linear-to-r from-primary-100 to-secondary-100',
                                    'dark:from-slate-700 dark:to-slate-700',
                                    'text-primary-700 dark:text-primary-300',
                                    'border border-primary-200-50 dark:border-slate-600'
                                )}
                            >
                                {group.documents.length}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {group.documents.length === 1
                                ? t('documents.file', 'file')
                                : t('documents.files', 'files')}{' '}
                            {t('documents.uploaded', 'uploaded')}
                        </p>
                    </div>
                </div>

                {collapsible && (
                    <div
                        className={clsx(
                            'w-8 h-8 rounded-lg flex items-center justify-center',
                            'bg-slate-100/80 dark:bg-slate-700/50',
                            'text-slate-500 dark:text-slate-400',
                            'group-hover:bg-slate-200/80 dark:group-hover:bg-slate-600/50',
                            'transition-all duration-200'
                        )}
                    >
                        <ChevronDown
                            className={clsx(
                                'w-5 h-5 transition-transform duration-300',
                                isExpanded ? 'rotate-0' : '-rotate-90'
                            )}
                        />
                    </div>
                )}
            </button>

            {/* Documents List with animated expand/collapse */}
            <div
                className={clsx(
                    'overflow-hidden transition-all duration-300 ease-out',
                    isExpanded || !collapsible
                        ? 'max-h-[2000px] opacity-100'
                        : 'max-h-0 opacity-0'
                )}
            >
                <div className="px-4 pb-4 space-y-2">
                    {/* Separator line */}
                    <div className="h-px bg-linear-to-r from-transparent via-slate-200 to-transparent dark:via-slate-700 mb-3" />

                    {group.documents.map((doc, idx) => (
                        <div
                            key={doc.id || idx}
                            className="animate-fade-in"
                            style={{ animationDelay: `${idx * 50}ms` }}
                        >
                            <DocumentItem
                                document={doc}
                                onView={() => onView(doc)}
                                onDownload={() => onDownload(doc)}
                                readOnly
                            />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

/**
 * Premium header with stats
 */
interface PremiumHeaderProps {
    totalDocs: number
    groupCount: number
    validatedCount: number
    isLoading: boolean
}

const PremiumHeader: React.FC<PremiumHeaderProps> = ({
    totalDocs,
    groupCount,
    validatedCount,
    isLoading,
}) => {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'relative overflow-hidden rounded-2xl p-5',
                'bg-linear-to-br from-slate-50 via-white to-primary-50-30',
                'dark:from-slate-800 dark:via-slate-800/95 dark:to-slate-800',
                'border border-slate-200/60 dark:border-slate-700/50',
                'shadow-xs'
            )}
        >
            {/* Background pattern */}
            <div className="absolute inset-0 opacity-[0.015] dark:opacity-[0.02] pointer-events-none">
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                        backgroundSize: '20px 20px',
                    }}
                />
            </div>

            {/* Decorative gradient blob */}
            <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-linear-to-br from-secondary-300-20 to-primary-300-10 blur-2xl pointer-events-none" />

            <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                {/* Title section */}
                <div className="flex items-center gap-3">
                    <div
                        className={clsx(
                            'w-12 h-12 rounded-xl flex items-center justify-center',
                            'bg-linear-to-br from-primary-500 to-primary-600',
                            'shadow-lg shadow-primary-500-25'
                        )}
                    >
                        <Files className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 font-display">
                            {t('documents.title', 'Documents')}
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'documents.subtitle',
                                'All uploaded files and records'
                            )}
                        </p>
                    </div>
                    {isLoading && (
                        <Loader2 className="w-5 h-5 text-primary-500 animate-spin ml-2" />
                    )}
                </div>

                {/* Stats badges */}
                <div className="flex items-center gap-2 flex-wrap">
                    <StatBadge
                        icon={
                            <Sparkles className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                        }
                        label={t('documents.total', 'Total')}
                        value={totalDocs}
                        colorClass="bg-primary-100 dark:bg-slate-700"
                    />
                    <StatBadge
                        icon={
                            <FileClock className="w-4 h-4 text-secondary-600 dark:text-secondary-400" />
                        }
                        label={t('documents.categories', 'Categories')}
                        value={groupCount}
                        colorClass="bg-secondary-100 dark:bg-slate-700"
                    />
                    <StatBadge
                        icon={
                            <FileCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        }
                        label={t('documents.validated', 'Validated')}
                        value={validatedCount}
                        colorClass="bg-emerald-100 dark:bg-slate-700"
                    />
                </div>
            </div>
        </div>
    )
}

/**
 * Main DocumentsPanel component
 */
export const DocumentsPanel: React.FC<DocumentsPanelProps> = ({
    referenceIdKey,
    referenceIdValue,
    journeyApplicable,
    productConfig,
    category = 'all',
    compact = false,
    className,
    showSkeleton = true,
    collapsible = false,
    defaultExpanded = true,
}) => {
    const [viewingDocument, setViewingDocument] =
        useState<UploadedDocument | null>(null)

    // Fetch documents using existing hook
    const {
        data: savedDocuments,
        isLoading,
        isError,
        refetch,
    } = useSavedDocuments(
        referenceIdKey,
        referenceIdValue,
        journeyApplicable || [],
        productConfig
    )

    // Filter by category, then group by doctype
    const filteredDocuments = useMemo(() => {
        if (!savedDocuments || category === 'all') return savedDocuments
        return savedDocuments.filter((doc) => {
            const isSystem = SYSTEM_GENERATED_DOCTYPES.has(
                (doc.type || '').toUpperCase()
            )
            return category === 'system' ? isSystem : !isSystem
        })
    }, [savedDocuments, category])

    const documentGroups = useMemo(() => {
        if (!filteredDocuments || filteredDocuments.length === 0) return []
        return groupDocuments(filteredDocuments)
    }, [filteredDocuments])

    // Count validated documents
    const validatedCount = useMemo(() => {
        if (!filteredDocuments) return 0
        return filteredDocuments.filter((doc) => doc.isocrchecked).length
    }, [filteredDocuments])

    // Handle download
    const { t } = useTranslation()
    const handleDownload = (doc: UploadedDocument) => {
        downloadDocument(doc, t)
    }

    // Handle view
    const handleView = (doc: UploadedDocument) => {
        setViewingDocument(doc)
    }

    // Loading state
    if (isLoading && showSkeleton) {
        return (
            <div className={clsx('space-y-4', className)}>
                <DocumentsSkeleton count={compact ? 2 : 3} />
            </div>
        )
    }

    // Error state
    if (isError) {
        return (
            <div className={className}>
                <ErrorState onRetry={() => refetch()} />
            </div>
        )
    }

    // Empty state
    if (!filteredDocuments || filteredDocuments.length === 0) {
        return (
            <div className={className}>
                <DocumentsEmptyState />
            </div>
        )
    }

    return (
        <div className={clsx('space-y-4', className)}>
            {/* Premium header with stats */}
            {!compact && (
                <PremiumHeader
                    totalDocs={filteredDocuments.length}
                    groupCount={documentGroups.length}
                    validatedCount={validatedCount}
                    isLoading={isLoading}
                />
            )}

            {/* Document groups */}
            <div className="space-y-3">
                {documentGroups.map((group, index) => (
                    <DocumentGroupSection
                        key={group.doctype}
                        group={group}
                        collapsible={collapsible}
                        defaultExpanded={defaultExpanded}
                        onView={handleView}
                        onDownload={handleDownload}
                        index={index}
                    />
                ))}
            </div>

            {/* Document viewer modal */}
            {viewingDocument && (
                <DocumentViewerModal
                    document={viewingDocument}
                    onClose={() => setViewingDocument(null)}
                />
            )}
        </div>
    )
}

DocumentsPanel.displayName = 'DocumentsPanel'

export default DocumentsPanel
