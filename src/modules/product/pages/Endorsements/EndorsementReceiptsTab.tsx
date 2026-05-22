/**
 * EndorsementReceiptsTab - Displays receipts linked to an endorsement
 * Shows receipt summary table with status, instrument, amount, date
 */
import {
    Receipt as ReceiptIcon,
    CheckCircle2,
    XCircle,
    Clock,
    AlertCircle,
} from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { formatCurrency } from '@/constants/currency'
import { useFormatDate } from '@/utils/formatters'

interface EndorsementReceipt {
    receiptid: string
    receiptstatus?: string
    instrument?: string
    receivedamount?: number
    effectivedate?: string
    currencycode?: string
}

interface EndorsementReceiptsTabProps {
    receipts?: unknown[]
}

const RECEIPT_STATUS_MAP: Record<
    string,
    {
        label: string
        variant: 'success' | 'warning' | 'danger' | 'info' | 'default'
    }
> = {
    SUBM: { label: 'Submitted', variant: 'info' },
    ACPT: { label: 'Accepted', variant: 'success' },
    DEPS: { label: 'Deposited', variant: 'success' },
    RLSD: { label: 'Realised', variant: 'success' },
    BNCD: { label: 'Bounced', variant: 'danger' },
    CNCL: { label: 'Cancelled', variant: 'danger' },
    REJT: { label: 'Rejected', variant: 'danger' },
    REIS: { label: 'Reissued', variant: 'warning' },
    REVR: { label: 'Reversed', variant: 'warning' },
}

const INSTRUMENT_MAP: Record<string, string> = {
    CASH: 'Cash',
    CHEQ: 'Cheque',
    DD: 'Demand Draft',
    NEFT: 'NEFT',
    EFTP: 'EFTP',
    PYGT: 'Payment Gateway',
    CHDP: 'Cash Deposit',
    BKGT: 'Bank Guarantee',
    CRLN: 'Credit Line',
}

const StatusIcon: React.FC<{ status?: string }> = ({ status }) => {
    const upper = status?.toUpperCase() || ''
    if (['ACPT', 'DEPS', 'RLSD'].includes(upper))
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
    if (['BNCD', 'CNCL', 'REJT', 'REVR'].includes(upper))
        return <XCircle className="w-3.5 h-3.5 text-red-500" />
    if (['REIS', 'SUBM'].includes(upper))
        return <Clock className="w-3.5 h-3.5 text-amber-500" />
    return <AlertCircle className="w-3.5 h-3.5 text-slate-400" />
}

export const EndorsementReceiptsTab: React.FC<EndorsementReceiptsTabProps> = ({
    receipts,
}) => {
    const { t } = useTranslation()
    const formatDatePref = useFormatDate()

    const items = (receipts || []) as EndorsementReceipt[]

    if (!items.length) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-3">
                    <ReceiptIcon className="w-6 h-6 text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    {t('endorsements.noReceipts', 'No receipts found')}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    {t(
                        'endorsements.noReceiptsDesc',
                        'Receipts will appear here after payment is recorded'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t('receipts.receiptId', 'Receipt ID')}
                            </th>
                            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t('common.status', 'Status')}
                            </th>
                            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t('receipts.instrument', 'Instrument')}
                            </th>
                            <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t('receipts.amount', 'Amount')}
                            </th>
                            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t('common.date', 'Date')}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                        {items.map((receipt, idx) => {
                            const statusKey =
                                receipt.receiptstatus?.toUpperCase() || ''
                            const statusInfo = RECEIPT_STATUS_MAP[statusKey]
                            return (
                                <tr
                                    key={receipt.receiptid || idx}
                                    className="bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                                >
                                    <td className="px-4 py-3 font-mono text-xs text-primary-600 dark:text-primary-400 font-medium">
                                        {receipt.receiptid || '-'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-1.5">
                                            <StatusIcon
                                                status={receipt.receiptstatus}
                                            />
                                            <Badge
                                                variant={
                                                    statusInfo?.variant ||
                                                    'default'
                                                }
                                                size="xs"
                                            >
                                                {statusInfo?.label ||
                                                    receipt.receiptstatus ||
                                                    '-'}
                                            </Badge>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                        {receipt.instrument
                                            ? INSTRUMENT_MAP[
                                                  receipt.instrument
                                              ] || receipt.instrument
                                            : '-'}
                                    </td>
                                    <td className="px-4 py-3 text-right font-medium text-slate-800 dark:text-slate-100">
                                        {receipt.receivedamount != null
                                            ? formatCurrency(
                                                  receipt.receivedamount
                                              )
                                            : '-'}
                                    </td>
                                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                                        {receipt.effectivedate
                                            ? formatDatePref(
                                                  receipt.effectivedate
                                              )
                                            : '-'}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden space-y-2">
                {items.map((receipt, idx) => {
                    const statusKey = receipt.receiptstatus?.toUpperCase() || ''
                    const statusInfo = RECEIPT_STATUS_MAP[statusKey]
                    return (
                        <Card key={receipt.receiptid || idx} className="p-4">
                            <div className="flex items-start justify-between mb-2">
                                <span className="font-mono text-xs text-primary-600 dark:text-primary-400 font-medium">
                                    {receipt.receiptid || '-'}
                                </span>
                                <div className="flex items-center gap-1">
                                    <StatusIcon
                                        status={receipt.receiptstatus}
                                    />
                                    <Badge
                                        variant={
                                            statusInfo?.variant || 'default'
                                        }
                                        size="xs"
                                    >
                                        {statusInfo?.label ||
                                            receipt.receiptstatus ||
                                            '-'}
                                    </Badge>
                                </div>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-500">
                                    {receipt.instrument
                                        ? INSTRUMENT_MAP[receipt.instrument] ||
                                          receipt.instrument
                                        : '-'}
                                </span>
                                <span className="font-medium text-slate-800 dark:text-slate-100">
                                    {receipt.receivedamount != null
                                        ? formatCurrency(receipt.receivedamount)
                                        : '-'}
                                </span>
                            </div>
                            {receipt.effectivedate && (
                                <p className="text-xs text-slate-400 mt-1">
                                    {formatDatePref(receipt.effectivedate)}
                                </p>
                            )}
                        </Card>
                    )
                })}
            </div>

            {/* Summary footer */}
            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-700">
                <div className="text-sm text-slate-500">
                    {t('common.total', 'Total')}:{' '}
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {formatCurrency(
                            items.reduce(
                                (sum, r) => sum + (r.receivedamount ?? 0),
                                0
                            )
                        )}
                    </span>
                </div>
            </div>
        </div>
    )
}
