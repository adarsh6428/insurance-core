import React, { useState, useCallback } from 'react'
import { Input } from '../form-inputs/Input'
import type { SequenceInputProps } from './types/SequenceInput.types'

// ============================================================================
// SequenceInput
// ============================================================================

/**
 * A small number input that shows the row's current position (1-based).
 * The user can type a different number and press Enter (or blur) to jump
 * the row to that position.
 */
function SequenceInputComponent({
    index,
    totalItems,
    onMoveToPosition,
    disabled,
}: SequenceInputProps) {
    // null means "not currently being edited" — display the real position
    const [localValue, setLocalValue] = useState<string | null>(null)
    const displayValue = localValue ?? String(index + 1)

    const handleBlur = useCallback(() => {
        if (localValue !== null) {
            const num = parseInt(localValue, 10)
            if (
                !isNaN(num) &&
                num >= 1 &&
                num <= totalItems &&
                num !== index + 1
            ) {
                onMoveToPosition(index, num)
            }
        }
        setLocalValue(null)
    }, [localValue, index, totalItems, onMoveToPosition])

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLInputElement>) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
                setLocalValue(null)
                e.currentTarget.blur()
            }
        },
        []
    )

    return (
        <Input
            type="text"
            value={displayValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onFocus={() => setLocalValue(String(index + 1))}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            size="sm"
            wrapperClassName="w-10"
            className="text-center text-xs! px-1! py-0.5! h-6! shadow-none! ring-1!"
            aria-label="Row position"
        />
    )
}

export const SequenceInput = React.memo(SequenceInputComponent)
