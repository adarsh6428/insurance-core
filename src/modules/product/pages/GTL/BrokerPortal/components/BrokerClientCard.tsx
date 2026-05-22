/**
 * BrokerClientCard Component (GTL)
 *
 * Client card with policy status, lives count, premium, and renewal info.
 */
import { Users, IndianRupee, Calendar, ChevronRight } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'

import type { IGTLBrokerClient } from '../hooks/useBrokerDashboard'

// ============================================================================
// Types
// ============================================================================

interface IBrokerClientCardProps {
    client: IGTLBrokerClient
    onClick?: () => void
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_CLASSES: Record<string, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    LAPSED: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    RENEWAL_DUE:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
}

const STATUS_LABELS: Record<string, string> = {
    ACTIVE: 'Active',
    LAPSED: 'Lapsed',
    RENEWAL_DUE: 'Renewal Due',
}

// ============================================================================
// Component
// ============================================================================

export const BrokerClientCard: React.FC<IBrokerClientCardProps> = ({
    client,
    onClick,
}) => {
    const { t } = useTranslation()

    return (
        <div
            onClick={onClick}
            className={
                'rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800 ' +
                (onClick
                    ? 'cursor-pointer transition-all hover:shadow-md hover:border-slate-300 dark:hover:border-slate-600'
                    : '')
            }
        >
            <div className="flex items-start justify-between">
                <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {client.companyName}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {client.policyNumber} &middot; {client.planName}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_CLASSES[client.status] || STATUS_CLASSES.ACTIVE}`}
                    >
                        {STATUS_LABELS[client.status] || client.status}
                    </span>
                    {onClick && (
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                    )}
                </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3">
                <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-blue-500" />
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('gtl.brokerPortal.lives', 'Lives')}
                        </p>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {client.totalLives}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1.5">
                    <IndianRupee className="h-3.5 w-3.5 text-emerald-500" />
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('gtl.brokerPortal.premium', 'Premium')}
                        </p>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {formatAmount(client.annualPremium)}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-amber-500" />
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('gtl.brokerPortal.renewal', 'Renewal')}
                        </p>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {formatDate(client.renewalDate)}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
