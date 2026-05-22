/**
 * WorkspaceListItem - Generic list item card for workspace items
 */
import React from 'react'
import { Clock } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { formatDistanceToNow, parseISO } from 'date-fns'
import type { WorkspaceListItemProps } from './types'

export const WorkspaceListItem: React.FC<WorkspaceListItemProps> = ({
    primaryId,
    primaryName,
    statusBadge,
    typeBadge,
    secondaryInfo,
    assignmentInfo,
    actions,
    onIdClick,
    animationDelay = 0,
    className,
}) => {
    const { t } = useTranslation()

    // Format assignment date
    const formatAssignmentDate = (dateString?: string) => {
        if (!dateString) return null
        try {
            return formatDistanceToNow(parseISO(dateString), {
                addSuffix: true,
            })
        } catch {
            return dateString
        }
    }

    const assignedTimeAgo = formatAssignmentDate(assignmentInfo?.assignedOn)

    return (
        <div
            className={clsx(
                'p-4 md:p-5',
                'hover:bg-gray-50/80 dark:hover:bg-slate-700/30',
                'transition-all duration-200',
                'animate-fade-in',
                className
            )}
            style={{ animationDelay: `${animationDelay}ms` }}
        >
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Left: Main content */}
                <div className="flex-1 min-w-0">
                    {/* Header row: ID + Badges */}
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                        {/* Primary ID (clickable link) */}
                        {onIdClick ? (
                            <button
                                type="button"
                                onClick={onIdClick}
                                className="font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 hover:underline"
                            >
                                {primaryId}
                            </button>
                        ) : (
                            <span className="font-semibold text-primary-600 dark:text-primary-400">
                                {primaryId}
                            </span>
                        )}

                        {/* Type/Source badge */}
                        {typeBadge}

                        {/* Status badge */}
                        {statusBadge}
                    </div>

                    {/* Primary name (customer/payee) */}
                    <p className="text-base font-medium text-gray-900 dark:text-gray-100 truncate">
                        {primaryName}
                    </p>

                    {/* Secondary info row */}
                    {secondaryInfo && secondaryInfo.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-sm text-gray-500 dark:text-gray-400">
                            {secondaryInfo.map((info, index) => (
                                <span
                                    key={index}
                                    className="flex items-center gap-1.5"
                                >
                                    {info.icon}
                                    {info.label && (
                                        <span className="text-gray-400 dark:text-gray-500">
                                            {info.label}:
                                        </span>
                                    )}
                                    <span>{info.value}</span>
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Assignment info */}
                    {assignedTimeAgo && (
                        <div className="flex items-center gap-1.5 mt-2 text-xs text-gray-400 dark:text-gray-500">
                            <Clock className="w-3 h-3" />
                            <span>{assignedTimeAgo}</span>
                            {assignmentInfo?.assignedBy && (
                                <>
                                    <span>•</span>
                                    <span>
                                        {t(
                                            'workspace.assignedBy',
                                            'Assigned by'
                                        )}{' '}
                                        {assignmentInfo.assignedBy}
                                    </span>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 sm:shrink-0">
                    {actions}
                </div>
            </div>
        </div>
    )
}
