/**
 * RenewalAlertList Component
 *
 * Displays upcoming renewals sorted by urgency (days remaining).
 * Shows client name, policy, expiry date, days remaining, and status indicator.
 */
import React, { useMemo } from 'react'
import { Calendar, AlertTriangle, Clock, CheckCircle2 } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import type { IBrokerClient } from '../hooks/useBrokerDashboard'

// ============================================================================
// Types
// ============================================================================

interface IRenewalAlertListProps {
    clients: IBrokerClient[]
}

interface IRenewalItem {
    clientId: string
    companyName: string
    policyNumber: string
    renewalDate: string
    daysRemaining: number
    policyStatus: string
}

// ============================================================================
// Helpers
// ============================================================================

function getUrgencyConfig(
    days: number,
    t: (key: string, fallback: string) => string
): {
    icon: React.ReactNode
    label: string
    className: string
} {
    if (days < 0) {
        return {
            icon: <AlertTriangle className="h-3.5 w-3.5" />,
            label: t('ghi.brokerPortal.overdue', 'Overdue'),
            className:
                'text-rose-600 bg-rose-50 dark:text-rose-400 dark:bg-rose-900/30',
        }
    }
    if (days <= 30) {
        return {
            icon: <AlertTriangle className="h-3.5 w-3.5" />,
            label: t('ghi.brokerPortal.urgent', 'Urgent'),
            className:
                'text-rose-600 bg-rose-50 dark:text-rose-400 dark:bg-rose-900/30',
        }
    }
    if (days <= 60) {
        return {
            icon: <Clock className="h-3.5 w-3.5" />,
            label: t('ghi.brokerPortal.upcoming', 'Upcoming'),
            className:
                'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-900/30',
        }
    }
    return {
        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
        label: t('ghi.brokerPortal.onTrack', 'On Track'),
        className:
            'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/30',
    }
}

// ============================================================================
// Component
// ============================================================================

export const RenewalAlertList: React.FC<IRenewalAlertListProps> = ({
    clients,
}) => {
    const { t } = useTranslation()

    const renewalItems = useMemo<IRenewalItem[]>(() => {
        const now = new Date()
        return clients
            .map((c) => {
                const renewal = new Date(c.renewalDate)
                const diff = renewal.getTime() - now.getTime()
                return {
                    clientId: c.clientId,
                    companyName: c.companyName,
                    policyNumber: c.policyNumber,
                    renewalDate: c.renewalDate,
                    daysRemaining: Math.ceil(diff / (1000 * 60 * 60 * 24)),
                    policyStatus: c.policyStatus,
                }
            })
            .sort((a, b) => a.daysRemaining - b.daysRemaining)
    }, [clients])

    if (renewalItems.length === 0) {
        return (
            <div className="py-6 text-center text-sm text-slate-400">
                {t('ghi.brokerPortal.noRenewals', 'No upcoming renewals')}
            </div>
        )
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                <Calendar className="h-4 w-4 text-slate-400" />
                {t('ghi.brokerPortal.upcomingRenewals', 'Upcoming Renewals')}
            </h3>

            <div className="space-y-2">
                {renewalItems.map((item) => {
                    const urgency = getUrgencyConfig(item.daysRemaining, t)

                    return (
                        <div
                            key={item.clientId}
                            className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-700/50"
                        >
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {item.companyName}
                                </p>
                                <p className="text-xs text-slate-400">
                                    {item.policyNumber} |{' '}
                                    {t('ghi.brokerPortal.expires', 'Expires')}:{' '}
                                    {formatDate(item.renewalDate)}
                                </p>
                            </div>

                            <div className="ml-3 flex shrink-0 items-center gap-2">
                                {/* Days remaining */}
                                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                                    {item.daysRemaining > 0
                                        ? `${item.daysRemaining} ${t('ghi.brokerPortal.days', 'days')}`
                                        : t(
                                              'ghi.brokerPortal.overdue',
                                              'Overdue'
                                          )}
                                </span>

                                {/* Status badge */}
                                <span
                                    className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${urgency.className}`}
                                >
                                    {urgency.icon}
                                    {urgency.label}
                                </span>
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
