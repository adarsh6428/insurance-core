/**
 * ApplicationTimeline - Professional timeline component for insurance applications
 *
 * Features:
 * - Professional insurance/fintech aesthetic with animated elements
 * - Full dark mode support with Tailwind dark: classes
 * - i18n support via react-i18next
 * - Different icons and colors for each event type (system, comment, approval, rejection, warning)
 * - Smooth entry animations for timeline items
 * - Animated connecting lines
 * - Improved loading skeleton
 * - Mobile responsive
 * - Accessibility: proper roles and aria attributes
 */
import { clsx } from 'clsx'
import {
    Clock,
    MessageSquare,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Activity,
} from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

// Types
export interface TimelineEvent {
    id: number | string
    action: string
    by: string
    at: string
    type: 'system' | 'comment' | 'approval' | 'rejection' | 'warning'
}

export interface ApplicationTimelineProps {
    /** Array of timeline events to display */
    events: TimelineEvent[]
    /** Show loading skeleton state */
    isLoading?: boolean
    /** Message to display when there are no events */
    emptyMessage?: string
    /** Additional CSS classes */
    className?: string
}

// Event type configuration for icons and colors
const eventTypeConfig = {
    system: {
        icon: Clock,
        bgLight: 'bg-slate-100',
        bgDark: 'dark:bg-slate-700',
        iconColor: 'text-slate-600 dark:text-slate-400',
        lineColor: 'bg-slate-200 dark:bg-slate-700',
        dotGlow: 'bg-slate-400/20 dark:bg-slate-500/20',
    },
    comment: {
        icon: MessageSquare,
        bgLight: 'bg-blue-100',
        bgDark: 'dark:bg-blue-900',
        iconColor: 'text-blue-600 dark:text-blue-400',
        lineColor: 'bg-blue-200 dark:bg-blue-800',
        dotGlow: 'bg-blue-400/20 dark:bg-blue-500/20',
    },
    approval: {
        icon: CheckCircle2,
        bgLight: 'bg-emerald-100',
        bgDark: 'dark:bg-emerald-900',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        lineColor: 'bg-emerald-200 dark:bg-emerald-800',
        dotGlow: 'bg-emerald-400/20 dark:bg-emerald-500/20',
    },
    rejection: {
        icon: XCircle,
        bgLight: 'bg-red-100',
        bgDark: 'dark:bg-red-900',
        iconColor: 'text-red-600 dark:text-red-400',
        lineColor: 'bg-red-200 dark:bg-red-800',
        dotGlow: 'bg-red-400/20 dark:bg-red-500/20',
    },
    warning: {
        icon: AlertTriangle,
        bgLight: 'bg-amber-100',
        bgDark: 'dark:bg-amber-900',
        iconColor: 'text-amber-600 dark:text-amber-400',
        lineColor: 'bg-amber-200 dark:bg-amber-800',
        dotGlow: 'bg-amber-400/20 dark:bg-amber-500/20',
    },
}

// Animation delay classes for staggered entry
const getAnimationDelay = (index: number): string => {
    const delays = [
        'animate-delay-1',
        'animate-delay-2',
        'animate-delay-3',
        'animate-delay-4',
        'animate-delay-5',
        'animate-delay-6',
    ]
    return delays[index % delays.length] || ''
}

/**
 * Loading skeleton for timeline items
 */
const TimelineSkeleton: React.FC = () => {
    const { t } = useTranslation()
    return (
        <div
            className="space-y-4"
            role="status"
            aria-label={t('common.loading')}
        >
            {[1, 2, 3].map((item, idx) => (
                <div
                    key={item}
                    className={clsx(
                        'flex gap-4 animate-fade-in-stable',
                        getAnimationDelay(idx)
                    )}
                >
                    {/* Icon skeleton */}
                    <div className="flex flex-col items-center">
                        <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse" />
                        {idx < 2 && (
                            <div className="w-0.5 flex-1 min-h-[48px] mt-2 bg-slate-200 dark:bg-slate-700 animate-pulse" />
                        )}
                    </div>

                    {/* Content skeleton */}
                    <div className="flex-1 pb-6 space-y-2">
                        <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                        <div className="h-4 w-1/2 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                    </div>
                </div>
            ))}
            <span className="sr-only">{t('common.loading')}</span>
        </div>
    )
}

/**
 * Empty state component
 */
const EmptyState: React.FC<{ message: string }> = ({ message }) => {
    return (
        <div className="flex flex-col items-center justify-center py-12 animate-fade-in-stable">
            <div className="relative mb-4">
                {/* Background glow */}
                <div className="absolute inset-0 bg-primary-500-10 rounded-full blur-xl pointer-events-none" />
                {/* Icon container */}
                <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center shadow-inner">
                    <Activity className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                </div>
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-sm text-center max-w-xs">
                {message}
            </p>
        </div>
    )
}

