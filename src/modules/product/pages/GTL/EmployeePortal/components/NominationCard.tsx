/**
 * NominationCard Component (GTL)
 *
 * Displays a single nominee with name, relationship, share %, minor/appointee info,
 * and edit/delete actions.
 */
import { User, Edit3, Trash2, AlertTriangle } from 'lucide-react'
import React from 'react'

import { IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import type { IGTLNomineeRecord } from '../hooks/useNominationManagement'

// ============================================================================
// Types
// ============================================================================

interface INominationCardProps {
    nominee: IGTLNomineeRecord
    onEdit: (id: string) => void
    onDelete: (id: string) => void
}

// ============================================================================
// Component
// ============================================================================

export const NominationCard: React.FC<INominationCardProps> = ({
    nominee,
    onEdit,
    onDelete,
}) => {
    const { t } = useTranslation()

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/30">
                        <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {nominee.name}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {nominee.relationship}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
                        {nominee.sharePercent}%
                    </span>
                    <IconButton
                        icon={<Edit3 />}
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit(nominee.id)}
                        className="text-slate-400! hover:bg-slate-100! hover:text-slate-600! dark:hover:bg-slate-700! dark:hover:text-slate-300!"
                    />
                    <IconButton
                        icon={<Trash2 />}
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(nominee.id)}
                        className="text-slate-400! hover:bg-rose-50! hover:text-rose-500! dark:hover:bg-rose-900/20! dark:hover:text-rose-400!"
                    />
                </div>
            </div>

            {/* Minor nominee alert */}
            {nominee.isMinor && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 dark:bg-amber-900/10">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                        {t('gtl.nomination.minorNominee', 'Minor nominee')} —{' '}
                        {t('gtl.nomination.appointee', 'Appointee')}:{' '}
                        {nominee.appointeeName} ({nominee.appointeeRelationship}
                        )
                    </p>
                </div>
            )}

            {/* Contact info */}
            {(nominee.contactNumber || nominee.email) && (
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                    {nominee.contactNumber && (
                        <span>{nominee.contactNumber}</span>
                    )}
                    {nominee.email && <span>{nominee.email}</span>}
                </div>
            )}
        </div>
    )
}
