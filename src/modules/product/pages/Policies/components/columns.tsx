/**
 * Table column definitions for PolicyDetail tabs
 * Extracted from PolicyDetail.tsx for maintainability
 */
import React from 'react'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { RelativeDate } from '@/components/ui/RelativeDate'
import type { Column } from '@/components/ui/Table'
import { formatCurrency } from '@/constants/currency'
import type {
    PolicyCoverage,
    PremiumScheduleItem,
    PolicyClaim,
    PayoutItem,
    PolicyFund,
    PolicyFundAllocation,
} from '@/types/policy.types'
import type { EndorsementRequestItem } from '@/types/endorsement.types'
import type { Receipt } from '@/types/receipt.types'
import type { TFunction } from '@/context/LanguageContext'

type FormatDateFn = (
    date: string | null | undefined,
    options?: { shortYear?: boolean }
) => string
type GetStatusOptionFn = (
    status: string
) => { label?: string; backgroundColor?: string; color?: string } | undefined
type NavigateSecureFn = (path: string, id: string) => void
type TransactionLabelFn = (code: string) => string
type FinancialTypeFn = (code: string) => string

// ============ COVERAGE ============

export function getCoverageColumns(t: TFunction): Column<PolicyCoverage>[] {
    return [
        {
            key: 'coverage',
            header: t('policies.coverage', 'Coverage'),
            render: (item) => {
                const details = item.coveragedetails || {}
                return (
                    <div className="flex flex-col">
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                            {details.coveragename || item.coveragecode}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            {item.coveragecode}
                        </span>
                    </div>
                )
            },
        },
        {
            key: 'type',
            header: t('policies.type', 'Type'),
            render: (item) => {
                const details = item.coveragedetails || {}
                const coverageType =
                    details.coveragetype || item.prodtype || 'BASE'
                return (
                    <StatusBadge
                        status={coverageType}
                        label={coverageType}
                        variant={
                            coverageType === 'PRODUCT' ||
                            coverageType === 'BASE'
                                ? 'primary'
                                : 'secondary'
                        }
                    />
                )
            },
        },
        {
            key: 'suminsured',
            header: t('policies.sumInsured', 'Sum Insured'),
            render: (item) => {
                const details = item.coveragedetails || {}
                return (
                    <span className="font-medium tabular-nums">
                        {formatCurrency(details.suminsured || 0)}
                    </span>
                )
            },
        },
        {
            key: 'premium',
            header: t('policies.premium', 'Premium'),
            render: (item) => {
                const details = item.coveragedetails || {}
                return (
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {formatCurrency(details.premium || 0)}
                    </span>
                )
            },
        },
        {
            key: 'status',
            header: t('policies.status', 'Status'),
            render: (item) => {
                const details = item.coveragedetails || {}
                const isActive = details.isactive !== false
                return (
                    <StatusBadge
                        status={isActive ? 'ACTIVE' : 'INACTIVE'}
                        label={
                            isActive
                                ? t('common.active', 'Active')
                                : t('common.inactive', 'Inactive')
                        }
                        variant={isActive ? 'success' : 'default'}
                    />
                )
            },
        },
    ]
}

// ============ PREMIUM SCHEDULE ============

