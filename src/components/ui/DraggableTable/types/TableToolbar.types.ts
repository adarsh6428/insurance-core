import React from 'react'
import type { IDraggableTableConfig } from './config.types'

// ============================================================================
// TableToolbar Props
// ============================================================================

export interface TableToolbarProps {
    config: Required<IDraggableTableConfig>
    searchValue: string
    onSearchChange: (term: string) => void
    searchPlaceholder?: string
    onUpload?: (file: File) => void
    uploadAccept?: string
    onDownload?: () => void
    /** True when the row order differs from the last saved state */
    isDirty: boolean
    onSave?: () => void
    /** Slot for extra custom content on the right side of the toolbar */
    toolbarExtra?: React.ReactNode
    /** When provided, an "Add Row" button appears in the toolbar */
    onAddRow?: () => void
}
