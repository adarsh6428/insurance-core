/**
 * MasterTable - Reusable table components for master data pages
 * Provides consistent styling across all master tables
 */
import React from 'react'

// ===== Types =====
export interface TableColumn {
    key: string
    header: string
    width: string
    align?: 'left' | 'center' | 'right'
}

interface MasterTableProps {
    columns: TableColumn[]
    children: React.ReactNode
    className?: string
}

interface MasterTableHeaderProps {
    columns: TableColumn[]
}

interface MasterTableRowProps {
    columns: TableColumn[]
    isEven?: boolean
    children: React.ReactNode
    onClick?: () => void
}

interface MasterTableCellProps {
    align?: 'left' | 'center' | 'right'
    className?: string
    children: React.ReactNode
}

// ===== Helper Functions =====
const getGridTemplateColumns = (columns: TableColumn[]): string => {
    return columns.map((col) => col.width).join('_')
}

const getAlignmentClass = (align?: 'left' | 'center' | 'right'): string => {
    switch (align) {
        case 'center':
            return 'text-center'
        case 'right':
            return 'text-right'
        default:
            return 'text-left'
    }
}

// ===== Components =====

/**
 * MasterTable - Main table wrapper
 */
export function MasterTable({ columns, children, className = '' }: MasterTableProps) {
    const gridCols = `grid-cols-[${getGridTemplateColumns(columns)}]`

    return (
        <div
            className={`bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden ${className}`}
            data-grid-cols={gridCols}
        >
            {children}
        </div>
    )
}

/**
 * MasterTableHeader - Table header row
 */
export function MasterTableHeader({ columns }: MasterTableHeaderProps) {
    const gridStyle = {
        display: 'grid',
        gridTemplateColumns: columns.map((col) => col.width).join(' '),
    }

    return (
        <div
            className="bg-slate-50 dark:bg-slate-700/50 border-b border-gray-200 dark:border-slate-600"
            style={gridStyle}
        >
            {columns.map((column) => (
                <div
                    key={column.key}
                    className={`px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider ${getAlignmentClass(column.align)}`}
                >
                    {column.header}
                </div>
            ))}
        </div>
    )
}

/**
 * MasterTableBody - Table body wrapper
 */
export function MasterTableBody({ children }: { children: React.ReactNode }) {
    return (
        <div className="divide-y divide-gray-100 dark:divide-slate-700/50">
            {children}
        </div>
    )
}

/**
 * MasterTableRow - Individual table row
 */
export function MasterTableRow({
    columns,
    isEven = false,
    children,
    onClick,
}: MasterTableRowProps) {
    const gridStyle = {
        display: 'grid',
        gridTemplateColumns: columns.map((col) => col.width).join(' '),
    }

    return (
        <div
            className={`items-center hover:bg-primary-50/50 dark:hover:bg-slate-700/50 transition-colors ${
                isEven ? 'bg-white dark:bg-slate-800' : 'bg-slate-50/30 dark:bg-slate-800/50'
            } ${onClick ? 'cursor-pointer' : ''}`}
            style={gridStyle}
            onClick={onClick}
        >
            {children}
        </div>
    )
}

/**
 * MasterTableCell - Individual table cell
 */
export function MasterTableCell({
    align = 'left',
    className = '',
    children,
}: MasterTableCellProps) {
    return (
        <div className={`px-4 py-2 ${getAlignmentClass(align)} ${className}`}>
            {children}
        </div>
    )
}

// ===== Pre-styled Cell Variants =====

/**
 * CodeCell - For displaying codes (primary color, monospace)
 */
export function CodeCell({ children }: { children: React.ReactNode }) {
    return (
        <MasterTableCell>
            <span className="font-mono text-sm font-semibold text-primary-600 dark:text-primary-400">
                {children}
            </span>
        </MasterTableCell>
    )
}

/**
 * TextCell - For displaying regular text
 */
export function TextCell({
    children,
    align = 'left',
    truncate = false,
}: {
    children: React.ReactNode
    align?: 'left' | 'center' | 'right'
    truncate?: boolean
}) {
    return (
        <MasterTableCell align={align} className={truncate ? 'truncate' : ''}>
            <span className="text-sm text-gray-800 dark:text-gray-200">{children}</span>
        </MasterTableCell>
    )
}

/**
 * SecondaryTextCell - For displaying secondary/muted text
 */
export function SecondaryTextCell({
    children,
    align = 'left',
    truncate = false,
    title,
}: {
    children: React.ReactNode
    align?: 'left' | 'center' | 'right'
    truncate?: boolean
    title?: string
}) {
    return (
        <MasterTableCell align={align} className={truncate ? 'truncate' : ''}>
            <span
                className="text-sm text-slate-500 dark:text-slate-400"
                title={title}
            >
                {children}
            </span>
        </MasterTableCell>
    )
}

/**
 * MonoCell - For displaying monospace text (codes, numbers)
 */
export function MonoCell({
    children,
    align = 'left',
}: {
    children: React.ReactNode
    align?: 'left' | 'center' | 'right'
}) {
    return (
        <MasterTableCell align={align}>
            <span className="font-mono text-sm text-slate-600 dark:text-slate-400">
                {children}
            </span>
        </MasterTableCell>
    )
}

/**
 * BadgeCell - For displaying badges/tags
 */
export function BadgeCell({
    children,
    variant = 'default',
    align = 'left',
}: {
    children: React.ReactNode
    variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger'
    align?: 'left' | 'center' | 'right'
}) {
    const variantClasses = {
        default: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
        primary: 'bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300',
        success: 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300',
        warning: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300',
        danger: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300',
    }

    return (
        <MasterTableCell align={align}>
            <span
                className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${variantClasses[variant]}`}
            >
                {children}
            </span>
        </MasterTableCell>
    )
}

export default MasterTable
