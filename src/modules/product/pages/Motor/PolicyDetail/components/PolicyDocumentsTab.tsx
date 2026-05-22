/**
 * PolicyDocumentsTab
 *
 * Category filter chips + document grid with download/preview actions.
 */
import {
    FileText,
    AlertCircle,
    User,
    ClipboardList,
    Search,
    Folder,
    Download,
    Eye,
} from 'lucide-react'
import React, { useMemo, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import { formatDate } from '@/utils/formatters'

import type { IMotorDocument } from '../../types/motor.types'

// ============================================================================
// Doc Type Config
// ============================================================================

type DocType = IMotorDocument['docType']

const DOC_TYPE_ICONS: Record<DocType, React.ReactNode> = {
    POLICY: <FileText className="w-5 h-5 text-blue-500" />,
    CLAIMS: <AlertCircle className="w-5 h-5 text-red-500" />,
    KYC: <User className="w-5 h-5 text-emerald-500" />,
    ENDORSEMENT: <ClipboardList className="w-5 h-5 text-violet-500" />,
    INSPECTION: <Search className="w-5 h-5 text-amber-500" />,
    OTHER: <Folder className="w-5 h-5 text-slate-500" />,
}

const DOC_CATEGORY_LABELS: Record<DocType | 'ALL', string> = {
    ALL: 'All',
    POLICY: 'Policy',
    CLAIMS: 'Claims',
    KYC: 'KYC',
    ENDORSEMENT: 'Endorsement',
    INSPECTION: 'Inspection',
    OTHER: 'Other',
}

const FILTER_ORDER: Array<DocType | 'ALL'> = [
    'ALL',
    'POLICY',
    'CLAIMS',
    'KYC',
    'ENDORSEMENT',
    'INSPECTION',
    'OTHER',
]

// ============================================================================
// Component
// ============================================================================

interface IPolicyDocumentsTabProps {
    documents: IMotorDocument[]
}

export const PolicyDocumentsTab: React.FC<IPolicyDocumentsTabProps> = ({
    documents,
}) => {
    const { t } = useTranslation()
    const [activeCategory, setActiveCategory] = useState<DocType | 'ALL'>('ALL')

    const filtered = useMemo(
        () =>
            activeCategory === 'ALL'
                ? documents
                : documents.filter((d) => d.docType === activeCategory),
        [documents, activeCategory]
    )

    const handleDownload = (doc: IMotorDocument) => {
        toast.info(
            t(
                'motor.policyDetail.documentDownloadStarted',
                `Download started: ${doc.docName}`
            )
        )
    }

    const handlePreview = (doc: IMotorDocument) => {
        toast.info(
            t(
                'motor.policyDetail.documentPreview',
                `Opening preview: ${doc.docName}`
            )
        )
    }

    return (
        <div className="space-y-4">
            {/* Category Filter Chips */}
            <div className="flex items-center gap-2 flex-wrap">
                {FILTER_ORDER.map((cat) => (
                    <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(cat)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                            activeCategory === cat
                                ? 'bg-primary-600 text-white dark:bg-primary-500'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600'
                        }`}
                    >
                        {DOC_CATEGORY_LABELS[cat]}
                    </button>
                ))}
            </div>

            {/* Document Grid */}
            {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16">
                    <Folder className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'motor.policyDetail.noDocuments',
                            'No documents in this category.'
                        )}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {filtered.map((doc) => (
                        <div
                            key={doc.docId}
                            className="flex flex-col gap-3 p-4 rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
                        >
                            {/* Icon + Name */}
                            <div className="flex items-start gap-3">
                                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-slate-50 dark:bg-slate-700 flex items-center justify-center">
                                    {DOC_TYPE_ICONS[doc.docType]}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p
                                        className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate"
                                        title={doc.docName}
                                    >
                                        {doc.docName}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {formatDate(doc.uploadDate)} ·{' '}
                                        {doc.fileSize}
                                    </p>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2 mt-auto">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleDownload(doc)}
                                    className="flex-1 text-xs!"
                                >
                                    <Download className="w-3.5 h-3.5 inline mr-1" />
                                    {t(
                                        'motor.policyDetail.download',
                                        'Download'
                                    )}
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handlePreview(doc)}
                                    className="flex-1 text-xs!"
                                >
                                    <Eye className="w-3.5 h-3.5 inline mr-1" />
                                    {t('motor.policyDetail.preview', 'Preview')}
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
