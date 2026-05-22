/**
 * PolicyDocumentsTab — Documents tab with user/system sub-tab toggle.
 */
import React, { useState } from 'react'
import { Upload, FileOutput } from 'lucide-react'
import { DocumentsPanel } from '@/components/Documents'
import { useTranslation } from '@/context/LanguageContext'

type DocSubTab = 'user' | 'system'
type TFn = ReturnType<typeof useTranslation>['t']

export const DocumentsTabContent: React.FC<{
    policyId: string
    t: TFn
}> = ({ policyId, t }) => {
    const [docSubTab, setDocSubTab] = useState<DocSubTab>('user')

    return (
        <div className="space-y-4">
            {/* Sub-tab toggle */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100/80 dark:bg-slate-700/50 w-fit">
                <button
                    type="button"
                    onClick={() => setDocSubTab('user')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                        docSubTab === 'user'
                            ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-slate-100 shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                >
                    <Upload className="w-4 h-4" />
                    {t('documents.userSubmitted', 'User Submitted')}
                </button>
                <button
                    type="button"
                    onClick={() => setDocSubTab('system')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                        docSubTab === 'system'
                            ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-slate-100 shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                >
                    <FileOutput className="w-4 h-4" />
                    {t('documents.systemGenerated', 'System Generated')}
                </button>
            </div>

            {/* Filtered DocumentsPanel */}
            <DocumentsPanel
                key={docSubTab}
                referenceIdKey="policyid"
                referenceIdValue={policyId}
                category={docSubTab}
                compact
            />
        </div>
    )
}
