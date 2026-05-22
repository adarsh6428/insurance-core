/**
 * HREndorsementList Component (GTL)
 *
 * List of recent endorsements with status badges.
 */
import { UserPlus, UserMinus, Edit3 } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import type { IGTLEndorsementEntry } from '../hooks/useHRDashboard'

// ============================================================================
// Types
// ============================================================================

interface IHREndorsementListProps {
    endorsements: IGTLEndorsementEntry[]
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_CLASSES: Record<string, string> = {
    PENDING:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    APPROVED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    REJECTED:
        'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
    ADDITION: <UserPlus className="h-4 w-4 text-emerald-500" />,
    DELETION: <UserMinus className="h-4 w-4 text-rose-500" />,
    CORRECTION: <Edit3 className="h-4 w-4 text-blue-500" />,
}

// ============================================================================
// Component
// ============================================================================

export const HREndorsementList: React.FC<IHREndorsementListProps> = ({
    endorsements,
}) => {
    const { t } = useTranslation()

    if (endorsements.length === 0) {
        return (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('gtl.hrPortal.noEndorsements', 'No recent endorsements.')}
            </p>
        )
    }

    return (
        <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {endorsements.map((endo) => (
                <div
                    key={endo.endorsementId}
                    className="flex items-center justify-between py-3"
                >
                    <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 dark:bg-slate-700">
                            {TYPE_ICONS[endo.type] || TYPE_ICONS.CORRECTION}
                        </div>
                        <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                                {endo.description}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {formatDate(endo.date)} &middot;{' '}
                                {endo.membersAffected}{' '}
                                {t('gtl.hrPortal.members', 'members')}
                            </p>
                        </div>
                    </div>
                    <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_CLASSES[endo.status] || STATUS_CLASSES.PENDING}`}
                    >
                        {endo.status}
                    </span>
                </div>
            ))}
        </div>
    )
}
