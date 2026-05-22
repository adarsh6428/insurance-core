// ============================================================================
// SequenceInput Props
// ============================================================================

export interface SequenceInputProps {
    /** 0-based current row index */
    index: number
    /** Total number of rows (used to clamp the entered value) */
    totalItems: number
    /** Called when the user confirms a new position (1-based) */
    onMoveToPosition: (fromIndex: number, position: number) => void
    disabled?: boolean
}
