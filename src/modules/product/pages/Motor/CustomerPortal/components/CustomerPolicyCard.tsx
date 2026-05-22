import { FileText, Shield } from 'lucide-react'
import React from 'react'

import { formatCurrencyByCode } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import type { IMotorCustomerPolicy } from '../hooks/useMotorCustomerPortal'

// ============ TYPES ============

type MotorPolicyStatus = IMotorCustomerPolicy['policyStatus']

export interface ICustomerPolicyCardProps {
    policy: IMotorCustomerPolicy
    onView: () => void
    onFileClaim: () => void
    onDocuments: () => void
}

// ============ HELPERS ============

const STATUS_CONFIG: Record<
    MotorPolicyStatus,
    { label: string; color: string }
> = {
    INFORCE: {
        label: 'In Force',
        color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    },
    EXPIRED: {
        label: 'Expired',
        color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    },
    LAPSED: {
        label: 'Lapsed',
        color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    },
    CANCELLED: {
        label: 'Cancelled',
        color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    },
    PENDING_ISSUANCE: {
        label: 'Pending',
        color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    },
    SUSPENDED: {
        label: 'Suspended',
        color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    },
}

const getExpiryLabel = (days: number): string => {
    if (days < 0) return `Expired ${Math.abs(days)}d ago`
    if (days === 0) return 'Expires today'
    return `${days} days left`
}

// ============ COMPONENT ============

export const CustomerPolicyCard: React.FC<ICustomerPolicyCardProps> = ({
    policy,
    onView,
    onFileClaim,
    onDocuments,
}) => {
    const { t } = useTranslation()
    const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)
    const statusCfg = STATUS_CONFIG[policy.policyStatus]
    const isActive = policy.policyStatus === 'INFORCE'

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex flex-col gap-3 hover:shadow-md transition-shadow">
            {/* Header */}
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusCfg.color}`}
                    >
                        {statusCfg.label}
                    </span>
                </div>
                {policy.openClaims > 0 && (
                    <span className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 px-2 py-0.5 rounded-full font-medium">
                        {policy.openClaims}{' '}
                        {t('motor.customer.policy.openClaim', 'open claim')}
                        {policy.openClaims > 1 ? 's' : ''}
                    </span>
                )}
            </div>

            {/* Vehicle info */}
            <div>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100 font-mono tracking-wide">
                    {policy.registrationNumber}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                    {policy.makeModel}
                </p>
            </div>

            {/* Policy details */}
            <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {policy.policyNumber}
                    </p>
                </div>
                <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('motor.customer.policy.expiry', 'Expiry')}:{' '}
                        {policy.policyEndDate}
                    </p>
                    <span
                        className={`text-xs font-medium ${
                            policy.daysToExpiry < 0
                                ? 'text-red-500'
                                : policy.daysToExpiry <= 30
                                  ? 'text-amber-500'
                                  : 'text-slate-500 dark:text-slate-400'
                        }`}
                    >
                        {getExpiryLabel(policy.daysToExpiry)}
                    </span>
                </div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {fmt(policy.totalPremium)}{' '}
                    <span className="text-xs font-normal text-slate-400">
                        {t('motor.customer.policy.premium', 'premium')}
                    </span>
                </p>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 pt-1 border-t border-slate-100 dark:border-slate-700">
                <button
                    type="button"
                    onClick={onView}
                    className="flex-1 text-xs font-medium py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                >
                    {t('motor.customer.policy.view', 'View Policy')}
                </button>
                {isActive && (
                    <button
                        type="button"
                        onClick={onFileClaim}
                        className="flex-1 text-xs font-medium py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 dark:text-amber-400 transition-colors"
                    >
                        {t('motor.customer.policy.fileClaim', 'File Claim')}
                    </button>
                )}
                <button
                    type="button"
                    onClick={onDocuments}
                    className="flex-1 text-xs font-medium py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-300 transition-colors"
                >
                    {t('motor.customer.policy.documents', 'Documents')}
                </button>
            </div>
        </div>
    )
}
