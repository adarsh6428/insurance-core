/**
 * AllocationTable - Card-based allocation list by reference type
 * Matches the MappingsTab card style from receipt details
 * Supports accordion mode for multi-purpose selection
 */
import { clsx } from 'clsx'
import {
    Waypoints,
    ChevronDown,
    ChevronRight,
    Check,
    IndianRupee,
} from 'lucide-react'
import React, { useMemo } from 'react'

import { formatCurrencyByCode } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { getReferenceTypeLabel } from '@modules/banking/services/receiptService'

import { AllocationRow } from './AllocationRow'
import type { AllocationTableProps } from './types'

export const AllocationTable: React.FC<AllocationTableProps> = ({
    type,
    allocations,
    onToggle,
    onAmountChange,
    disabled = false,
    isExpanded,
    onToggleExpand,
    currencyCode = 'INR',
}) => {
    const { t } = useTranslation()
    const isCashDeposit = type === 'CASHDEPOSIT'

    // Check if accordion mode is enabled (when onToggleExpand is provided)
    const isAccordionMode = onToggleExpand !== undefined

    // Calculate summary for collapsed state
    const summary = useMemo(() => {
        const selectedItems = allocations.filter((a) => a.selected)
        const totalAllocated = selectedItems.reduce(
            (sum, a) => sum + a.allocatedamount,
            0
        )
        return {
            selectedCount: selectedItems.length,
            totalCount: allocations.length,
            totalAllocated,
        }
    }, [allocations])

    const getTypeLabel = () => {
        if (isCashDeposit)
            return t('receipts.cashDepositAccount', 'Cash Deposit Account')
        if (type === 'BANKGUARANTEE')
            return t('receipts.bankGuaranteeAccount', 'Bank Guarantee Account')
        if (type === 'CREDITLINE')
            return t('receipts.creditLineAccount', 'Credit Line Account')
        return getReferenceTypeLabel(type)
    }

    // Accordion header with expand/collapse
    const renderHeader = () => {
        const hasAllocations = summary.selectedCount > 0

        return (
            <div
                className={clsx(
                    'flex items-center gap-2 px-1',
                    isAccordionMode &&
                        'cursor-pointer select-none py-2 -my-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors'
                )}
                onClick={isAccordionMode ? onToggleExpand : undefined}
                role={isAccordionMode ? 'button' : undefined}
                aria-expanded={isAccordionMode ? isExpanded : undefined}
            >
                {/* Expand/collapse icon for accordion mode */}
                {isAccordionMode && (
                    <div className="shrink-0">
                        {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                        ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                        )}
                    </div>
                )}

                <Waypoints className="w-4 h-4 text-primary-500" />
                <span className="text-sm font-semibold font-body text-slate-800 dark:text-slate-100 tracking-tight">
                    {getTypeLabel()}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium font-body text-slate-600 dark:text-slate-300">
                    {allocations.length}
                </span>

                {/* Collapsed summary - show when accordion is collapsed and has allocations */}
                {isAccordionMode && !isExpanded && hasAllocations && (
                    <div className="flex items-center gap-2 ml-2">
                        <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800">
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-xs font-medium font-body text-emerald-700 dark:text-emerald-300">
                                {summary.selectedCount}{' '}
                                {t('common.selected', 'selected')}
                            </span>
                        </div>
                        <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-800">
                            <IndianRupee className="w-3 h-3 text-primary-600 dark:text-primary-400" />
                            <span className="text-xs font-medium font-body tabular-nums text-primary-700 dark:text-primary-300">
                                {formatCurrencyByCode(
                                    summary.totalAllocated,
                                    currencyCode
                                )}
                            </span>
                        </div>
                    </div>
                )}

                <div className="flex-1 h-px bg-linear-to-r from-slate-200 dark:from-slate-700 to-transparent" />
            </div>
        )
    }

    return (
        <div className="space-y-3">
            {/* Section header */}
            {renderHeader()}

            {/* Card list - hide when collapsed in accordion mode */}
            {(!isAccordionMode || isExpanded) && (
                <div className="space-y-2">
                    {allocations.map((alloc) => (
                        <AllocationRow
                            key={alloc.referenceid}
                            allocation={alloc}
                            referenceType={type}
                            onToggle={onToggle}
                            onAmountChange={onAmountChange}
                            disabled={disabled}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}

export default AllocationTable
