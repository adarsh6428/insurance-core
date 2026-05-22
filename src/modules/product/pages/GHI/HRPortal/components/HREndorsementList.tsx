import React from 'react'
import { Check, Clock, XCircle } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import type { IEndorsementEntry } from '../hooks/useHRDashboard'

// ============================================================================
// Constants
// ============================================================================

const ENDORSEMENT_STATUS_CONFIG: Record<
    string,
    { icon: React.ReactNode; className: string }
> = {
    APPROVED: {
        icon: <Check className="h-3 w-3" />,
        className:
            'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    },
    PENDING: {
        icon: <Clock className="h-3 w-3" />,
        className:
            'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    },
    REJECTED: {
        icon: <XCircle className="h-3 w-3" />,
        className:
            'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
    },
}

const ENDORSEMENT_TYPE_LABEL_KEYS: Record<
    string,
    { key: string; fallback: string }
> = {
    ADDITION: { key: 'ghi.endorsement.type.addition', fallback: 'Addition' },
    DELETION: { key: 'ghi.endorsement.type.deletion', fallback: 'Deletion' },
    CORRECTION: {
        key: 'ghi.endorsement.type.correction',
        fallback: 'Correction',
    },
}

// ============================================================================
// Types
// ============================================================================

interface IHREndorsementListProps {
    endorsements: IEndorsementEntry[]
}

// ============================================================================
// Sub-components
// ============================================================================

const ENDORSEMENT_STATUS_LABEL_KEYS: Record<
    string,
    { key: string; fallback: string }
> = {
    APPROVED: { key: 'ghi.endorsement.status.approved', fallback: 'Approved' },
    PENDING: { key: 'ghi.endorsement.status.pending', fallback: 'Pending' },
    REJECTED: { key: 'ghi.endorsement.status.rejected', fallback: 'Rejected' },
}

const EndorsementRow: React.FC<{ entry: IEndorsementEntry }> = ({ entry }) => {
    const { t } = useTranslation()
    const statusConfig =
        ENDORSEMENT_STATUS_CONFIG[entry.status] ||
        ENDORSEMENT_STATUS_CONFIG.PENDING
    const typeLabel = ENDORSEMENT_TYPE_LABEL_KEYS[entry.type]
    const statusLabel = ENDORSEMENT_STATUS_LABEL_KEYS[entry.status]

    return (
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-700/50">
            <div className="flex items-center gap-3">
                <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-600 dark:text-slate-300">
                    {typeLabel
                        ? t(typeLabel.key, typeLabel.fallback)
                        : entry.type}
                </span>
                <div>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {entry.description}
                    </p>
                    <p className="text-xs text-slate-400">
                        {formatDate(entry.date)} | {entry.membersAffected}{' '}
                        {t('ghi.hrPortal.members', 'members')}
                    </p>
                </div>
            </div>
            <span
                className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusConfig.className}`}
            >
                {statusConfig.icon}
                {statusLabel
                    ? t(statusLabel.key, statusLabel.fallback)
                    : entry.status}
            </span>
        </div>
    )
}

// ============================================================================
// Component
// ============================================================================

export const HREndorsementList: React.FC<IHREndorsementListProps> = ({
    endorsements,
}) => {
    const { t } = useTranslation()

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t('ghi.hrPortal.recentEndorsements', 'Recent Endorsements')}
            </h3>
            {endorsements.length > 0 ? (
                <div className="space-y-2">
                    {endorsements.map((entry) => (
                        <EndorsementRow
                            key={entry.endorsementId}
                            entry={entry}
                        />
                    ))}
                </div>
            ) : (
                <p className="py-4 text-center text-sm text-slate-400">
                    {t('ghi.hrPortal.noEndorsements', 'No recent endorsements')}
                </p>
            )}
        </div>
    )
}
