/**
 * ClaimStatusBadge
 * Colored badge for motor claim status values.
 */

import React from 'react'

import type { MotorClaimStatus } from '../../types/motor.types'

// ─── Status Config ────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
    MotorClaimStatus,
    { label: string; color: string }
> = {
    FILED: {
        label: 'Filed',
        color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    },
    SURVEY_PENDING: {
        label: 'Survey Pending',
        color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    },
    SURVEYOR_ASSIGNED: {
        label: 'Surveyor Assigned',
        color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    },
    UNDER_REVIEW: {
        label: 'Under Review',
        color: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
    },
    APPROVED: {
        label: 'Approved',
        color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    },
    PAID: {
        label: 'Paid',
        color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    },
    REJECTED: {
        label: 'Rejected',
        color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    },
    CLOSED: {
        label: 'Closed',
        color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    },
    WITHDRAWN: {
        label: 'Withdrawn',
        color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    },
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ClaimStatusBadgeProps {
    status: MotorClaimStatus
    size?: 'sm' | 'md'
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ClaimStatusBadge: React.FC<ClaimStatusBadgeProps> = ({
    status,
    size = 'md',
}) => {
    const config = STATUS_CONFIG[status]

    if (!config) {
        return null
    }

    const sizeClass =
        size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-xs px-2.5 py-1'

    return (
        <span
            className={`inline-flex items-center rounded-full font-medium ${sizeClass} ${config.color}`}
        >
            {config.label}
        </span>
    )
}
