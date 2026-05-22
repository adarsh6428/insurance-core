/**
 * RenewalAlertList Component (GTL)
 *
 * Renewal alerts sorted by urgency for broker dashboard.
 */
import { AlertTriangle, Clock, CheckCircle2 } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import type { IGTLBrokerClient } from '../hooks/useBrokerDashboard'

// ============================================================================
// Types
// ============================================================================

interface IRenewalAlertListProps {
    clients: IGTLBrokerClient[]
}

// ============================================================================
// Helpers
// ============================================================================

function getDaysUntilRenewal(renewalDate: string): number {
    const now = new Date()
    const renewal = new Date(renewalDate)
    const diffMs = renewal.getTime() - now.getTime()
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

function getUrgencyClass(days: number): {
    icon: React.ReactNode
    textClass: string
    bgClass: string
} {
    if (days < 0) {
        return {
            icon: <AlertTriangle className="h-4 w-4 text-rose-500" />,
            textClass: 'text-rose-700 dark:text-rose-400',
            bgClass: 'bg-rose-50 dark:bg-rose-900/10',
        }
    }
    if (days <= 30) {
        return {
            icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
            textClass: 'text-amber-700 dark:text-amber-400',
            bgClass: 'bg-amber-50 dark:bg-amber-900/10',
        }
    }
    if (days <= 90) {
        return {
            icon: <Clock className="h-4 w-4 text-blue-500" />,
            textClass: 'text-blue-700 dark:text-blue-400',
            bgClass: 'bg-blue-50 dark:bg-blue-900/10',
        }
    }
    return {
        icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
        textClass: 'text-emerald-700 dark:text-emerald-400',
        bgClass: 'bg-emerald-50 dark:bg-emerald-900/10',
    }
}

// ============================================================================
// Component
// ============================================================================

export const RenewalAlertList: React.FC<IRenewalAlertListProps> = ({
    clients,
}) => {
    const { t } = useTranslation()

    const sorted = [...clients].sort((a, b) => {
        return (
            getDaysUntilRenewal(a.renewalDate) -
            getDaysUntilRenewal(b.renewalDate)
        )
    })

    if (sorted.length === 0) {
        return (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('gtl.brokerPortal.noRenewals', 'No upcoming renewals.')}
            </p>
        )
    }

    return (
        <div className="space-y-2">
            {sorted.map((client) => {
                const days = getDaysUntilRenewal(client.renewalDate)
                const urgency = getUrgencyClass(days)

                return (
                    <div
                        key={client.clientId}
                        className={`flex items-center justify-between rounded-lg px-3 py-2.5 ${urgency.bgClass}`}
                    >
                        <div className="flex items-center gap-2.5">
                            {urgency.icon}
                            <div>
                                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                                    {client.companyName}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t(
                                        'gtl.brokerPortal.renewalDate',
                                        'Renewal'
                                    )}
                                    : {formatDate(client.renewalDate)}
                                </p>
                            </div>
                        </div>
                        <span
                            className={`text-xs font-bold ${urgency.textClass}`}
                        >
                            {days < 0
                                ? t('gtl.brokerPortal.overdue', 'Overdue')
                                : `${days} ${t('gtl.brokerPortal.daysLeft', 'days')}`}
                        </span>
                    </div>
                )
            })}
        </div>
    )
}
