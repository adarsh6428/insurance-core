import React from 'react'
import { SlidePanel } from '../SlidePanel'
import { formatValue } from './utils'
import type { IMobileDetailPanelProps } from './types/MobileDetailPanel.types'

// ============================================================================
// MobileDetailPanel
// ============================================================================

/**
 * Slide-in panel that renders ALL column data for a single row as a vertical
 * list. Reuses the same value resolution order as TableCell:
 *   render > formula > chip > format > plain string
 */
function MobileDetailPanelInner<T>({
    isOpen,
    onClose,
    item,
    columns,
    allItems,
    title = 'Details',
}: IMobileDetailPanelProps<T>) {
    if (!item) return null

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            size="lg"
            position="right"
            animation="slide-right"
        >
            <div className="divide-y divide-slate-200 dark:divide-slate-700">
                {columns.map((col) => {
                    const headerText =
                        typeof col.header === 'string' ? col.header : col.key

                    // Resolve value: formula → raw
                    const computedValue = col.formula
                        ? col.formula(item, allItems)
                        : undefined
                    const rawValue = col.formula
                        ? computedValue
                        : (item as Record<string, unknown>)[col.key]

                    // Resolve display: render fn → format → plain
                    let display: React.ReactNode
                    if (col.render) {
                        display = col.render(item, 0, computedValue)
                    } else if (col.format) {
                        display = formatValue(
                            rawValue,
                            col.format,
                            col.formatOptions
                        )
                    } else {
                        display = String(rawValue ?? '—')
                    }

                    return (
                        <div key={col.key} className="py-3 px-1">
                            <span className="block text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                                {headerText}
                            </span>
                            <div className="text-sm text-slate-700 dark:text-slate-200">
                                {display}
                            </div>
                        </div>
                    )
                })}
            </div>
        </SlidePanel>
    )
}

export const MobileDetailPanel = React.memo(
    MobileDetailPanelInner
) as typeof MobileDetailPanelInner