export function getPremiumColumns(
    t: TFunction,
    formatDatePref: FormatDateFn,
    getDueStatusOption: GetStatusOptionFn
): Column<PremiumScheduleItem>[] {
    return [
        {
            key: 'installment',
            header: t('policies.installment', 'Installment'),
            render: (item) => (
                <span className="font-medium">#{item.installmentno}</span>
            ),
        },
        {
            key: 'duedate',
            header: t('policies.dueDate', 'Due Date'),
            render: (item) => (
                <span className="text-slate-700 dark:text-slate-300">
                    {formatDatePref(item.duedate)}
                </span>
            ),
        },
        {
            key: 'amount',
            header: t('policies.amount', 'Amount'),
            render: (item) => (
                <span className="font-semibold tabular-nums">
                    {formatCurrency(item.totalinstallmentpremium)}
                </span>
            ),
        },
        {
            key: 'received',
            header: t('policies.received', 'Received'),
            render: (item) => (
                <span className="font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatCurrency(item.receivedpremium)}
                </span>
            ),
        },
        {
            key: 'deficit',
            header: t('policies.deficit', 'Deficit'),
            render: (item) =>
                item.deficitpremium > 0 ? (
                    <span className="font-medium text-rose-600 dark:text-rose-400 tabular-nums">
                        {formatCurrency(item.deficitpremium)}
                    </span>
                ) : (
                    <span className="text-slate-400">-</span>
                ),
        },
        {
            key: 'status',
            header: t('policies.status', 'Status'),
            render: (item) => {
                const statusOpt = getDueStatusOption(item.duestatus)
                return (
                    <StatusBadge
                        status={item.duestatus}
                        label={statusOpt?.label || item.duestatus}
                        backgroundColor={statusOpt?.backgroundColor}
                        textColor={statusOpt?.color}
                    />
                )
            },
        },
        {
            key: 'receiveddate',
            header: t('policies.receivedDate', 'Received Date'),
            render: (item) =>
                item.receiveddate ? (
                    <span className="text-slate-700 dark:text-slate-300">
                        {formatDatePref(item.receiveddate)}
                    </span>
                ) : (
                    <span className="text-slate-400">-</span>
                ),
        },
    ]
}

// ============ ENDORSEMENTS ============

export function getEndorsementColumns(
    t: TFunction,
    formatDatePref: FormatDateFn,
    navigateSecure: NavigateSecureFn,
    getTransactionLabel: TransactionLabelFn,
    getFinancialType: FinancialTypeFn,
    getStatusOption: GetStatusOptionFn
): Column<EndorsementRequestItem>[] {
    return [
        {
            key: 'endorsementid',
            header: t('endorsements.endorsementId', 'Endorsement ID'),
            render: (item) => (
                <button
                    onClick={() =>
                        navigateSecure(
                            '/product/operations/endorsements',
                            item.endorsementid,
                            { queryParams: { mode: 'view' } }
                        )
                    }
                    className="font-medium text-primary-600 dark:text-primary-400 hover:underline"
                >
                    {item.endorsementid}
                </button>
            ),
        },
        {
            key: 'transactioncode',
            header: t('endorsements.transaction', 'Transaction'),
            render: (item) => {
                const label = getTransactionLabel(item.transactioncode)
                const finType = getFinancialType(item.transactioncode)
                return (
                    <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                {label}
                            </span>
                            {finType && (
                                <Badge
                                    variant={
                                        finType === 'FIN' ? 'warning' : 'info'
                                    }
                                    size="xs"
                                >
                                    {finType === 'FIN'
                                        ? t(
                                              'endorsements.categories.financial',
                                              'Financial'
                                          )
                                        : t(
                                              'endorsements.categories.nonFinancial',
                                              'Non-Financial'
                                          )}
                                </Badge>
                            )}
                        </div>
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                            {item.transactioncode}
                        </span>
                    </div>
                )
            },
        },
        {
            key: 'effectivedate',
            header: t('policies.effectiveDate', 'Effective Date'),
            render: (item) => (
                <RelativeDate
                    formattedDate={formatDatePref(item.effectivedate)}
                    rawDate={item.effectivedate}
                    className="text-slate-700 dark:text-slate-300"
                />
            ),
        },
        {
            key: 'status',
            header: t('policies.status', 'Status'),
            render: (item) => {
                const statusOpt = getStatusOption(item.status)
                return (
                    <StatusBadge
                        status={item.status}
                        label={
                            statusOpt?.label || item.statusname || item.status
                        }
                        backgroundColor={statusOpt?.backgroundColor}
                        textColor={statusOpt?.color}
                    />
                )
            },
        },
        {
            key: 'journeycomplete',
            header: t('endorsements.journey', 'Journey'),
            render: (item) => {
                const journey = item.journeycomplete || ''
                return (
                    <StatusBadge
                        status={journey}
                        label={
                            journey === 'CMPL'
                                ? t('endorsements.journeyComplete', 'Complete')
                                : journey === 'PEND'
                                  ? t('endorsements.journeyPending', 'Pending')
                                  : journey || '-'
                        }
                        variant={journey === 'CMPL' ? 'success' : 'warning'}
                    />
                )
            },
        },
        {
            key: 'completiondate',
            header: t('endorsements.completionDate', 'Completion Date'),
            render: (item) =>
                item.completiondate ? (
                    <RelativeDate
                        formattedDate={formatDatePref(item.completiondate)}
                        rawDate={item.completiondate}
                        className="text-slate-700 dark:text-slate-300"
                    />
                ) : (
                    <span className="text-slate-400">-</span>
                ),
        },
    ]
}

