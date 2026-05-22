/**
 * DocumentCard - Single document card for download-only documents.
 *
 * Shows an icon based on document type (PDF/Excel), file name,
 * optional file size, generated date, and download/view actions.
 */
import { Download, Eye, FileText, FileSpreadsheet } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

// ============================================================================
// Types
// ============================================================================

export type DocumentType = 'pdf' | 'excel'

export interface IDocumentCardProps {
    title: string
    description: string
    icon?: React.ReactNode
    isDownloading: boolean
    onDownload: () => void
    /** Optional view action (opens in new tab / preview modal) */
    onView?: () => void
    /** Document type for default icon fallback */
    documentType?: DocumentType
    /** File size display (e.g., "1.2 MB") */
    fileSize?: string
    /** Date the document was generated */
    generatedDate?: string
}

// ============================================================================
// Helpers
// ============================================================================

const getDocumentIcon = (documentType?: DocumentType): React.ReactNode => {
    switch (documentType) {
        case 'excel':
            return <FileSpreadsheet className="w-5 h-5" />
        case 'pdf':
        default:
            return <FileText className="w-5 h-5" />
    }
}

// ============================================================================
// Component
// ============================================================================

export const DocumentCard: React.FC<IDocumentCardProps> = ({
    title,
    description,
    icon,
    isDownloading,
    onDownload,
    onView,
    documentType,
    fileSize,
    generatedDate,
}) => {
    const { t } = useTranslation()
    const displayIcon = icon ?? getDocumentIcon(documentType)

    return (
        <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl">
            <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 bg-primary-50 dark:bg-primary-900/30 rounded-lg flex items-center justify-center text-primary-600 dark:text-primary-400 flex-shrink-0">
                    {displayIcon}
                </div>
                <div className="min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white truncate">
                        {title}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                        {description}
                    </p>
                    {(fileSize || generatedDate) && (
                        <div className="flex items-center gap-2 mt-0.5">
                            {fileSize && (
                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                    {fileSize}
                                </span>
                            )}
                            {fileSize && generatedDate && (
                                <span className="text-xs text-gray-300 dark:text-gray-600">
                                    |
                                </span>
                            )}
                            {generatedDate && (
                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                    {formatDate(generatedDate)}
                                </span>
                            )}
                        </div>
                    )}
                </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                {onView && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onView}
                        className="text-sm! text-gray-600! dark:text-gray-300! bg-gray-50! dark:bg-slate-700! hover:bg-gray-100! dark:hover:bg-slate-600!"
                    >
                        <Eye className="w-4 h-4" />
                        {t('gtl.policyIssuance.view', 'View')}
                    </Button>
                )}
                <Button
                    size="sm"
                    onClick={onDownload}
                    loading={isDownloading}
                    className="text-sm! text-primary-600! dark:text-primary-400! bg-primary-50! dark:bg-primary-900/20! hover:bg-primary-100! dark:hover:bg-primary-900/40!"
                >
                    <Download className="w-4 h-4" />
                    {t('gtl.policyIssuance.download', 'Download')}
                </Button>
            </div>
        </div>
    )
}
