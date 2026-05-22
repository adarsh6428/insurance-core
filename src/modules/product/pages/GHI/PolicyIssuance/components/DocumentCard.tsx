import React from 'react'
import { Download, Loader2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// Types
// ============================================================================

export interface IDocumentCardProps {
    title: string
    description: string
    icon: React.ReactNode
    isDownloading: boolean
    onDownload: () => void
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
}) => {
    const { t } = useTranslation()

    return (
        <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-50 dark:bg-primary-900/30 rounded-lg flex items-center justify-center text-primary-600 dark:text-primary-400">
                    {icon}
                </div>
                <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                        {title}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {description}
                    </p>
                </div>
            </div>
            <button
                onClick={onDownload}
                disabled={isDownloading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20 hover:bg-primary-100 dark:hover:bg-primary-900/40 rounded-lg transition-colors disabled:opacity-50"
            >
                {isDownloading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                    <Download className="w-4 h-4" />
                )}
                {t('ghi.common.download', 'Download')}
            </button>
        </div>
    )
}
