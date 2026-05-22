import React, { useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    FileText,
    FolderOpen,
    DollarSign,
    CreditCard,
    StickyNote,
    Clock,
} from 'lucide-react'
import { formatDate } from '@/utils/formatters'
import { getNoteTypeLabel } from '@/services/claimService'
import type { ClaimItem } from '@/services/claimService'
import type { ClaimProcessingTab } from '@/types/claimProcessing.types'
import { ClaimReserveTab } from './ClaimReserveTab'
import { ClaimSettlementTab } from './ClaimSettlementTab'
import { ClaimInfoTab } from './ClaimInfoTab'
import { ClaimTimelineTab } from './ClaimTimelineTab'

interface IClaimDetailTabsProps {
    claim: ClaimItem
    activeTab: ClaimProcessingTab
    onTabChange: (tab: ClaimProcessingTab) => void
    onReserveUpdate?: () => void
    onSettlementSubmit?: () => void
}

const TABS: Array<{
    key: ClaimProcessingTab
    icon: React.ElementType
    labelKey: string
    fallback: string
}> = [
    {
        key: 'details',
        icon: FileText,
        labelKey: 'claims.tabs.details',
        fallback: 'Details',
    },
    {
        key: 'documents',
        icon: FolderOpen,
        labelKey: 'claims.tabs.documents',
        fallback: 'Documents',
    },
    {
        key: 'reserve',
        icon: DollarSign,
        labelKey: 'claims.tabs.reserve',
        fallback: 'Reserve',
    },
    {
        key: 'settlement',
        icon: CreditCard,
        labelKey: 'claims.tabs.settlement',
        fallback: 'Settlement',
    },
    {
        key: 'notes',
        icon: StickyNote,
        labelKey: 'claims.tabs.notes',
        fallback: 'Notes',
    },
    {
        key: 'timeline',
        icon: Clock,
        labelKey: 'claims.tabs.timeline',
        fallback: 'Timeline',
    },
]

const ClaimDetailTabs: React.FC<IClaimDetailTabsProps> = ({
    claim,
    activeTab,
    onTabChange,
    onReserveUpdate,
    onSettlementSubmit,
}) => {
    const { t } = useTranslation()

    const tabBadges = useMemo(() => {
        const badges: Partial<Record<ClaimProcessingTab, number>> = {}
        if (claim.reserves && claim.reserves.length > 0) {
            badges.reserve = claim.reserves.length
        }
        if (claim.settlements && claim.settlements.length > 0) {
            badges.settlement = claim.settlements.length
        }
        if (claim.notes && claim.notes.length > 0) {
            badges.notes = claim.notes.length
        }
        return badges
    }, [claim])

    return (
        <div>
            {/* Tab navigation */}
            <div className="flex border-b border-slate-200 dark:border-slate-700 overflow-x-auto">
                {TABS.map(({ key, icon: Icon, labelKey, fallback }) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => onTabChange(key)}
                        className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                            activeTab === key
                                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
                        }`}
                    >
                        <Icon className="w-4 h-4" />
                        {t(labelKey, fallback)}
                        {tabBadges[key] != null && (
                            <span className="ml-1 text-xs bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400 px-1.5 py-0.5 rounded-full">
                                {tabBadges[key]}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Tab content */}
            <div className="p-4 sm:p-6">
                {activeTab === 'details' && <ClaimInfoTab claim={claim} />}
                {activeTab === 'documents' && <DocumentsContent />}
                {activeTab === 'reserve' && (
                    <ClaimReserveTab
                        claim={claim}
                        onReserveUpdate={onReserveUpdate}
                    />
                )}
                {activeTab === 'settlement' && (
                    <ClaimSettlementTab
                        claim={claim}
                        onSettlementSubmit={onSettlementSubmit}
                    />
                )}
                {activeTab === 'notes' && <NotesContent claim={claim} />}
                {activeTab === 'timeline' && <ClaimTimelineTab claim={claim} />}
            </div>
        </div>
    )
}

const DocumentsContent: React.FC = () => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500">
            <FolderOpen className="w-10 h-10 mb-3" />
            <p className="text-sm">
                {t('claims.documents.noDocuments', 'No documents uploaded yet')}
            </p>
            <button
                type="button"
                className="mt-3 text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 font-medium"
            >
                {t('claims.documents.upload', 'Upload Document')}
            </button>
        </div>
    )
}

const NotesContent: React.FC<{ claim: ClaimItem }> = ({ claim }) => {
    const { t } = useTranslation()
    const notes = claim.notes || []

    if (notes.length === 0) {
        return (
            <div className="text-center py-12 text-slate-400 dark:text-slate-500">
                <StickyNote className="w-10 h-10 mx-auto mb-3" />
                <p className="text-sm">
                    {t('claims.notes.noNotes', 'No notes yet')}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            {notes.map((note) => (
                <div
                    key={note.noteid || note.createdon}
                    className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4 border border-slate-200 dark:border-slate-700"
                >
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                                {getNoteTypeLabel(note.notetype!)}
                            </span>
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                {note.subject}
                            </span>
                        </div>
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                            {note.createdon ? formatDate(note.createdon) : ''}
                        </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        {note.description}
                    </p>
                    {note.createdby && (
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                            By: {note.createdby}
                        </p>
                    )}
                </div>
            ))}
        </div>
    )
}

export { ClaimDetailTabs }