/**
 * Single timeline item component
 */
const TimelineItem: React.FC<{
    event: TimelineEvent
    isLast: boolean
    index: number
}> = ({ event, isLast, index }) => {
    const config = eventTypeConfig[event.type] || eventTypeConfig.system
    const Icon = config.icon

    return (
        <div
            className={clsx(
                'flex gap-4 group animate-fade-in-stable',
                getAnimationDelay(index)
            )}
        >
            {/* Icon and connecting line */}
            <div className="flex flex-col items-center relative">
                {/* Glow effect behind icon */}
                <div
                    className={clsx(
                        'absolute w-12 h-12 rounded-full blur-md transition-opacity duration-300',
                        'opacity-0 group-hover:opacity-100',
                        config.dotGlow
                    )}
                />

                {/* Icon circle */}
                <div
                    className={clsx(
                        'relative w-10 h-10 rounded-full flex items-center justify-center',
                        'transition-all duration-300 ease-out',
                        'group-hover:scale-110 group-hover:shadow-md',
                        config.bgLight,
                        config.bgDark
                    )}
                >
                    <Icon className={clsx('w-5 h-5', config.iconColor)} />
                </div>

                {/* Connecting line */}
                {!isLast && (
                    <div className="relative w-0.5 flex-1 min-h-[24px] mt-2">
                        {/* Base line */}
                        <div
                            className={clsx(
                                'absolute inset-0 w-full rounded-full',
                                'bg-slate-200 dark:bg-slate-700'
                            )}
                        />
                        {/* Animated gradient overlay */}
                        <div
                            className={clsx(
                                'absolute inset-0 w-full rounded-full',
                                'bg-gradient-to-b from-transparent via-primary-300-50 to-transparent dark:via-slate-500',
                                'opacity-0 group-hover:opacity-100',
                                'transition-opacity duration-500'
                            )}
                        />
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="flex-1 pb-6 min-w-0">
                <div
                    className={clsx(
                        'bg-white dark:bg-slate-800',
                        'border border-slate-200/80 dark:border-slate-700/80',
                        'rounded-xl rounded-tl-md',
                        'px-4 py-3',
                        'transition-all duration-300 ease-out',
                        'group-hover:border-primary-200 dark:group-hover:border-slate-600',
                        'group-hover:shadow-sm group-hover:bg-slate-50 dark:group-hover:bg-slate-700'
                    )}
                >
                    {/* Action text */}
                    <p className="font-medium text-gray-900 dark:text-gray-100 text-sm leading-relaxed">
                        {event.action}
                    </p>

                    {/* Meta info: user and time */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5">
                        <span className="text-xs font-medium text-primary-600 dark:text-primary-400">
                            {event.by}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600 text-xs">
                            |
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            {event.at}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    )
}

/**
 * ApplicationTimeline - Main component
 *
 * Displays a vertical timeline of application events with different
 * visual styles based on event type (system, comment, approval, rejection, warning).
 *
 * @example
 * ```tsx
 * <ApplicationTimeline
 *   events={[
 *     { id: 1, action: 'Application submitted', by: 'John Doe', at: '2024-01-15 10:30 AM', type: 'system' },
 *     { id: 2, action: 'Approved by underwriter', by: 'Jane Smith', at: '2024-01-16 02:00 PM', type: 'approval' },
 *   ]}
 * />
 * ```
 */
export const ApplicationTimeline: React.FC<ApplicationTimelineProps> = ({
    events,
    isLoading = false,
    emptyMessage,
    className,
}) => {
    const { t } = useTranslation()

    // Default empty message with i18n
    const defaultEmptyMessage =
        emptyMessage || t('timeline.noEvents', 'No timeline events yet')

    // Loading state
    if (isLoading) {
        return (
            <div className={clsx('w-full', className)}>
                <TimelineSkeleton />
            </div>
        )
    }

    // Empty state
    if (!events || events.length === 0) {
        return (
            <div className={clsx('w-full', className)}>
                <EmptyState message={defaultEmptyMessage} />
            </div>
        )
    }

    // Timeline with events
    return (
        <div
            className={clsx('w-full space-y-0', className)}
            role="list"
            aria-label={t(
                'timeline.applicationTimeline',
                'Application Timeline'
            )}
        >
            {events.map((event, idx) => (
                <TimelineItem
                    key={event.id}
                    event={event}
                    isLast={idx === events.length - 1}
                    index={idx}
                />
            ))}
        </div>
    )
}

export default ApplicationTimeline
