/**
 * EndorsementStatusBadge - Shared status badge for endorsement status display
 * Replaces inline StatusBadge definitions across endorsement components.
 */
import React from 'react'
import { clsx } from 'clsx'
import {
    GHI_ENDORSEMENT_STATUS_LABELS,
    GHI_ENDORSEMENT_STATUS_COLORS,
} from '../../types/ghiEndorsement.types'
import type { GHIEndorsementStatus } from '../../types/ghiEndorsement.types'

// ============================================================================
// Types
// ============================================================================

interface IEndorsementStatusBadgeProps {
    status: GHIEndorsementStatus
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
    const colors =
        GHI_ENDORSEMENT_STATUS_COLORS[status] ||
        GHI_ENDORSEMENT_STATUS_COLORS.DRAFT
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
            {GHI_ENDORSEMENT_STATUS_LABELS[status] || status}
        </span>
    )
}
