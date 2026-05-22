import React from 'react'

import type { MotorEndorsementStatus } from '../../types/motor.types'

interface IEndorsementStatusBadgeProps {
    status: MotorEndorsementStatus
    size?: 'sm' | 'md'
}

const STATUS_CONFIG: Record<
    MotorEndorsementStatus,
    { label: string; className: string; dotClass: string }
> = {
    PENDING: {
        label: 'Pending',
        className:
            'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
        dotClass: 'bg-amber-500',
    },
    IN_REVIEW: {
        label: 'In Review',
        className:
            'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
        dotClass: 'bg-blue-500',
    },
    APPROVED: {
        label: 'Approved',
        className:
            'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
        dotClass: 'bg-emerald-500',
    },
    REJECTED: {
        label: 'Rejected',
        className:
            'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
        dotClass: 'bg-red-500',
    },
}

export const EndorsementStatusBadge: React.FC<IEndorsementStatusBadgeProps> = ({
    status,
    size = 'md',
}) => {
    const config = STATUS_CONFIG[status]
    const sizeClass =
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'

    return (
        <span
            className={`inline-flex items-center gap-1.5 font-medium rounded-full ${sizeClass} ${config.className}`}
        >
            <span className={`w-1.5 h-1.5 rounded-full ${config.dotClass}`} />
            {config.label}
        </span>
    )
}
