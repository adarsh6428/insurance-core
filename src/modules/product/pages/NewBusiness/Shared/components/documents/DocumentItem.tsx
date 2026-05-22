import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    Eye,
    Download,
    X,
    CheckCircle2,
    AlertTriangle,
    Shield,
    FileSearch,
    FileX2,
} from 'lucide-react'
import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import { formatFileSize, getFileTypeIcon } from './utils'

interface DocumentItemProps {
    document: UploadedDocument
    onView: () => void
    onDownload: () => void
    onRemove?: () => void
    readOnly?: boolean
}

export const DocumentItem: React.FC<DocumentItemProps> = React.memo(
    ({ document, onView, onDownload, onRemove, readOnly = false }) => {
        const { t } = useTranslation()
        const isImage = document.type?.startsWith('image/')

        // Get validation data from metadata (for saved documents from GetDocsPath)
        const metadata = document.metadata
        const qualityScore = metadata?.qualityScore
        const qualityAnalysis = metadata?.qualityAnalysis
        const extractedData = metadata?.extractedData
        const hasValidation =
            qualityScore !== undefined || extractedData !== undefined

        // Check if file is available (NOTFOUND means file is missing from storage)
        const fileStatus = metadata?.fileStatus as string | undefined
        const isFileNotFound = fileStatus === 'NOTFOUND'

        // Determine validation status
        const getValidationStatus = () => {
            if (!hasValidation) return null
            if (extractedData?.reviewStatus === 'VERIFIED') return 'verified'
            if (extractedData?.reviewStatus === 'REJECTED') return 'rejected'
            if (extractedData?.reviewStatus === 'NEEDS_REVIEW')
                return 'needs_review'
            if (qualityScore && qualityScore >= 70) return 'good'
            if (qualityScore && qualityScore >= 50) return 'warning'
            if (qualityScore && qualityScore < 50) return 'poor'
            return 'unverified'
        }

        const validationStatus = getValidationStatus()

        // Get quality score color
        const getScoreColor = (score: number) => {
            if (score >= 70) return 'text-emerald-600 dark:text-emerald-400'
            if (score >= 50) return 'text-amber-600 dark:text-amber-400'
            return 'text-rose-600 dark:text-rose-400'
        }

        return (
            <div
                className={clsx(
                    'group flex items-center justify-between p-3 sm:p-4 rounded-xl',
                    'transition-all duration-200 ease-out',
                    isFileNotFound
                        ? [
                              'bg-linear-to-r from-rose-50 to-rose-100/50',
                              'dark:from-rose-900/20 dark:to-rose-800/10',
                              'border border-rose-200/60 dark:border-rose-700/40',
                              'opacity-75',
                          ]
                        : [
                              'bg-linear-to-r from-slate-50 to-slate-100/50',
                              'dark:from-slate-800 dark:to-slate-700',
                              'border border-slate-200/60 dark:border-slate-600/50',
                              'hover:shadow-md hover:border-slate-300 dark:hover:border-slate-500',
                              'hover:from-white hover:to-slate-50 dark:hover:from-slate-700 dark:hover:to-slate-600',
                          ]
                )}
            >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* File Preview/Icon - show error state for NOTFOUND */}
                    {isFileNotFound ? (
                        <div
                            className={clsx(
                                'w-12 h-12 rounded-lg shrink-0 flex items-center justify-center',
                                'bg-linear-to-br from-rose-100 to-rose-200',
                                'dark:from-rose-900/40 dark:to-rose-800/30',
                                'shadow-xs'
                            )}
                        >
                            <FileX2 className="w-6 h-6 text-rose-500 dark:text-rose-400" />
                        </div>
                    ) : isImage && document.previewUrl ? (
                        <div
                            className={clsx(
                                'w-12 h-12 rounded-lg overflow-hidden shrink-0 relative',
                                'ring-2 ring-slate-200 dark:ring-slate-600',
                                'shadow-xs transition-transform duration-200',
                                'group-hover:scale-105 group-hover:ring-primary-300 dark:group-hover:ring-primary-600'
                            )}
                        >
                            <img
                                src={document.previewUrl}
                                alt={document.name}
                                className="w-full h-full object-cover"
                            />
                            {/* Validation badge overlay */}
                            {hasValidation && qualityScore !== undefined && (
                                <div
                                    className={clsx(
                                        'absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold',
                                        qualityScore >= 70
                                            ? 'bg-emerald-500 text-white'
                                            : qualityScore >= 50
                                              ? 'bg-amber-500 text-white'
                                              : 'bg-rose-500 text-white'
                                    )}
                                >
                                    {qualityScore}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div
                            className={clsx(
                                'w-12 h-12 rounded-lg shrink-0 flex items-center justify-center relative',
                                'bg-linear-to-br from-slate-100 to-slate-200',
                                'dark:from-slate-700 dark:to-slate-600',
                                'shadow-xs transition-transform duration-200',
                                'group-hover:scale-105'
                            )}
                        >
                            {getFileTypeIcon(document.type, 'w-6 h-6')}
                            {/* Validation badge overlay */}
                            {hasValidation && qualityScore !== undefined && (
                                <div
                                    className={clsx(
                                        'absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold',
                                        qualityScore >= 70
                                            ? 'bg-emerald-500 text-white'
                                            : qualityScore >= 50
                                              ? 'bg-amber-500 text-white'
                                              : 'bg-rose-500 text-white'
                                    )}
                                >
                                    {qualityScore}
                                </div>
                            )}
                        </div>
                    )}

                    {/* File Info */}
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                            {document.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5">
                            {/* File size or subtype display */}
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {metadata?.subtypeDisplay ||
                                    (document.size
                                        ? formatFileSize(document.size)
                                        : t('documents.uploaded', 'Uploaded'))}
                            </span>

                            {/* Validation status indicators */}
                            {validationStatus === 'verified' && (
                                <>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                                        <Shield className="w-3 h-3" />
                                        {t('documents.verified', 'Verified')}
                                    </span>
                                </>
                            )}
                            {validationStatus === 'needs_review' && (
                                <>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                                        <AlertTriangle className="w-3 h-3" />
                                        {t(
                                            'documents.needsReview',
                                            'Needs Review'
                                        )}
                                    </span>
                                </>
                            )}
                            {validationStatus === 'rejected' && (
                                <>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <span className="flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400">
                                        <X className="w-3 h-3" />
                                        {t('documents.rejected', 'Rejected')}
                                    </span>
                                </>
                            )}
                            {isFileNotFound && (
                                <>
                                    <span className="w-1 h-1 rounded-full bg-rose-300 dark:bg-rose-600" />
                                    <span className="flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                                        <FileX2 className="w-3 h-3" />
                                        {t(
                                            'documents.fileNotFound',
                                            'File Not Found'
                                        )}
                                    </span>
                                </>
                            )}
                            {!hasValidation && !isFileNotFound && (
                                <>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                                        <CheckCircle2 className="w-3 h-3" />
                                        {t('documents.uploaded', 'Uploaded')}
                                    </span>
                                </>
                            )}

                            {/* Extracted fields count */}
                            {extractedData && extractedData.fieldsCount > 0 && (
                                <>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <span className="flex items-center gap-1 text-xs text-primary-600 dark:text-primary-400">
                                        <FileSearch className="w-3 h-3" />
                                        {extractedData.fieldsCount}{' '}
                                        {t(
                                            'documents.fieldsExtracted',
                                            'fields'
                                        )}
                                    </span>
                                </>
                            )}

                            {/* Quality score (when validated but not shown in badge) */}
                            {qualityScore !== undefined && !isImage && (
                                <>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <span
                                        className={clsx(
                                            'text-xs font-medium',
                                            getScoreColor(qualityScore)
                                        )}
                                    >
                                        {t('documents.quality', 'Quality')}:{' '}
                                        {qualityScore}%
                                    </span>
                                </>
                            )}
                        </div>

                        {/* Show issues if any */}
                        {qualityAnalysis?.issues &&
                            qualityAnalysis.issues.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                    {qualityAnalysis.issues
                                        .slice(0, 2)
                                        .map((issue, idx) => (
                                            <span
                                                key={idx}
                                                className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                                            >
                                                {issue.message}
                                            </span>
                                        ))}
                                    {qualityAnalysis.issues.length > 2 && (
                                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                            +{qualityAnalysis.issues.length - 2}{' '}
                                            more
                                        </span>
                                    )}
                                </div>
                            )}
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-2">
                    <button
                        type="button"
                        onClick={onView}
                        disabled={isFileNotFound}
                        className={clsx(
                            'p-2 rounded-lg transition-all duration-200',
                            isFileNotFound
                                ? 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
                                : [
                                      'text-primary-600 dark:text-primary-400',
                                      'hover:bg-primary-100 dark:hover:bg-primary-900',
                                      'hover:scale-105 active:scale-95',
                                  ]
                        )}
                        title={
                            isFileNotFound
                                ? t(
                                      'documents.fileNotAvailable',
                                      'File not available'
                                  )
                                : t('common.view', 'View')
                        }
                    >
                        <Eye className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={onDownload}
                        disabled={isFileNotFound}
                        className={clsx(
                            'p-2 rounded-lg transition-all duration-200',
                            isFileNotFound
                                ? 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
                                : [
                                      'text-emerald-600 dark:text-emerald-400',
                                      'hover:bg-emerald-100 dark:hover:bg-emerald-900',
                                      'hover:scale-105 active:scale-95',
                                  ]
                        )}
                        title={
                            isFileNotFound
                                ? t(
                                      'documents.fileNotAvailable',
                                      'File not available'
                                  )
                                : t('common.download', 'Download')
                        }
                    >
                        <Download className="w-4 h-4" />
                    </button>
                    {!readOnly && onRemove && (
                        <button
                            type="button"
                            onClick={onRemove}
                            className={clsx(
                                'p-2 rounded-lg transition-all duration-200',
                                'text-rose-600 dark:text-rose-400',
                                'hover:bg-rose-100 dark:hover:bg-rose-900',
                                'hover:scale-105 active:scale-95'
                            )}
                            title={t('common.delete', 'Remove')}
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        )
    }
)

DocumentItem.displayName = 'DocumentItem'
