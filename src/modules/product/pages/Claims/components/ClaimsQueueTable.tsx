/**
 * ClaimsQueueTable - Reusable claims table with sortable columns, status badges, and row click
 */
import React, { useMemo, useCallback, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Inbox } from 'lucide-react'
import { Table } from '@/components/ui/Table'
import { IdCell } from '@/components/ui/TableCells'
import { SectionLoader } from '@/components/ui'
import { formatAmount, formatDate } from '@/utils/formatters'
import {
    getClaimStatusLabel,
    getClaimStatusColor,
    getClaimSourceLabel,
} from '@/services/claimService'
import type { ClaimItem, ClaimWorkflowDetails } from '@/services/claimService'
import type { Column } from '@/components/ui/Table'

interface IClaimsQueueTableProps {
    claims: ClaimItem[]
    isLoading: boolean
    onRowClick: (claim: ClaimItem) => void
    emptyMessage?: string
}

const ClaimsQueueTable: React.FC<IClaimsQueueTableProps> = ({
    claims,
    isLoading,
    onRowClick,
    emptyMessage,
}) => {
    const { t } = useTranslation()
    const [sortBy, setSortBy] = useState<string>('intimationdate')
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

    const handleSort = useCallback((key: string) => {
        setSortBy((prev) => {
            if (prev === key) {
                setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))
                return key
            }
            setSortOrder('desc')
            return key
        })
    }, [])

    const sortedClaims = useMemo(() => {
        const numericFields = [
            'claimamount',
            'approvedamount',
            'settledamount',
            'reserveamount',
        ]
        const sorted = [...claims]
        sorted.sort((a, b) => {
            const record = a as unknown as Record<string, unknown>
            const recordB = b as unknown as Record<string, unknown>
            const aVal = record[sortBy]
            const bVal = recordB[sortBy]
            if (aVal == null && bVal == null) return 0
            if (aVal == null) return 1
            if (bVal == null) return -1
            if (numericFields.includes(sortBy)) {
                const aNum = Number(aVal) || 0
                const bNum = Number(bVal) || 0
                return sortOrder === 'asc' ? aNum - bNum : bNum - aNum
            }
            const cmp = String(aVal).localeCompare(String(bVal))
            return sortOrder === 'asc' ? cmp : -cmp
        })
        return sorted
    }, [claims, sortBy, sortOrder])

    const columns: Column<ClaimItem>[] = useMemo(
        () => [
            {
                key: 'claimid',
                header: t('claims.table.claimId', 'Claim ID'),
                sortable: true,
                render: (item: ClaimItem) => <IdCell id={item.claimid} />,
            },
            {
                key: 'claimsource',
                header: t('claims.table.source', 'Source'),
                sortable: true,
                render: (item: ClaimItem) => (
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        {getClaimSourceLabel(item.claimsource)}
                    </span>
                ),
                hideOnMobile: true,
            },
            {
                key: 'status',
                header: t('claims.table.status', 'Status'),
                sortable: true,
                render: (item: ClaimItem) => {
                    const colors = getClaimStatusColor(item.status)
                    return (
                        <span
                            className={`text-xs font-semibold px-2.5 py-1 rounded-full ${colors.bg} ${colors.text} ${colors.darkBg} ${colors.darkText}`}
                        >
                            {getClaimStatusLabel(item.status)}
                        </span>
                    )
                },
            },
            {
                key: 'lossdate',
                header: t('claims.table.lossDate', 'Loss Date'),
                sortable: true,
                render: (item: ClaimItem) => (
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        {item.lossdate ? formatDate(item.lossdate) : '-'}
                    </span>
                ),
                hideOnMobile: true,
            },
            {
                key: 'claimamount',
                header: t('claims.table.amount', 'Amount'),
                sortable: true,
                align: 'right' as const,
                render: (item: ClaimItem) => (
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {item.claimamount != null
                            ? formatAmount(item.claimamount)
                            : '-'}
                    </span>
                ),
            },
            {
                key: 'reserveamount',
                header: t('claims.table.reserve', 'Reserve'),
                sortable: true,
                align: 'right' as const,
                render: (item: ClaimItem) => (
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        {item.reserveamount != null
                            ? formatAmount(item.reserveamount)
                            : '-'}
                    </span>
                ),
                hideOnMobile: true,
            },
            {
                key: 'assignedto',
                header: t('claims.table.assignedTo', 'Assigned To'),
                render: (item: ClaimItem) => {
                    const wf = item.workflowdetails as ClaimWorkflowDetails
                    return (
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                            {wf?.assignedto || '-'}
                        </span>
                    )
                },
                hideOnMobile: true,
            },
            {
                key: 'policyholder',
                header: t('claims.table.policyHolder', 'Policy Holder'),
                render: (item: ClaimItem) => (
                    <span className="text-sm text-slate-700 dark:text-slate-300 truncate max-w-[160px] block">
                        {item.policydetails?.policyholder || '-'}
                    </span>
                ),
                hideOnMobile: true,
            },
        ],
        [t]
    )

    if (isLoading) {
        return <SectionLoader />
    }

    if (claims.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
                <Inbox className="w-12 h-12 mb-3" />
                <p className="text-sm font-medium">
                    {emptyMessage ||
                        t('claims.noClaimsFound', 'No claims found')}
                </p>
            </div>
        )
    }

    return (
        <Table<ClaimItem>
            columns={columns}
            data={sortedClaims}
            keyField="claimid"
            onRowClick={onRowClick}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
            hoverable
            size="sm"
            variant="minimal"
        />
    )
}

export { ClaimsQueueTable }
