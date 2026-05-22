import React, { useMemo } from 'react'
import {
    Clock,
    IndianRupee,
    FileText,
    AlertTriangle,
    CheckCircle,
    TrendingUp,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { useQuery } from '@tanstack/react-query'
import { getAllQuotations } from '../../../services/applicationService'
import { queryKeys } from '../../../lib/queryClient'

/** Quotation item from API response */
export interface QuotationItem {
    quotationid?: string
    quotationgroupid?: string
    proposalid?: string
    prospectid?: string
    policyid?: string
    productid?: number // Product ID for navigation
    name?: string
    proposername?: string
    customerid?: string
    lob?: string
    sublob?: string
    premium?: string | number
    status?: string
    journeystatus?: string // Journey status (DRAFT, ACTV, etc.)
    decisioncomplete?: string
    wf_wfrequestid?: number // Workflow request ID from API
}

export interface DashboardStat {
    label: string
    value: string
    icon: React.ReactNode
    iconBgColor: string
    iconColor: string
}

/**
 * Hook to compute dashboard statistics from quotations data
 */
export const useDashboardStats = () => {
    const { t } = useTranslation()
    const { user } = useAuthStore()
    const isUW = user?.role === 'UW'

    // Fetch all quotations
    const { data: quotationsResponse, isLoading } = useQuery({
        queryKey: queryKeys.quotations.list(),
        queryFn: () =>
            getAllQuotations({
                rolecode: user?.role,
                userid: user?.id,
            }),
        staleTime: 5 * 60 * 1000,
    })

    // Extract data array from paginated response
    const quotations = quotationsResponse?.data || []

    const dashboardStats = useMemo<DashboardStat[]>(() => {
        const safeQuotations = quotations ?? []
        const totalApps = safeQuotations.length
        const pendingQuotes = safeQuotations.filter(
            (q: QuotationItem) => q?.quotationid && !q?.proposalid
        ).length
        const issuedPolicies = safeQuotations.filter(
            (q: QuotationItem) => q?.policyid
        ).length
        const totalPremium = safeQuotations.reduce(
            (sum: number, q: QuotationItem) => {
                const premium =
                    typeof q?.premium === 'string'
                        ? parseFloat(q.premium)
                        : (q?.premium ?? 0)
                return sum + (premium || 0)
            },
            0
        )

        const stats = {
            SALES: [
                {
                    label: t('dashboard.totalApplications'),
                    value: totalApps.toString(),
                    icon: React.createElement(FileText, {
                        className: 'w-6 h-6',
                    }),
                    iconBgColor:
                        'bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800',
                    iconColor: 'text-primary-600 dark:text-primary-400',
                },
                {
                    label: t('dashboard.pendingQuotes'),
                    value: pendingQuotes.toString(),
                    icon: React.createElement(Clock, { className: 'w-6 h-6' }),
                    iconBgColor:
                        'bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800',
                    iconColor: 'text-primary-600 dark:text-primary-400',
                },
                {
                    label: t('dashboard.issuedPolicies'),
                    value: issuedPolicies.toString(),
                    icon: React.createElement(CheckCircle, {
                        className: 'w-6 h-6',
                    }),
                    iconBgColor:
                        'bg-linear-to-br from-emerald-100 to-emerald-50 dark:from-slate-700 dark:to-slate-800',
                    iconColor: 'text-emerald-600 dark:text-emerald-400',
                },
                {
                    label: t('dashboard.premiumCollected'),
                    value: `₹${(totalPremium / 100000).toFixed(1)}L`,
                    icon: React.createElement(IndianRupee, {
                        className: 'w-6 h-6',
                    }),
                    iconBgColor:
                        'bg-linear-to-br from-violet-100 to-violet-50 dark:from-slate-700 dark:to-slate-800',
                    iconColor: 'text-violet-600 dark:text-violet-400',
                },
            ],
            underwriter: [
                {
                    label: t('dashboard.pendingReview'),
                    value: '34',
                    icon: React.createElement(Clock, { className: 'w-6 h-6' }),
                    iconBgColor:
                        'bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800',
                    iconColor: 'text-primary-600 dark:text-primary-400',
                },
                {
                    label: t('dashboard.approvedToday'),
                    value: '12',
                    icon: React.createElement(CheckCircle, {
                        className: 'w-6 h-6',
                    }),
                    iconBgColor:
                        'bg-linear-to-br from-emerald-100 to-emerald-50 dark:from-slate-700 dark:to-slate-800',
                    iconColor: 'text-emerald-600 dark:text-emerald-400',
                },
                {
                    label: t('dashboard.referredCases'),
                    value: '8',
                    icon: React.createElement(AlertTriangle, {
                        className: 'w-6 h-6',
                    }),
                    iconBgColor:
                        'bg-linear-to-br from-rose-100 to-rose-50 dark:from-slate-700 dark:to-slate-800',
                    iconColor: 'text-rose-600 dark:text-rose-400',
                },
                {
                    label: t('dashboard.avgTAT'),
                    value: '2.5h',
                    icon: React.createElement(TrendingUp, {
                        className: 'w-6 h-6',
                    }),
                    iconBgColor:
                        'bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800',
                    iconColor: 'text-primary-600 dark:text-primary-400',
                },
            ],
        }
        return isUW ? stats.underwriter : stats.SALES
    }, [isUW, t, quotations])

    return {
        dashboardStats,
        quotations,
        isLoading,
    }
}
