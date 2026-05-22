import React from 'react'

// ============================================================================
// Mobile Config
// ============================================================================

export interface IMobileConfig<T> {
    /** Column key whose value is displayed as the card title */
    titleKey: string
    /** Column key whose value is displayed as a subtitle (optional, truncated) */
    subtitleKey?: string
    /** Column keys to show as compact label:value pairs on the card */
    visibleKeys?: string[]
    /** Actions for the overflow menu on each card. Receives the item and its index. */
    actions?: (item: T, index: number) => IMobileAction[]
    /** Viewport width breakpoint for mobile detection (default 768) */
    breakpoint?: number
}

export interface IMobileAction {
    key: string
    label: string
    icon: React.ComponentType<{ className?: string }>
    onClick: () => void
    disabled?: boolean
}
