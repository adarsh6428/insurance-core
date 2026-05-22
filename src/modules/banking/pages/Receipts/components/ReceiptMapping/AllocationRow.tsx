/**
 * AllocationRow - Card-style row for allocation with checkbox and amount input
 * Matches the MappingsTab card style from receipt details
 * Mobile responsive: stacks content vertically on small screens
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Check, Link2, Calendar, Wallet } from 'lucide-react'
import { clsx } from 'clsx'
import { formatCurrency } from '@/constants/currency'
import { Input } from '@/components/ui/form-inputs'
import type { AllocationRowProps } from './types'
import { isFinancialAccountType, getMaxAllocatable } from './utils'

// Status styling - returns null for empty/unknown/stage codes to hide badge
// Stage codes (PROP, QUOT, PLCY) are redundant with type badge, so we skip them
const getStatusStyle = (status: string) => {
    const statusUpper = status?.toUpperCase() || ''

    // Skip stage codes - these are shown in the type badge
    const stageCodes = [
        'PROP',
        'QUOT',
        'PLCY',
        'ENDR',
        'POLICY',
        'PROPOSAL',
        'ENDORSEMENT',
    ]
    if (stageCodes.includes(statusUpper)) {
        return null
    }

    switch (statusUpper) {
        case 'ACTV':
        case 'ACTIVE':
            return {
                bg: 'bg-emerald-50 dark:bg-slate-700',
                text: 'text-emerald-600 dark:text-emerald-400',
                label: 'Active',
            }
        case 'PEND':
        case 'PENDING':
            return {
                bg: 'bg-amber-50 dark:bg-slate-700',
                text: 'text-amber-600 dark:text-amber-400',
                label: 'Pending',
            }
        case 'CMPL':
        case 'COMPLETED':
            return {
                bg: 'bg-emerald-50 dark:bg-slate-700',
                text: 'text-emerald-600 dark:text-emerald-400',
                label: 'Completed',
            }
        default:
            // Return null for empty/unknown status to hide the badge
            if (
                !statusUpper ||
                statusUpper === 'NA' ||
                statusUpper === 'NULL' ||
                statusUpper === 'UNDEFINED'
            ) {
                return null
            }
            return {
                bg: 'bg-slate-100 dark:bg-slate-800',
                text: 'text-slate-500 dark:text-slate-400',
                label: status,
            }
    }
}

// Reference type styling
const getTypeStyle = (type: string) => {
    const typeUpper = type?.toUpperCase() || ''
    switch (typeUpper) {
        case 'PROPOSAL':
            return {
                bg: 'bg-blue-50 dark:bg-slate-700',
                text: 'text-blue-700 dark:text-blue-400',
                label: 'Proposal',
            }
        case 'POLICY':
            return {
                bg: 'bg-primary-50 dark:bg-slate-700',
                text: 'text-primary-700 dark:text-primary-400',
                label: 'Policy',
            }
        case 'ENDORSEMENT':
            return {
                bg: 'bg-purple-50 dark:bg-slate-700',
                text: 'text-purple-700 dark:text-purple-400',
                label: 'Endorsement',
            }
        case 'CASHDEPOSIT':
            return {
                bg: 'bg-violet-50 dark:bg-slate-700',
                text: 'text-violet-700 dark:text-violet-400',
                label: 'Cash Deposit',
            }
        case 'BANKGUARANTEE':
            return {
                bg: 'bg-teal-50 dark:bg-slate-700',
                text: 'text-teal-700 dark:text-teal-400',
                label: 'Bank Guarantee',
            }
        case 'CREDITLINE':
            return {
                bg: 'bg-cyan-50 dark:bg-slate-700',
                text: 'text-cyan-700 dark:text-cyan-400',
                label: 'Credit Line',
            }
        default:
            return {
                bg: 'bg-slate-100 dark:bg-slate-800',
                text: 'text-slate-700 dark:text-slate-300',
                label: type || 'Other',
            }
    }
}

export const AllocationRow: React.FC<AllocationRowProps> = ({
    allocation,
    referenceType,
    onToggle,
    onAmountChange,
    disabled = false,
}) => {
    const { t } = useTranslation()
    const statusStyle = getStatusStyle(allocation.status || '')
    const typeStyle = getTypeStyle(referenceType)

    // Check if allocation exceeds max allowed
    const maxAmount = getMaxAllocatable(allocation)
    const hasError =
        allocation.allocatedamount > 0 && allocation.allocatedamount > maxAmount

    return (
        <div
            className={clsx(
                'rounded-xl border overflow-hidden transition-all duration-200',
                disabled && 'opacity-60',
                hasError
                    ? 'border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-900/20 shadow-xs'
                    : allocation.selected
                      ? 'border-primary-300 dark:border-primary-600 bg-primary-50/50 dark:bg-slate-800/80 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600'
            )}
        >
            <div className="p-2.5 sm:p-3">
                {/* Header: Checkbox, Type Badge, Status, Date - responsive */}
                <div className="flex flex-wrap items-center gap-2 mb-2">
                    {/* Checkbox */}
                    <div
                        className={clsx(
                            'w-5 h-5 rounded border-2 flex items-center justify-center shrink-0',
                            'transition-all duration-200',
                            !disabled && 'cursor-pointer',
                            allocation.selected
                                ? 'bg-primary-600 dark:bg-primary-500 border-primary-600 dark:border-primary-500 text-white'
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                        )}
                        onClick={() =>
                            !disabled && onToggle(allocation.referenceid)
                        }
                    >
                        {allocation.selected && (
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        )}
                    </div>

                    {/* Type Badge */}
                    <span
                        className={clsx(
                            'px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-2xs sm:text-xs font-medium font-body',
                            typeStyle.bg,
                            typeStyle.text
                        )}
                    >
                        {typeStyle.label}
                    </span>

                    {/* Status - only shown when status is meaningful */}
                    {statusStyle && (
                        <span
                            className={clsx(
                                'inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md text-2xs sm:text-xs font-medium font-body',
                                statusStyle.bg,
                                statusStyle.text
                            )}
                        >
                            {statusStyle.label}
                        </span>
                    )}

                    {/* Date - moves to end, hidden on very small screens */}
                    {allocation.duedate && (
                        <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 ml-auto">
                            <Calendar className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                            <span className="text-2xs sm:text-xs font-medium font-body tabular-nums">
                                {new Date(
                                    allocation.duedate
                                ).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                })}
                            </span>
                        </div>
                    )}
                </div>

                {/* Reference Info - wraps on mobile */}
                <div className="flex flex-wrap items-center gap-1.5 mb-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <Link2 className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="text-2xs sm:text-xs font-body text-slate-400 dark:text-slate-500">
                        {t('receipts.reference', 'Reference')}:
                    </span>
                    <span className="font-medium text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-mono break-all">
                        {allocation.referenceid}
                    </span>
                    {allocation.planname && (
                        <span className="text-2xs sm:text-xs font-body text-slate-500 dark:text-slate-400">
                            ({allocation.planname})
                        </span>
                    )}
                </div>

                {/* Amount Row - stacks on mobile */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                    {/* Due Amount / Available Limit */}
                    <div className="flex items-center justify-between sm:block">
                        <span className="text-2xs sm:text-xs font-medium font-body text-slate-400 dark:text-slate-500 uppercase tracking-wider sm:block sm:mb-1">
                            {isFinancialAccountType(allocation.referencetype)
                                ? t(
                                      'receipts.availableLimit',
                                      'Available Limit'
                                  )
                                : t('receipts.dueAmount', 'Due Amount')}
                        </span>
                        <div className="flex items-center gap-1.5">
                            <Wallet className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                            <span className="text-sm font-semibold font-body text-slate-800 dark:text-slate-100 tabular-nums">
                                {getMaxAllocatable(allocation) === Infinity
                                    ? t('common.noLimit', 'No Limit')
                                    : formatCurrency(
                                          getMaxAllocatable(allocation)
                                      )}
                            </span>
                        </div>
                    </div>

                    {/* Allocation Input - full width on mobile */}
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full sm:w-auto"
                    >
                        <Input
                            type="number"
                            label={t('receipts.allocation', 'Allocation')}
                            labelClassName="text-2xs sm:text-xs font-medium font-body text-primary-500 dark:text-primary-400 uppercase tracking-wider sm:text-right"
                            step="0.01"
                            min="0"
                            max={
                                getMaxAllocatable(allocation) === Infinity
                                    ? undefined
                                    : getMaxAllocatable(allocation)
                            }
                            disabled={disabled}
                            leftIcon={
                                <span className="text-slate-400 text-xs font-medium">
                                    ₹
                                </span>
                            }
                            inputClassName={clsx(
                                'text-right text-sm font-medium font-body tabular-nums',
                                disabled &&
                                    'cursor-not-allowed bg-slate-100 dark:bg-slate-900',
                                hasError
                                    ? 'border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                                    : allocation.selected
                                      ? 'border-primary-300 dark:border-primary-600 bg-white dark:bg-slate-800 shadow-xs text-primary-700 dark:text-primary-300'
                                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300'
                            )}
                            wrapperClassName="w-full sm:w-28"
                            placeholder="0.00"
                            value={
                                allocation.allocatedamount > 0
                                    ? allocation.allocatedamount
                                    : ''
                            }
                            onChange={(e) => {
                                if (disabled) return
                                const val =
                                    e.target.value === ''
                                        ? 0
                                        : parseFloat(e.target.value)
                                onAmountChange(allocation.referenceid, val)
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}

export default AllocationRow
