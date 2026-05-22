import { Download, FileText } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

// ============ TYPES ============

export interface ICustomerDocumentItemProps {
    docName: string
    docDate: string
    fileSize: string
    docType: string
}

// ============ COMPONENT ============

export const CustomerDocumentItem: React.FC<ICustomerDocumentItemProps> = ({
    docName,
    docDate,
    fileSize,
    docType,
}) => {
    const { t } = useTranslation()

    const handleDownload = () => {
        toast.info(
            t(
                'motor.customer.documents.downloadStarted',
                'Download will start shortly.'
            )
        )
    }

    return (
        <div className="flex items-center gap-3 py-2.5 px-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors group">
            <div className="p-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex-shrink-0">
                <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                    {docName}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                    {docType} · {docDate} · {fileSize}
                </p>
            </div>
            <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1 rounded"
            >
                <Download className="w-3.5 h-3.5" />
                {t('common.download', 'Download')}
            </button>
        </div>
    )
}
