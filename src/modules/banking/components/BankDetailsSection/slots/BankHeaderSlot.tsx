/**
 * BankHeaderSlot - Default header for bank detail card
 * Can be overridden by clients via registry
 */
import React from 'react'

import { type BankHeaderSlotProps } from '@/lib/registry'

export const BankHeaderSlot: React.FC<BankHeaderSlotProps> = ({
    bank,
    index,
    isOnlyBank,
    onRemove,
    onSetPrimary,
}) => {
    return (
        <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Bank Account #{index + 1}
                </span>
                {bank.isprimary && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full">
                        ★ Primary
                    </span>
                )}
            </div>
            <div className="flex items-center gap-2">
                {!bank.isprimary && (
                    <button
                        type="button"
                        onClick={() => onSetPrimary(bank.id)}
                        className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                    >
                        ★ Set Primary
                    </button>
                )}
                {!isOnlyBank && (
                    <button
                        type="button"
                        onClick={() => onRemove(bank.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded transition-colors"
                    >
                        ✕
                    </button>
                )}
            </div>
        </div>
    )
}

export default BankHeaderSlot
