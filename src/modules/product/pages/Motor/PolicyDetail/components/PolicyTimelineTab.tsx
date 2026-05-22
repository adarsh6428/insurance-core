/**
 * PolicyTimelineTab
 *
 * Vertical lifecycle timeline — issuance, endorsements,
 * claims, renewals, premiums, inspections, service events.
 */
import {
    Shield,
    FileText,
    AlertCircle,
    RefreshCw,
    IndianRupee,
    Search,
    Settings,
    CheckCircle2,
    Clock,
    Loader2,
} from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import type { IMotorTimelineEvent } from '../../types/motor.types'

// ============================================================================
// Event Config
// ============================================================================

type TimelineEventType = IMotorTimelineEvent['type']

const EVENT_CONFIG: Record<
    TimelineEventType,
    { icon: React.ReactNode; bgComplete: string; textComplete: string }
> = {
    ISSUANCE: {
        icon: <Shield className="h-4 w-4" />,
        bgComplete: 'bg-blue-100 dark:bg-blue-900/30',
        textComplete: 'text-blue-700 dark:text-blue-400',
    },
    ENDORSEMENT: {
        icon: <FileText className="h-4 w-4" />,
        bgComplete: 'bg-violet-100 dark:bg-violet-900/30',
        textComplete: 'text-violet-700 dark:text-violet-400',
    },
    CLAIM: {
        icon: <AlertCircle className="h-4 w-4" />,
        bgComplete: 'bg-orange-100 dark:bg-orange-900/30',
        textComplete: 'text-orange-700 dark:text-orange-400',
    },
    RENEWAL: {
        icon: <RefreshCw className="h-4 w-4" />,
        bgComplete: 'bg-green-100 dark:bg-green-900/30',
        textComplete: 'text-green-700 dark:text-green-400',
    },
    PREMIUM: {
        icon: <IndianRupee className="h-4 w-4" />,
        bgComplete: 'bg-emerald-100 dark:bg-emerald-900/30',
        textComplete: 'text-emerald-700 dark:text-emerald-400',
    },
    INSPECTION: {
        icon: <Search className="h-4 w-4" />,
        bgComplete: 'bg-amber-100 dark:bg-amber-900/30',
        textComplete: 'text-amber-700 dark:text-amber-400',
    },
    SERVICE: {
        icon: <Settings className="h-4 w-4" />,
        bgComplete: 'bg-slate-100 dark:bg-slate-700',
        textComplete: 'text-slate-700 dark:text-slate-300',
    },
}

const STATUS_ICON: Record<IMotorTimelineEvent['status'], React.ReactNode> = {
    COMPLETED: <CheckCircle2 className="h-3 w-3 text-emerald-500" />,
    PENDING: <Clock className="h-3 w-3 text-amber-500" />,
    IN_PROGRESS: <Loader2 className="h-3 w-3 text-blue-500" />,
}

// ============================================================================
// Component
// ============================================================================

interface IPolicyTimelineTabProps {
    events: IMotorTimelineEvent[]
}

export const PolicyTimelineTab: React.FC<IPolicyTimelineTabProps> = ({
    events,
}) => {
    const { t } = useTranslation()

    const sortedEvents = [...events].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    )

    if (sortedEvents.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <Clock className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t(
                        'motor.policyDetail.noTimeline',
                        'No timeline events yet.'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <h3 className="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-200">
                {t(
                    'motor.policyDetail.policyTimeline',
                    'Policy Lifecycle Timeline'
                )}
            </h3>
            <div className="space-y-4">
                {sortedEvents.map((event, idx) => {
                    const config =
                        EVENT_CONFIG[event.type] || EVENT_CONFIG.SERVICE
                    const isComplete = event.status === 'COMPLETED'

                    return (
                        <div key={event.id} className="flex gap-3">
                            {/* Timeline node */}
                            <div className="flex flex-col items-center">
                                <div
                                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${
                                        isComplete
                                            ? config.bgComplete
                                            : 'bg-slate-100 dark:bg-slate-700'
                                    }`}
                                >
                                    <span
                                        className={
                                            isComplete
                                                ? config.textComplete
                                                : 'text-slate-400'
                                        }
                                    >
                                        {config.icon}
                                    </span>
                                </div>
                                {idx < sortedEvents.length - 1 && (
                                    <div
                                        className={`mt-1 w-0.5 flex-1 min-h-[16px] ${
                                            isComplete
                                                ? 'bg-primary-300 dark:bg-primary-600'
                                                : 'bg-slate-200 dark:bg-slate-700'
                                        }`}
                                    />
                                )}
                            </div>

                            {/* Content */}
                            <div className="pb-4 flex-1">
                                <div className="flex items-center gap-2">
                                    <p
                                        className={`text-sm font-medium ${
                                            isComplete
                                                ? 'text-slate-800 dark:text-slate-200'
                                                : 'text-slate-400 dark:text-slate-500'
                                        }`}
                                    >
                                        {event.title}
                                    </p>
                                    {STATUS_ICON[event.status]}
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    {event.description}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <p className="text-xs text-slate-400 dark:text-slate-500">
                                        {formatDate(event.date)}
                                    </p>
                                    {event.actor && (
                                        <>
                                            <span className="text-xs text-slate-300 dark:text-slate-600">
                                                ·
                                            </span>
                                            <p className="text-xs text-slate-400 dark:text-slate-500">
                                                {event.actor}
                                            </p>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
