/**
 * BrokerClientCard Component
 *
 * Displays a single client card with company name, policy number,
 * status badge, lives count, premium, renewal date, and days-to-renewal badge.
 */
import React from 'react'
import { Users, Calendar, IndianRupee, ChevronRight } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'

import type { IBrokerClient } from '../hooks/useBrokerDashboard'

// ============================================================================
// Types
// ============================================================================

interface IBrokerClientCardProps {
    client: IBrokerClient
    onSelect?: (clientId: string) => void
}

// ============================================================================
// Status config
// ============================================================================

const STATUS_CONFIG: Record<
    string,
    { labelKey: string; labelFallback: string; className: string }
> = {
    ACTIVE: {
        labelKey: 'ghi.brokerPortal.statusActive',
        labelFallback: 'Active',
        className:
            'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    },
    EXPIRED: {
        labelKey: 'ghi.brokerPortal.statusExpired',
        labelFallback: 'Expired',
        className:
            'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
    },
    IN_RENEWAL: {
        labelKey: 'ghi.brokerPortal.statusInRenewal',
        labelFallback: 'In Renewal',
        className:
            'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    },
    PENDING: {
        labelKey: 'ghi.brokerPortal.statusPending',
        labelFallback: 'Pending',
        className:
            'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    },
}

// ============================================================================
// Helpers
// ============================================================================

function getDaysToRenewal(renewalDate: string): number {
    const now = new Date()
    const renewal = new Date(renewalDate)
    const diff = renewal.getTime() - now.getTime()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

function getRenewalBadge(
    days: number,
    t: (key: string, fallback: string) => string
): { label: string; className: string } {
    if (days < 0) {
        return {
            label: t('ghi.brokerPortal.overdue', 'Overdue'),
            className:
                'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400',
        }
    }
    if (days <= 30) {
        return {
            label: `${days}d`,
            className:
                'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400',
        }
    }
    if (days <= 60) {
        return {
            label: `${days}d`,
            className:
                'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
        }
    }
    return {
        label: `${days}d`,
        className:
            'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    }
}

// ============================================================================
// Component
// ============================================================================

export const BrokerClientCard: React.FC<IBrokerClientCardProps> = ({
    client,
    onSelect,
}) => {
    const { t } = useTranslation()
    const statusCfg =
        STATUS_CONFIG[client.policyStatus] || STATUS_CONFIG.PENDING
    const daysToRenewal = getDaysToRenewal(client.renewalDate)
    const renewalBadge = getRenewalBadge(daysToRenewal, t)

    return (
        <button
            type="button"
            onClick={() => onSelect?.(client.clientId)}
            className={
                'flex w-full flex-col rounded-xl border border-slate-200 bg-white p-4 text-left ' +
                'shadow-sm transition-all hover:shadow-md hover:border-slate-300 ' +
                'dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600'
            }
        >
            {/* Header row */}
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {client.companyName}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {client.policyNumber}
                    </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusCfg.className}`}
                    >
                        {t(statusCfg.labelKey, statusCfg.labelFallback)}
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
            </div>

            {/* Info row */}
            <div className="mt-3 grid grid-cols-3 gap-3">
                <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('ghi.brokerPortal.lives', 'Lives')}
                        </p>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {client.lives}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1.5">
                    <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('ghi.brokerPortal.premium', 'Premium')}
                        </p>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {formatAmount(client.premium)}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('ghi.brokerPortal.renewal', 'Renewal')}
                        </p>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {formatDate(client.renewalDate)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Renewal urgency badge */}
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-700">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                    {client.planName}
                </span>
                <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${renewalBadge.className}`}
                >
                    {renewalBadge.label}
                </span>
            </div>
        </button>
    )
}
