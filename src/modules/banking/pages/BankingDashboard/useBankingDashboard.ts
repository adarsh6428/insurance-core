/**
 * useBankingDashboard - Aggregates data for the Banking Dashboard
 * Fetches and computes financial metrics from various sources
 *
 * Only fetches data for features that user has access to via template permissions.
 */
import { useMemo, useCallback } from 'react'

import { PERMISSIONS } from '@/constants/permissions'
import { useBankGuaranteesList } from '@/hooks/queries/useBankGuaranteesList'
import { useCashDepositsList } from '@/hooks/queries/useCashDepositsList'
import { useCreditLinesList } from '@/hooks/queries/useCreditLinesList'
import { usePayoutWorkspace } from '@/hooks/queries/usePayoutWorkspace'
import { useReceiptsList } from '@/hooks/queries/useReceiptsList'
import { useTemplateAccessStore } from '@/store/templateAccessStore'
import type { PayoutItem } from '@modules/banking/services/payoutService'

export interface FinancialMetric {
    key: string
    label: string
    value: number
    formattedValue: string
    count?: number
    trend?: number
    trendDirection: 'up' | 'down' | 'neutral'
}

export interface RecentTransaction {
    id: string
    type: 'receipt' | 'cashdeposit' | 'payout' | 'bankguarantee' | 'creditline'
    reference: string
    party: string
    amount: number
    status: string
    date: string
    statusColor: string
    accounttype?: string // For cash deposits, bank guarantees, credit lines
    [key: string]: unknown // Index signature for Table component compatibility
}

export interface BankingDashboardData {
    metrics: FinancialMetric[]
    recentReceipts: RecentTransaction[]
    recentDeposits: RecentTransaction[]
    recentPayouts: RecentTransaction[]
    isLoading: boolean
    error: Error | null
    refetch: () => Promise<void>
}

/**
 * Format large numbers to readable format (e.g., 1.5L, 25Cr)
 */
function formatLargeNumber(value: number): string {
    if (value >= 10000000) {
        return `${(value / 10000000).toFixed(1)}Cr`
    }
    if (value >= 100000) {
        return `${(value / 100000).toFixed(1)}L`
    }
    if (value >= 1000) {
        return `${(value / 1000).toFixed(1)}K`
    }
    return value.toFixed(0)
}

/**
 * Get status color classes
 */
function getStatusColor(status: string): string {
    const statusColors: Record<string, string> = {
        RLSD: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
        SUBM: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        PEND: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        ACTV: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
        CNCL: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
        EXPR: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
        PROC: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        APPR: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    }
    return (
        statusColors[status] ||
        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
    )
}

