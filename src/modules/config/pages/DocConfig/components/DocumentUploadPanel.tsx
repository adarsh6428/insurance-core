/**
 * DocumentUploadPanel
 * DOUP implementation — document upload form with Proposer/Insured Person tabs.
 * Used for uploading documents related to a doc config.
 */

import { useState, useMemo } from 'react'
import { Upload, User, Users, FileText } from 'lucide-react'
import { Tabs } from '@/components/ui/Tabs'
import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'

interface DocumentUploadPanelProps {
    documents: Record<string, unknown>[]
    isLoading: boolean
    onUpload?: (file: File, category: string) => Promise<void>
}

type UploadTab = 'proposer' | 'insured'

export function DocumentUploadPanel({
    documents,
    isLoading,
    onUpload,
}: DocumentUploadPanelProps) {
    const { t } = useTranslation()
    const [activeTab, setActiveTab] = useState<UploadTab>('proposer')

    const hasInsuredDocs = useMemo(
        () =>
            documents.some(
                (doc) => (doc.category as string)?.toUpperCase() === 'INSURED'
            ),
        [documents]
    )

    const filteredDocs = useMemo(
        () =>
            documents.filter((doc) => {
                const cat =
                    (doc.category as string)?.toUpperCase() || 'PROPOSER'
                return activeTab === 'proposer'
                    ? cat !== 'INSURED'
                    : cat === 'INSURED'
            }),
        [documents, activeTab]
    )

    const tabs = useMemo(
        () => [
            {
                id: 'proposer' as const,
                label: t(
                    'config.docConfig.proposerDetails',
                    'Proposer Details'
                ),
                icon: <User className="w-4 h-4" />,
            },
            ...(hasInsuredDocs
                ? [
                      {
                          id: 'insured' as const,
                          label: t(
                              'config.docConfig.insuredPersonDetails',
                              'Insured Person Details'
                          ),
                          icon: <Users className="w-4 h-4" />,
                      },
                  ]
                : []),
        ],
        [t, hasInsuredDocs]
    )

    if (isLoading) return <SectionLoader />

    return (
        <div className="space-y-4">
            {/* Tabs */}
            {hasInsuredDocs ? (
                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={(id) => setActiveTab(id as UploadTab)}
                    variant="boxed"
                    size="sm"
                />
            ) : null}

            {/* Document list */}
            {filteredDocs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                    <FileText className="w-10 h-10 mb-2 opacity-40" />
                    <p className="text-sm">
                        {t(
                            'config.docConfig.noDocuments',
                            'No documents configured'
                        )}
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {filteredDocs.map((doc, i) => (
                        <div
                            key={i}
                            className="flex items-center justify-between p-3 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-primary-300 transition-colors"
                        >
                            <div className="flex items-center gap-3">
                                <FileText className="w-5 h-5 text-slate-400" />
                                <div>
                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {(doc.documentname as string) ||
                                            (doc.name as string) ||
                                            `Document ${i + 1}`}
                                    </p>
                                    {doc.documenttype ? (
                                        <p className="text-xs text-slate-400">
                                            {doc.documenttype as string}
                                        </p>
                                    ) : null}
                                </div>
                            </div>
                            {onUpload ? (
                                <Button variant="outline" size="sm">
                                    <Upload className="w-3.5 h-3.5 mr-1" />
                                    {t('common.upload', 'Upload')}
                                </Button>
                            ) : null}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
