import React from 'react'

import {
    GTL_PLAN_STATUS_LABELS,
    GTL_PLAN_STATUS_COLORS,
} from '../constants/gtl'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface IGTLStatusBadgeProps {
    status: string
    size?: 'sm' | 'md'
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const SIZE_CLASSES: Record<string, string> = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
}

export const GTLStatusBadge: React.FC<IGTLStatusBadgeProps> = ({
    status,
    size = 'md',
}) => {
    const label = GTL_PLAN_STATUS_LABELS[status] || status
    const colorClasses =
        GTL_PLAN_STATUS_COLORS[status] ||
        'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-gray-400'
    const sizeClasses = SIZE_CLASSES[size] || SIZE_CLASSES.md

    return (
        <span
            className={`inline-flex items-center font-medium rounded-full whitespace-nowrap ${colorClasses} ${sizeClasses}`}
        >
            {label}
        </span>
    )
}
