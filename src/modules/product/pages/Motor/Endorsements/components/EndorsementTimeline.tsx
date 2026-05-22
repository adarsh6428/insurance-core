import React from 'react'
import { CheckCircle2, Clock, Loader2 } from 'lucide-react'

import { formatDate } from '@/utils/formatters'
import { useTranslation } from '@/context/LanguageContext'

import type { IMotorTimelineEvent } from '../../types/motor.types'

interface IEndorsementTimelineProps {
    events: IMotorTimelineEvent[]
}

const STATUS_CONFIG: Record<
    IMotorTimelineEvent['status'],
    { Icon: React.ElementType; iconClass: string; lineClass: string }
> = {
    COMPLETED: {
        Icon: CheckCircle2,
        iconClass: 'text-emerald-500 dark:text-emerald-400',
        lineClass: 'bg-emerald-200 dark:bg-emerald-800',
    },
    IN_PROGRESS: {
        Icon: Loader2,
        iconClass: 'text-blue-500 dark:text-blue-400 animate-spin',
        lineClass: 'bg-blue-200 dark:bg-blue-800',
    },
    PENDING: {
        Icon: Clock,
        iconClass: 'text-slate-400 dark:text-slate-500',
        lineClass: 'bg-slate-200 dark:bg-slate-700',
    },
}

export const EndorsementTimeline: React.FC<IEndorsementTimelineProps> = ({
    events,
}) => {
    const { t } = useTranslation()

    if (events.length === 0) {
        return (
            <div className="text-center py-10 text-slate-400 dark:text-slate-500 text-sm">
                {t('motor.endorsement.noTimeline', 'No timeline events found.')}
            </div>
        )
    }

    return (
        <div className="flow-root">
            <ul className="-mb-8">
                {events.map((event, idx) => {
                    const isLast = idx === events.length - 1
                    const { Icon, iconClass, lineClass } =
                        STATUS_CONFIG[event.status]

                    return (
                        <li key={event.id}>
                            <div className="relative pb-8">
                                {!isLast && (
                                    <span
                                        className={`absolute left-4 top-4 -ml-px h-full w-0.5 ${lineClass}`}
                                        aria-hidden
                                    />
                                )}
                                <div className="relative flex gap-4">
                                    <div className="flex items-start">
                                        <div className="h-8 w-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                                            <Icon
                                                className={`w-4 h-4 ${iconClass}`}
                                            />
                                        </div>
                                    </div>
                                    <div className="min-w-0 flex-1 pt-1">
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                {event.title}
                                            </p>
                                            {event.date && (
                                                <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
                                                    {formatDate(event.date)}
                                                </span>
                                            )}
                                        </div>
                                        {event.description && (
                                            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                                                {event.description}
                                            </p>
                                        )}
                                        {event.actor && (
                                            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                                                {t(
                                                    'motor.endorsement.by',
                                                    'By'
                                                )}{' '}
                                                {event.actor}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}
