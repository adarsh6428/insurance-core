/**
 * PolicyHeader - Header card for policy detail page
 * Shows policy ID, status, product/LOB info, customer, quick stats, and refresh
 */
import React from 'react'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/Badge'
import { formatCurrency } from '@/constants/currency'
import { type PolicyDetail, getBasePlan } from '@/types/policy.types'
import type { TFunction } from '@/context/LanguageContext'

interface StatusOption {
    label?: string
    variant?: string
    backgroundColor?: string
    color?: string
}

interface PolicyHeaderProps {
    policy: PolicyDetail
    lobName: string
    subLobName: string
    productName: string
    statusOpt: StatusOption | undefined
    t: TFunction
    onBack: () => void
    onRefresh: () => void
    isRefreshing: boolean
    isFetching: boolean
}

export const PolicyHeader: React.FC<PolicyHeaderProps> = ({
    policy,
    lobName,
    subLobName,
    productName,
    statusOpt,
    t,
    onBack,
    onRefresh,
    isRefreshing,
    isFetching,
}) => {
    return (
        <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
            {/* Top gradient line */}
            <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-primary-400 via-secondary-400 to-primary-500 pointer-events-none" />
            {/* Subtle dot pattern */}
            <div className="absolute inset-0 opacity-[0.015] dark:opacity-[0.03] pointer-events-none">
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                        backgroundSize: '32px 32px',
                    }}
                />
            </div>
            {/* Decorative blur */}
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-linear-to-br from-secondary-400/10 to-transparent rounded-full blur-2xl pointer-events-none" />

            <div className="relative p-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 sm:gap-6">
                    {/* Left side - Title and info */}
                    <div className="flex items-start gap-4">
                        <IconButton
                            variant="outline"
                            size="md"
                            onClick={onBack}
                            icon={<ArrowLeft />}
                            aria-label={t('common.back', 'Back')}
                            className="shrink-0"
                        />
                        <div className="min-w-0">
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                    {policy.policyid}
                                </h1>
                                <StatusBadge
                                    status={policy.policystatus}
                                    label={
                                        statusOpt?.label ||
                                        policy.policystatusname
                                    }
                                    variant={
                                        statusOpt?.variant as
                                            | 'default'
                                            | 'primary'
                                            | 'secondary'
                                            | 'success'
                                            | 'warning'
                                            | 'danger'
                                            | 'info'
                                            | undefined
                                    }
                                    backgroundColor={statusOpt?.backgroundColor}
                                    textColor={statusOpt?.color}
                                />
                            </div>
                            <div className="flex items-center gap-2 mt-2 flex-wrap text-sm text-slate-500 dark:text-slate-400">
                                <span className="font-medium text-slate-600 dark:text-slate-300">
                                    {productName ||
                                        policy.productname ||
                                        String(policy.productid)}
                                </span>
                                <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                <span>{lobName || policy.lob}</span>
                                <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                <span>
                                    {policy.customerdetails?.basicdetails
                                        ?.fullname || '-'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Right side - Quick stats and refresh */}
                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-3">
                        {/* Quick Stats */}
                        <div className="flex items-center gap-6">
                            <div className="text-right">
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                    {t('policies.sumInsured', 'Sum Insured')}
                                </p>
                                <p className="text-lg font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                                    {formatCurrency(
                                        getBasePlan(policy.modaldetail)
                                            ?.currentsa ?? policy.suminsured
                                    )}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                    {t('policies.premium', 'Premium')}
                                </p>
                                <p className="text-lg font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                                    {formatCurrency(
                                        getBasePlan(policy.modaldetail)
                                            ?.totalprem ?? policy.totalpremium
                                    )}
                                </p>
                            </div>
                        </div>
                        {/* Actions — only refresh */}
                        <IconButton
                            variant="outline"
                            size="sm"
                            onClick={onRefresh}
                            icon={
                                <RefreshCw
                                    className={
                                        isRefreshing || isFetching
                                            ? 'animate-spin'
                                            : ''
                                    }
                                />
                            }
                            aria-label={t('common.refresh', 'Refresh')}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}
