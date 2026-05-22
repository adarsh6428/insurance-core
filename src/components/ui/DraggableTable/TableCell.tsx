import React from 'react'
import { Badge } from '../Badge'
import { Input } from '../form-inputs/Input'
import { Select } from '../form-inputs/Select'
import { formatValue } from './utils'
import type { IChipVariant } from './types/index'
import type { TableCellProps } from './types/TableCell.types'

// ============================================================================
// Chip → Badge variant mapping
// ============================================================================

const CHIP_TO_BADGE: Record<
    IChipVariant,
    'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'
> = {
    default: 'default',
    primary: 'primary',
    success: 'success',
    warning: 'warning',
    danger: 'danger',
    info: 'info',
}

// ============================================================================
// TableCell
// ============================================================================

/**
 * Renders the content of a single table cell.
 *
 * Priority order:
 * 1. Custom `render` function on the column → use as-is
 * 2. `cellType: 'chip'`  → Badge component
 * 3. `cellType: 'input'` → Input component
 * 4. `cellType: 'select'`→ Select component
 * 5. `format` property   → formatted number/currency/percentage
 * 6. Default             → plain string
 */
function TableCellComponent<T>({
    item,
    column,
    index,
    computedValue,
}: TableCellProps<T>): React.ReactElement {
    // Custom render always wins
    if (column.render) {
        return <>{column.render(item, index, computedValue)}</>
    }

    const rawValue = column.formula
        ? computedValue
        : (item as Record<string, unknown>)[column.key]

    switch (column.cellType) {
        // ── Chip — uses Badge component ─────────────────────────────────────
        case 'chip': {
            const chipVariant =
                typeof column.chipVariant === 'function'
                    ? column.chipVariant(rawValue, item)
                    : (column.chipVariant ?? 'default')
            return (
                <Badge
                    variant={CHIP_TO_BADGE[chipVariant] ?? 'default'}
                    size="sm"
                >
                    {String(rawValue ?? '')}
                </Badge>
            )
        }

        // ── Input — uses Input component ────────────────────────────────────
        case 'input':
            return (
                <Input
                    type={column.inputType || 'text'}
                    value={String(rawValue ?? '')}
                    onChange={(e) =>
                        column.onCellChange?.(item, column.key, e.target.value)
                    }
                    placeholder={column.placeholder}
                    size="sm"
                />
            )

        // ── Select — uses Select component ──────────────────────────────────
        case 'select':
            return (
                <Select
                    value={String(rawValue ?? '')}
                    onChange={(value) =>
                        column.onCellChange?.(item, column.key, String(value))
                    }
                    options={
                        column.options?.map((opt) => ({
                            value: opt.value,
                            label: opt.label,
                        })) ?? []
                    }
                    placeholder={column.placeholder}
                    size="sm"
                />
            )

        // ── Plain text (with optional number formatting) ────────────────────
        default:
            if (column.format)
                return (
                    <>
                        {formatValue(
                            rawValue,
                            column.format,
                            column.formatOptions
                        )}
                    </>
                )
            return <>{String(rawValue ?? '')}</>
    }
}

export const TableCell = React.memo(
    TableCellComponent
) as typeof TableCellComponent
