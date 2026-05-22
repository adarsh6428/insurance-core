import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { FileText, File } from 'lucide-react'
import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import { DocumentItem } from './DocumentItem'

interface DocumentPreviewProps {
    label: string
    documents: UploadedDocument[]
    onView: (doc: UploadedDocument) => void
    onDownload: (doc: UploadedDocument) => void
}

export const DocumentPreview: React.FC<DocumentPreviewProps> = React.memo(
    ({ label, documents, onView, onDownload }) => {
        const { t } = useTranslation()

        if (!documents || documents.length === 0) {
            return (
                <div
                    className={clsx(
                        'p-4 rounded-xl',
                        'bg-slate-50/80 dark:bg-slate-800',
                        'border border-dashed border-slate-200 dark:border-slate-700'
                    )}
                >
                    <div className="flex items-center gap-3">
                        <div
                            className={clsx(
                                'w-10 h-10 rounded-lg flex items-center justify-center',
                                'bg-slate-100 dark:bg-slate-700'
                            )}
                        >
                            <File className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                {label}
                            </span>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                {t('documents.notUploaded', 'Not uploaded')}
                            </p>
                        </div>
                    </div>
                </div>
            )
        }

        return (
            <div className="space-y-3">
                {/* Label Header */}
                <div className="flex items-center gap-2">
                    <div
                        className={clsx(
                            'w-8 h-8 rounded-lg flex items-center justify-center',
                            'bg-linear-to-br from-primary-100 to-primary-50',
                            'dark:from-slate-700 dark:to-slate-800'
                        )}
                    >
                        <FileText className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {label}
                        </span>
                        <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                            ({documents.length}{' '}
                            {documents.length > 1
                                ? t('documents.files', 'files')
                                : t('documents.file', 'file')}
                            )
                        </span>
                    </div>
                </div>

                {/* Documents List */}
                <div className="space-y-2">
                    {documents.map((doc, index) => (
                        <DocumentItem
                            key={doc.id || index}
                            document={doc}
                            onView={() => onView(doc)}
                            onDownload={() => onDownload(doc)}
                            readOnly
                        />
                    ))}
                </div>
            </div>
        )
    }
)

DocumentPreview.displayName = 'DocumentPreview'
