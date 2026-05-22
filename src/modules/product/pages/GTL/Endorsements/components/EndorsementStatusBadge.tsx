/**
 * EndorsementStatusBadge - Status badge for GTL endorsement status display
 * Statuses: DRAFT, SUBMITTED, PENDING_UW, APPROVED, REJECTED, PROCESSED, CANCELLED
 */
import { clsx } from 'clsx'
import React from 'react'

import {
    GTL_ENDORSEMENT_STATUS_LABELS,
    GTL_ENDORSEMENT_STATUS_COLORS,
} from '../hooks/useGTLEndorsement'
import type { GTLEndorsementStatus } from '../hooks/useGTLEndorsement'

// ============================================================================
// Types
// ============================================================================

interface IEndorsementStatusBadgeProps {
    status: string
    size?: 'sm' | 'md'
}

// ============================================================================
// Constants
// ============================================================================

const SIZE_CLASSES: Record<'sm' | 'md', string> = {
    sm: 'px-2.5 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
}

// ============================================================================
// Component
// ============================================================================

export const EndorsementStatusBadge: React.FC<IEndorsementStatusBadgeProps> = ({
    status,
    size = 'sm',
}) => {
    const typedStatus = status as GTLEndorsementStatus
    const colors =
        GTL_ENDORSEMENT_STATUS_COLORS[typedStatus] ||
        GTL_ENDORSEMENT_STATUS_COLORS.DRAFT
    return (
        <span
            className={clsx(
                'inline-flex items-center rounded-full font-medium',
                SIZE_CLASSES[size],
                colors.bg,
                colors.text,
                colors.darkBg,
                colors.darkText
            )}
        >
            {GTL_ENDORSEMENT_STATUS_LABELS[typedStatus] || status}
        </span>
    )
}
