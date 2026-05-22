/**
 * PolicyDocumentsTab
 *
 * Reuses PolicyIssuance components for document display.
 */
import { FileText, Users, Shield, ClipboardList, Download } from 'lucide-react'
import React, { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

// ============================================================================
// Component
// ============================================================================

interface IDocumentItem {
    title: string
    description: string
    icon: React.ReactNode
    type: 'pdf' | 'excel'
    fileSize: string
}

const DOCUMENTS: IDocumentItem[] = [
    {
        title: 'Policy Schedule',
        description:
            'Complete policy schedule with coverage, premium, and member details',
        icon: <FileText className="w-5 h-5 text-red-500" />,
        type: 'pdf',
        fileSize: '~120 KB',
    },
    {
        title: 'Member Schedule',
        description:
            'Detailed list of all insured members with SA and nomination',
        icon: <Users className="w-5 h-5 text-emerald-500" />,
        type: 'excel',
        fileSize: '~45 KB',
    },
    {
        title: 'Certificate of Insurance',
        description: 'Individual COI certificates for all members',
        icon: <ClipboardList className="w-5 h-5 text-blue-500" />,
        type: 'pdf',
        fileSize: '~2.5 MB',
    },
    {
        title: 'Coverage & Rider Summary',
        description: 'Summary of all covered benefits, riders, and limits',
        icon: <Shield className="w-5 h-5 text-violet-500" />,
        type: 'pdf',
        fileSize: '~35 KB',
    },
]

export const PolicyDocumentsTab: React.FC = () => {
    const { t } = useTranslation()
    const [downloadingIdx, setDownloadingIdx] = useState<number | null>(null)

    const handleDownload = async (idx: number) => {
        setDownloadingIdx(idx)
        // Simulate download delay
        await new Promise((resolve) => setTimeout(resolve, 800))
        toast.info(
            t(
                'gtl.policyDetail.documentDownloaded',
                'Document download started'
            )
        )
        setDownloadingIdx(null)
    }

    return (
        <div className="space-y-3">
            {DOCUMENTS.map((doc, idx) => (
                <div
                    key={doc.title}
                    className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
                >
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-slate-50 dark:bg-slate-700 flex items-center justify-center">
                        {doc.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {doc.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {doc.description}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-slate-400 dark:text-slate-500 uppercase">
                                {doc.type}
                            </span>
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                {doc.fileSize}
                            </span>
                        </div>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(idx)}
                        loading={downloadingIdx === idx}
                        className="text-xs!"
                    >
                        <Download className="w-3.5 h-3.5" />
                        Download
                    </Button>
                </div>
            ))}
        </div>
    )
}