export function useBankingDashboard(): BankingDashboardData {
    // Get template-based access to conditionally fetch data
    const hasAccess = useTemplateAccessStore((s) => s.hasAccess)

    const receiptsEnabled = hasAccess(PERMISSIONS.BANKING.RECEIPTS.LIST)
    const cashDepositsEnabled = hasAccess(
        PERMISSIONS.BANKING.CASH_DEPOSITS.LIST
    )
    const bankGuaranteesEnabled = hasAccess(
        PERMISSIONS.BANKING.BANK_GUARANTEES.LIST
    )
    const creditLinesEnabled = hasAccess(PERMISSIONS.BANKING.CREDIT_LINES.LIST)
    const payoutsEnabled = hasAccess(PERMISSIONS.BANKING.PAYOUTS.WORKSPACE)

    // Only fetch data for enabled features
    const {
        receipts,
        isLoading: receiptsLoading,
        error: receiptsError,
        refetch: refetchReceipts,
    } = useReceiptsList({ pageSize: 10, enabled: receiptsEnabled })
    const {
        cashDeposits,
        isLoading: depositsLoading,
        error: depositsError,
        refetch: refetchDeposits,
    } = useCashDepositsList({ pageSize: 10, enabled: cashDepositsEnabled })
    const {
        bankGuarantees,
        isLoading: bgLoading,
        error: bgError,
        refetch: refetchBG,
    } = useBankGuaranteesList({ pageSize: 10, enabled: bankGuaranteesEnabled })
    const {
        creditLines,
        isLoading: clLoading,
        error: clError,
        refetch: refetchCL,
    } = useCreditLinesList({ pageSize: 10, enabled: creditLinesEnabled })
    const {
        payouts,
        isLoading: payoutsLoading,
        error: payoutsError,
        refetch: refetchPayouts,
    } = usePayoutWorkspace({
        tab: 'pool',
        pageSize: 10,
        enabled: payoutsEnabled,
    })

    // Compute aggregated metrics - only for enabled features
    const metrics = useMemo<FinancialMetric[]>(() => {
        const result: FinancialMetric[] = []

        // Total collections from receipts
        if (receiptsEnabled) {
            const totalCollections = receipts.reduce(
                (sum, r) => sum + (r.receivedamount || 0),
                0
            )
            result.push({
                key: 'collections',
                label: 'Total Collections',
                value: totalCollections,
                formattedValue: `₹${formatLargeNumber(totalCollections)}`,
                count: receipts.length,
                trend: 12.5,
                trendDirection: 'up',
            })
        }

        // Cash deposits balance
        if (cashDepositsEnabled) {
            const totalDepositsBalance = cashDeposits.reduce(
                (sum, d) => sum + (d.balanceamount || 0),
                0
            )
            const activeDeposits = cashDeposits.filter(
                (d) => d.status === 'ACTV'
            )
            result.push({
                key: 'deposits',
                label: 'CD Balance',
                value: totalDepositsBalance,
                formattedValue: `₹${formatLargeNumber(totalDepositsBalance)}`,
                count: activeDeposits.length,
                trend: 5.2,
                trendDirection: 'up',
            })
        }

        // Bank guarantees outstanding
        if (bankGuaranteesEnabled) {
            const totalBGAmount = bankGuarantees.reduce(
                (sum, bg) => sum + (bg.limitamount || 0),
                0
            )
            const activeBG = bankGuarantees.filter((bg) => bg.status === 'ACTV')
            result.push({
                key: 'guarantees',
                label: 'BG Outstanding',
                value: totalBGAmount,
                formattedValue: `₹${formatLargeNumber(totalBGAmount)}`,
                count: activeBG.length,
                trend: 3.8,
                trendDirection: 'up',
            })
        }

        // Credit lines available
        if (creditLinesEnabled) {
            const totalCLAvailable = creditLines.reduce(
                (sum, cl) => sum + (cl.balanceamount || cl.limitamount || 0),
                0
            )
            const activeCL = creditLines.filter((cl) => cl.status === 'ACTV')
            result.push({
                key: 'creditlines',
                label: 'CL Available',
                value: totalCLAvailable,
                formattedValue: `₹${formatLargeNumber(totalCLAvailable)}`,
                count: activeCL.length,
                trend: 8.1,
                trendDirection: 'up',
            })
        }

        // Pending payouts
        if (payoutsEnabled) {
            const pendingPayoutsAmount = payouts.reduce(
                (sum: number, p: PayoutItem) => sum + (p.payoutamount || 0),
                0
            )
            result.push({
                key: 'payouts',
                label: 'Pending Payouts',
                value: pendingPayoutsAmount,
                formattedValue: `₹${formatLargeNumber(pendingPayoutsAmount)}`,
                count: payouts.length,
                trend: 3.2,
                trendDirection: 'down',
            })
        }

        // Recent transactions count - sum of enabled features only
        const transactionCount =
            (receiptsEnabled ? receipts.length : 0) +
            (cashDepositsEnabled ? cashDeposits.length : 0)

        if (transactionCount > 0 || receiptsEnabled || cashDepositsEnabled) {
            result.push({
                key: 'transactions',
                label: 'Recent Transactions',
                value: transactionCount,
                formattedValue: `${transactionCount}`,
                trend: 15,
                trendDirection: 'up',
            })
        }

        return result
    }, [
        receipts,
        cashDeposits,
        bankGuarantees,
        creditLines,
        payouts,
        receiptsEnabled,
        cashDepositsEnabled,
        bankGuaranteesEnabled,
        creditLinesEnabled,
        payoutsEnabled,
    ])

    // Format recent receipts
    const recentReceipts = useMemo<RecentTransaction[]>(() => {
        return receipts.slice(0, 5).map((r) => ({
            id: r.receiptid,
            type: 'receipt' as const,
            reference: r.receiptid,
            party: r.payerdetails?.payername || r.payerdetails?.payerid || '-',
            amount: r.receivedamount || 0,
            status: r.receiptstatus,
            date: r.effectivedate || '-',
            statusColor: getStatusColor(r.receiptstatus),
        }))
    }, [receipts])

    // Format recent deposits
    const recentDeposits = useMemo<RecentTransaction[]>(() => {
        return cashDeposits.slice(0, 5).map((d) => ({
            id: d.cashdepositaccountno,
            type: 'cashdeposit' as const,
            reference: d.cashdepositaccountno,
            party:
                d.accountholderdetails?.agentname ||
                d.accountholderdetails?.customername ||
                d.accountholderdetails?.financiername ||
                '-',
            amount: d.balanceamount || 0,
            status: d.status,
            date: d.startdate || '-',
            statusColor: getStatusColor(d.status),
            accounttype: d.accounttype,
        }))
    }, [cashDeposits])

    // Format recent payouts
    const recentPayouts = useMemo<RecentTransaction[]>(() => {
        return payouts.slice(0, 5).map((p: PayoutItem) => ({
            id: p.payoutid,
            type: 'payout' as const,
            reference: p.payoutid,
            party: p.payeedetails?.payeename || p.payeedetails?.payeeid || '-',
            amount: p.payoutamount || 0,
            status: p.approvalstatus || 'DRFT',
            date: p.effectivedate || '-',
            statusColor: getStatusColor(p.approvalstatus || 'DRFT'),
        }))
    }, [payouts])

    // Combined loading state - only for enabled features
    const isLoading =
        (receiptsEnabled && receiptsLoading) ||
        (cashDepositsEnabled && depositsLoading) ||
        (bankGuaranteesEnabled && bgLoading) ||
        (creditLinesEnabled && clLoading) ||
        (payoutsEnabled && payoutsLoading)

    // First error encountered from enabled features only
    const error =
        (receiptsEnabled && receiptsError) ||
        (cashDepositsEnabled && depositsError) ||
        (bankGuaranteesEnabled && bgError) ||
        (creditLinesEnabled && clError) ||
        (payoutsEnabled && payoutsError) ||
        null

    // Refetch only enabled features
    const refetch = useCallback(async () => {
        const promises: Promise<void>[] = []
        if (receiptsEnabled) promises.push(refetchReceipts())
        if (cashDepositsEnabled) promises.push(refetchDeposits())
        if (bankGuaranteesEnabled) promises.push(refetchBG())
        if (creditLinesEnabled) promises.push(refetchCL())
        if (payoutsEnabled) promises.push(refetchPayouts())
        await Promise.all(promises)
    }, [
        receiptsEnabled,
        cashDepositsEnabled,
        bankGuaranteesEnabled,
        creditLinesEnabled,
        payoutsEnabled,
        refetchReceipts,
        refetchDeposits,
        refetchBG,
        refetchCL,
        refetchPayouts,
    ])

    return {
        metrics,
        recentReceipts,
        recentDeposits,
        recentPayouts,
        isLoading,
        error,
        refetch,
    }
}

export default useBankingDashboard