// ============ CLAIMS ============

export function getClaimColumns(
    t: TFunction,
    formatDatePref: FormatDateFn
): Column<PolicyClaim>[] {
    return [
        {
            key: 'number',
            header: t('policies.claimNo', 'Claim No'),
            render: (item) => (
                <span className="font-medium text-primary-600 dark:text-primary-400">
                    {item.claimnumber}
                </span>
            ),
        },
        {
            key: 'lossdate',
            header: t('policies.lossDate', 'Loss Date'),
            render: (item) => (
                <span className="text-slate-700 dark:text-slate-300">
                    {formatDatePref(item.lossdate)}
                </span>
            ),
        },
        {
            key: 'amount',
            header: t('policies.claimAmount', 'Claim Amount'),
            render: (item) => (
                <span className="font-semibold tabular-nums">
                    {formatCurrency(item.claimamount)}
                </span>
            ),
        },
        {
            key: 'paid',
            header: t('policies.paidAmount', 'Paid Amount'),
            render: (item) => (
                <span className="font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatCurrency(item.paidamount || 0)}
                </span>
            ),
        },
        {
            key: 'status',
            header: t('policies.status', 'Status'),
            render: (item) => (
                <StatusBadge
                    status={item.claimstatus}
                    label={item.claimstatusname || item.claimstatus}
                    variant="info"
                />
            ),
        },
    ]
}

// ============ RECEIPTS ============

export function getReceiptColumns(
    t: TFunction,
    formatDatePref: FormatDateFn,
    navigateSecure: NavigateSecureFn,
    getStatusOption: GetStatusOptionFn
): Column<Receipt>[] {
    return [
        {
            key: 'receiptid',
            header: t('receipts.receiptId', 'Receipt ID'),
            render: (item) => (
                <button
                    onClick={() =>
                        navigateSecure('/banking/receipts', item.receiptid, {
                            queryParams: { mode: 'view' },
                        })
                    }
                    className="font-medium text-primary-600 dark:text-primary-400 hover:underline"
                >
                    {item.receiptid}
                </button>
            ),
        },
        {
            key: 'effectivedate',
            header: t('receipts.effectiveDate', 'Effective Date'),
            render: (item) => (
                <span className="text-slate-700 dark:text-slate-300">
                    {formatDatePref(item.effectivedate)}
                </span>
            ),
        },
        {
            key: 'receivedamount',
            header: t('receipts.receivedAmount', 'Received'),
            render: (item) => (
                <span className="font-semibold tabular-nums">
                    {formatCurrency(item.receivedamount || 0)}
                </span>
            ),
        },
        {
            key: 'allotedamount',
            header: t('receipts.allotedAmount', 'Alloted'),
            render: (item) => (
                <span className="font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatCurrency(item.allotedamount || 0)}
                </span>
            ),
        },
        {
            key: 'receiptstatus',
            header: t('receipts.status', 'Status'),
            render: (item) => {
                const statusOpt = getStatusOption(item.receiptstatus || '')
                return (
                    <StatusBadge
                        status={item.receiptstatus || ''}
                        label={statusOpt?.label || item.receiptstatus || '-'}
                        backgroundColor={statusOpt?.backgroundColor}
                        textColor={statusOpt?.color}
                    />
                )
            },
        },
    ]
}

// ============ PAYOUTS ============

