import React from 'react'

import type { DueReferenceType } from '@/types/receipt.types'
import { getReferenceTypeLabel } from '@modules/banking/services/receiptService'

export const ReferenceTypeBadge: React.FC<{
    type: DueReferenceType | string
}> = ({ type }) => {
    const colors: Partial<Record<DueReferenceType, string>> = {
        PROPOSAL:
            'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        POLICY: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
        ENDORSEMENT:
            'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        CLAIM: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    }

    const colorClass =
        (colors as Record<string, string>)[type] ||
        'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'

    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${colorClass}`}
        >
            {getReferenceTypeLabel(type)}
        </span>
    )
}
