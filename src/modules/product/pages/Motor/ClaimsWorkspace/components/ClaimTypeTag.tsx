/**
 * ClaimTypeTag
 * Colored tag for motor claim type values.
 */

import React from 'react'

import type { MotorClaimType } from '../../types/motor.types'

// ─── Type Config ──────────────────────────────────────────────────────────────

const TYPE_CONFIG: Record<MotorClaimType, { label: string; color: string }> = {
    OD: {
        label: 'Own Damage',
        color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    },
    TP: {
        label: 'Third Party',
        color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    },
    PA: {
        label: 'Personal Accident',
        color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    },
    THEFT: {
        label: 'Theft',
        color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    },
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ClaimTypeTagProps {
    type: MotorClaimType
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ClaimTypeTag: React.FC<ClaimTypeTagProps> = ({ type }) => {
    const config = TYPE_CONFIG[type]

    if (!config) {
        return null
    }

    return (
        <span
            className={`inline-flex items-center rounded-md text-xs font-medium px-2 py-0.5 ${config.color}`}
        >
            {config.label}
        </span>
    )
}