export function getPayoutColumns(
    t: TFunction,
    formatDatePref: FormatDateFn,
    navigateSecure: NavigateSecureFn,
    getStatusOption: GetStatusOptionFn
): Column<PayoutItem>[] {
    return [
        {
            key: 'payoutid',
            header: t('payouts.payoutId', 'Payout ID'),
            render: (item) => (
                <button
                    onClick={() =>
                        navigateSecure('/banking/payouts', item.payoutid, {
                            queryParams: { mode: 'view' },
                        })
                    }
                    className="font-medium text-primary-600 dark:text-primary-400 hover:underline"
                >
                    {item.payoutid}
                </button>
            ),
        },
        {
            key: 'effectivedate',
            header: t('payouts.effectiveDate', 'Effective Date'),
            render: (item) => (
                <span className="text-slate-700 dark:text-slate-300">
                    {formatDatePref(item.effectivedate)}
                </span>
            ),
        },
        {
            key: 'payoutamount',
            header: t('payouts.amount', 'Amount'),
            render: (item) => (
                <span className="font-semibold tabular-nums">
                    {formatCurrency(item.payoutamount || 0)}
                </span>
            ),
        },
        {
            key: 'approvalstatus',
            header: t('payouts.approvalStatus', 'Approval'),
            render: (item) => {
                const statusOpt = getStatusOption(item.approvalstatus || '')
                return (
                    <StatusBadge
                        status={item.approvalstatus || ''}
                        label={statusOpt?.label || item.approvalstatus || '-'}
                        backgroundColor={statusOpt?.backgroundColor}
                        textColor={statusOpt?.color}
                    />
                )
            },
        },
        {
            key: 'paymentstatus',
            header: t('payouts.paymentStatus', 'Payment'),
            render: (item) => {
                const statusOpt = getStatusOption(item.paymentstatus || '')
                return (
                    <StatusBadge
                        status={item.paymentstatus || ''}
                        label={statusOpt?.label || item.paymentstatus || '-'}
                        backgroundColor={statusOpt?.backgroundColor}
                        textColor={statusOpt?.color}
                    />
                )
            },
        },
    ]
}

// ============ FUNDS ============

export function getFundColumns(t: TFunction): Column<PolicyFund>[] {
    return [
        {
            key: 'fundcode',
            header: t('policies.fundCode', 'Fund Code'),
            render: (item) => (
                <span className="font-medium text-primary-600 dark:text-primary-400">
                    {item.fundcode}
                </span>
            ),
        },
        {
            key: 'fundname',
            header: t('policies.fundName', 'Fund Name'),
            render: (item) => (
                <span className="text-slate-700 dark:text-slate-300">
                    {item.fundname}
                </span>
            ),
        },
        {
            key: 'nav',
            header: t('policies.nav', 'NAV'),
            render: (item) => (
                <span className="font-medium tabular-nums">
                    {item.nav?.toFixed(4) || '-'}
                </span>
            ),
        },
        {
            key: 'units',
            header: t('policies.units', 'Units'),
            render: (item) => (
                <span className="font-medium tabular-nums">
                    {item.units?.toFixed(4) || '-'}
                </span>
            ),
        },
        {
            key: 'fundvalue',
            header: t('policies.fundValue', 'Fund Value'),
            render: (item) => (
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatCurrency(item.fundvalue)}
                </span>
            ),
        },
    ]
}

// ============ FUND ALLOCATIONS ============

export function getFundAllocationColumns(
    t: TFunction,
    formatDatePref: FormatDateFn
): Column<PolicyFundAllocation>[] {
    return [
        {
            key: 'fundcode',
            header: t('policies.fundCode', 'Fund Code'),
            render: (item) => (
                <span className="font-medium text-primary-600 dark:text-primary-400">
                    {item.fundcode}
                </span>
            ),
        },
        {
            key: 'fundname',
            header: t('policies.fundName', 'Fund Name'),
            render: (item) => (
                <span className="text-slate-700 dark:text-slate-300">
                    {item.fundname}
                </span>
            ),
        },
        {
            key: 'allocation',
            header: t('policies.allocation', 'Allocation %'),
            render: (item) => (
                <span className="font-semibold tabular-nums">
                    {item.allocationpercentage}%
                </span>
            ),
        },
        {
            key: 'fromdate',
            header: t('policies.fromDate', 'From Date'),
            render: (item) => (
                <span className="text-slate-700 dark:text-slate-300">
                    {formatDatePref(item.fromeffectivedate)}
                </span>
            ),
        },
        {
            key: 'todate',
            header: t('policies.toDate', 'To Date'),
            render: (item) => (
                <span className="text-slate-700 dark:text-slate-300">
                    {formatDatePref(item.toeffectivedate)}
                </span>
            ),
        },
    ]
}
