/**
 * ClaimDocumentsTab
 * Document grid for claim documents.
 */

import { Download, FileText, FolderOpen } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import type { IMotorDocument } from '../../types/motor.types'

// ─── Props ────────────────────────────────────────────────────────────────────

interface ClaimDocumentsTabProps {
    documents: IMotorDocument[]
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ClaimDocumentsTab: React.FC<ClaimDocumentsTabProps> = ({
    documents,
}) => {
    const { t } = useTranslation()

    const handleDownload = (doc: IMotorDocument) => {
        toast.info(
            `${t('motor.claims.documents.downloading', 'Downloading')} ${doc.docName}...`
        )
    }

    if (documents.length === 0) {
        return (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-12 text-center">
                <FolderOpen className="w-10 h-10 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t(
                        'motor.claims.documents.empty',
                        'No documents uploaded yet.'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc) => (
                <div
                    key={doc.docId}
                    className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4 flex items-start gap-3"
                >
                    <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg shrink-0">
                        <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                            {doc.docName}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {doc.uploadDate} &bull; {doc.fileSize}
                        </p>
                        <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400">
                            {doc.docType}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => handleDownload(doc)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50
                                   dark:hover:text-blue-400 dark:hover:bg-blue-900/20 transition-colors shrink-0"
                        title={t('motor.claims.documents.download', 'Download')}
                    >
                        <Download className="w-4 h-4" />
                    </button>
                </div>
            ))}
        </div>
    )
}
