/**
 * ClaimTimelineTab
 * Vertical timeline for claim lifecycle events.
 */

import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { IMotorTimelineEvent } from '../../types/motor.types'

// ─── Props ────────────────────────────────────────────────────────────────────

interface ClaimTimelineTabProps {
    events: IMotorTimelineEvent[]
}

// ─── Status Color Helpers ─────────────────────────────────────────────────────

const getStatusDotColor = (status: IMotorTimelineEvent['status']) => {
    if (status === 'COMPLETED') return 'bg-emerald-500'
    if (status === 'IN_PROGRESS') return 'bg-blue-500 animate-pulse'
    return 'bg-gray-300 dark:bg-slate-600'
}

const getTypeAccentColor = (type: IMotorTimelineEvent['type']) => {
    switch (type) {
        case 'CLAIM':
            return 'text-violet-600 dark:text-violet-400'
        case 'INSPECTION':
            return 'text-orange-600 dark:text-orange-400'
        case 'ISSUANCE':
            return 'text-blue-600 dark:text-blue-400'
        case 'ENDORSEMENT':
            return 'text-amber-600 dark:text-amber-400'
        case 'RENEWAL':
            return 'text-emerald-600 dark:text-emerald-400'
        case 'PREMIUM':
            return 'text-green-600 dark:text-green-400'
        case 'SERVICE':
            return 'text-slate-600 dark:text-slate-400'
        default:
            return 'text-gray-600 dark:text-gray-400'
    }
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ClaimTimelineTab: React.FC<ClaimTimelineTabProps> = ({
    events,
}) => {
    const { t } = useTranslation()

    if (events.length === 0) {
        return (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-12 text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t(
                        'motor.claims.timeline.empty',
                        'No timeline events yet.'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
            <div className="flow-root">
                <ul className="-mb-8">
                    {events.map((event, index) => {
                        const isLast = index === events.length - 1
                        return (
                            <li key={event.id}>
                                <div className="relative pb-8">
                                    {!isLast && (
                                        <span
                                            className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-gray-200 dark:bg-slate-700"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <div className="relative flex items-start space-x-3">
                                        {/* Dot */}
                                        <div className="relative flex h-8 w-8 items-center justify-center">
                                            <div
                                                className={`h-3 w-3 rounded-full ring-4 ring-white dark:ring-slate-800 ${getStatusDotColor(event.status)}`}
                                            />
                                        </div>
                                        {/* Content */}
                                        <div className="min-w-0 flex-1 pt-1.5">
                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                                    {event.title}
                                                </p>
                                                <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
                                                    {event.date}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                                {event.description}
                                            </p>
                                            <div className="mt-1.5 flex items-center gap-2">
                                                <span
                                                    className={`text-xs font-medium uppercase tracking-wide ${getTypeAccentColor(event.type)}`}
                                                >
                                                    {event.type}
                                                </span>
                                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                                    &bull; {event.actor}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            </div>
        </div>
    )
}
