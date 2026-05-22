/**
 * Reinsurance Data Table Component
 * Shared table for all reinsurance listing pages
 */
import { useState, Fragment, useRef } from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    MoreVertical,
    Eye,
    Edit,
    Trash2,
    Copy,
    ArrowUp,
    ArrowDown,
} from 'lucide-react'
import { Select } from '@/components/ui'

export interface Column<T> {
    key: string
    header: string
    width?: string
    sortable?: boolean
    render?: (item: T) => React.ReactNode
}

export interface TableAction<T> {
    label: string
    icon: React.ComponentType<{ className?: string }>
    onClick: (item: T) => void | Promise<void>
    variant?: 'default' | 'danger'
    show?: (item: T) => boolean
}

interface RiDataTableProps<T extends { id: string }> {
    data: T[]
    columns: Column<T>[]
    actions?: TableAction<T>[]
    actionsVariant?: 'menu' | 'inline'
    isLoading?: boolean
    page: number
    pageSize: number
    total: number
    onPageChange: (page: number) => void
    onPageSizeChange?: (size: number) => void
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
    onSort?: (column: string) => void
    onRowClick?: (item: T) => void
    emptyMessage?: string
    expandedRows?: Set<string>
    renderExpandedContent?: (item: T) => React.ReactNode
    compact?: boolean
}

interface MenuPosition {
    top: number
    left: number
}

export function RiDataTable<T extends { id: string }>({
    data,
    columns,
    actions,
    actionsVariant = 'menu',
    isLoading,
    page,
    pageSize,
    total,
    onPageChange,
    onPageSizeChange,
    sortBy,
    sortOrder,
    onSort,
    onRowClick,
    emptyMessage = 'No data found',
    expandedRows,
    renderExpandedContent,
    compact = false,
}: RiDataTableProps<T>) {
    const { t } = useTranslation()
    const [openActionId, setOpenActionId] = useState<string | null>(null)
    const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null)
    const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({})
    const totalPages = Math.ceil(total / pageSize)

    const handleActionClick = (e: React.MouseEvent, id: string) => {
        e.stopPropagation()
        if (openActionId === id) {
            setOpenActionId(null)
            setMenuPosition(null)
        } else {
            const button = buttonRefs.current[id]
            if (button) {
                const rect = button.getBoundingClientRect()
                setMenuPosition({
                    top: rect.bottom + 0,
                    left: rect.right - 160,
                })
            }
            setOpenActionId(id)
        }
    }

    const closeMenu = () => {
        setOpenActionId(null)
        setMenuPosition(null)
    }

    const renderSortIcon = (column: string) => {
        if (sortBy !== column) return null
        return sortOrder === 'asc' ? (
            <ArrowUp className="w-4 h-4 ml-1 text-primary-600 dark:text-primary-400" />
        ) : (
            <ArrowDown className="w-4 h-4 ml-1 text-primary-600 dark:text-primary-400" />
        )
    }

    if (isLoading) {
        return (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                <div className="flex items-center justify-center h-64">
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {t('common.loading', 'Loading...')}
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    const activeItem = openActionId
        ? data.find((d) => d.id === openActionId)
        : null

    return (
        <>
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-slate-900/50 border-b border-gray-200 dark:border-slate-700">
                                {columns.map((col) => (
                                    <th
                                        key={col.key}
                                        className={`px-4 ${compact ? 'py-2' : 'py-3'} text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider ${
                                            col.sortable
                                                ? 'cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800'
                                                : ''
                                        }`}
                                        style={{ width: col.width }}
                                        onClick={() =>
                                            col.sortable && onSort?.(col.key)
                                        }
                                    >
                                        <span className="flex items-center whitespace-nowrap">
                                            {col.header}
                                            {col.sortable &&
                                                renderSortIcon(col.key)}
                                        </span>
                                    </th>
                                ))}
                                {actions && actions.length > 0 && (
                                    <th
                                        className={`px-4 ${compact ? 'py-2' : 'py-3'} text-right text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider w-32`}
                                    >
                                        Actions
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                            {data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={
                                            columns.length + (actions ? 1 : 0)
                                        }
                                        className="px-4 py-12 text-center text-gray-500 dark:text-gray-400"
                                    >
                                        {emptyMessage}
                                    </td>
                                </tr>
                            ) : (
                                data.map((item) => (
                                    <Fragment key={item.id}>
                                        <tr
                                            onClick={() => onRowClick?.(item)}
                                            className={`${
                                                onRowClick
                                                    ? 'cursor-pointer'
                                                    : ''
                                            } hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors`}
                                        >
                                            {columns.map((col) => (
                                                <td
                                                    key={col.key}
                                                    className={`px-4 ${compact ? 'py-1.5' : 'py-3'} text-sm text-gray-900 dark:text-gray-100`}
                                                >
                                                    {col.render
                                                        ? col.render(item)
                                                        : ((
                                                              item as Record<
                                                                  string,
                                                                  unknown
                                                              >
                                                          )[
                                                              col.key
                                                          ]?.toString() ?? '-')}
                                                </td>
                                            ))}
                                            {actions && actions.length > 0 && (
                                                <td
                                                    className={`px-4 ${compact ? 'py-1.5' : 'py-3'} text-right`}
                                                >
                                                    {actionsVariant ===
                                                    'inline' ? (
                                                        <div className="flex items-center justify-end gap-1">
                                                            {actions
                                                                .filter(
                                                                    (action) =>
                                                                        !action.show ||
                                                                        action.show(
                                                                            item
                                                                        )
                                                                )
                                                                .map(
                                                                    (
                                                                        action,
                                                                        idx
                                                                    ) => (
                                                                        <div
                                                                            key={
                                                                                idx
                                                                            }
                                                                            className="relative group"
                                                                        >
                                                                            <button
                                                                                onClick={(
                                                                                    e
                                                                                ) => {
                                                                                    e.stopPropagation()
                                                                                    action.onClick(
                                                                                        item
                                                                                    )
                                                                                }}
                                                                                className={`inline-flex items-center justify-center p-1.5 rounded-lg transition-colors ${
                                                                                    action.variant ===
                                                                                    'danger'
                                                                                        ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20'
                                                                                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-primary-600 dark:hover:text-primary-400'
                                                                                }`}
                                                                            >
                                                                                <action.icon className="w-5 h-5" />
                                                                            </button>
                                                                            <div className="absolute bottom-full right-0 mb-1.5 px-2 py-1 text-xs font-medium text-white bg-gray-800 dark:bg-slate-700 rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                                                                                {
                                                                                    action.label
                                                                                }
                                                                                <div className="absolute top-full right-2 border-4 border-transparent border-t-gray-800 dark:border-t-slate-700" />
                                                                            </div>
                                                                        </div>
                                                                    )
                                                                )}
                                                        </div>
                                                    ) : (
                                                        <button
                                                            ref={(el) => {
                                                                buttonRefs.current[
                                                                    item.id
                                                                ] = el
                                                            }}
                                                            onClick={(e) =>
                                                                handleActionClick(
                                                                    e,
                                                                    item.id
                                                                )
                                                            }
                                                            aria-label="Actions"
                                                            className="inline-flex items-center justify-center p-1.5 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                                                        >
                                                            <MoreVertical className="w-5 h-5" />
                                                        </button>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                        {expandedRows?.has(item.id) &&
                                            renderExpandedContent &&
                                            renderExpandedContent(item)}
                                    </Fragment>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900/50">
                    {/* Page Size Selector */}
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        <span>Show</span>
                        <Select
                            value={String(pageSize)}
                            onChange={(value) =>
                                onPageSizeChange?.(Number(value))
                            }
                            options={[10, 25, 50, 100].map((size) => ({
                                value: String(size),
                                label: String(size),
                            }))}
                            size="sm"
                            className="w-20"
                        />
                        <span>
                            of {total} {total === 1 ? 'entry' : 'entries'}
                        </span>
                    </div>

                    {/* Page Navigation */}
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => onPageChange(1)}
                            disabled={page === 1}
                            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronsLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                        </button>
                        <button
                            onClick={() => onPageChange(page - 1)}
                            disabled={page === 1}
                            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                        </button>

                        <div className="flex items-center gap-1 px-2">
                            {Array.from(
                                { length: Math.min(5, totalPages) },
                                (_, i) => {
                                    let pageNum: number
                                    if (totalPages <= 5) {
                                        pageNum = i + 1
                                    } else if (page <= 3) {
                                        pageNum = i + 1
                                    } else if (page >= totalPages - 2) {
                                        pageNum = totalPages - 4 + i
                                    } else {
                                        pageNum = page - 2 + i
                                    }
                                    return (
                                        <button
                                            key={pageNum}
                                            onClick={() =>
                                                onPageChange(pageNum)
                                            }
                                            className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                                                page === pageNum
                                                    ? 'bg-primary-600 text-white'
                                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700'
                                            }`}
                                        >
                                            {pageNum}
                                        </button>
                                    )
                                }
                            )}
                        </div>

                        <button
                            onClick={() => onPageChange(page + 1)}
                            disabled={page === totalPages || totalPages === 0}
                            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronRight className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                        </button>
                        <button
                            onClick={() => onPageChange(totalPages)}
                            disabled={page === totalPages || totalPages === 0}
                            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronsRight className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Action Menu - Rendered via Portal at body level */}
            {openActionId &&
                menuPosition &&
                activeItem &&
                actions &&
                createPortal(
                    <div
                        className="fixed inset-0"
                        style={{ zIndex: 99999 }}
                        onClick={closeMenu}
                    >
                        <div
                            className="fixed w-40 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg shadow-xl py-1"
                            style={{
                                top: menuPosition.top,
                                left: menuPosition.left,
                                zIndex: 99999,
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            {actions
                                .filter(
                                    (action) =>
                                        !action.show || action.show(activeItem)
                                )
                                .map((action, idx) => (
                                    <button
                                        key={idx}
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            action.onClick(activeItem)
                                            closeMenu()
                                        }}
                                        className={`w-full flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors ${
                                            action.variant === 'danger'
                                                ? 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20'
                                                : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-primary-600 dark:hover:text-primary-400'
                                        }`}
                                    >
                                        <action.icon className="w-5 h-5" />
                                        {action.label}
                                    </button>
                                ))}
                        </div>
                    </div>,
                    document.body
                )}
        </>
    )
}

// Common action builders
export const viewAction = <T extends { id: string }>(
    onClick: (item: T) => void
): TableAction<T> => ({
    label: 'View',
    icon: Eye,
    onClick,
})

export const editAction = <T extends { id: string }>(
    onClick: (item: T) => void
): TableAction<T> => ({
    label: 'Edit',
    icon: Edit,
    onClick,
})

export const deleteAction = <T extends { id: string }>(
    onClick: (item: T) => void
): TableAction<T> => ({
    label: 'Delete',
    icon: Trash2,
    onClick,
    variant: 'danger',
})

export const copyAction = <T extends { id: string }>(
    onClick: (item: T) => void
): TableAction<T> => ({
    label: 'Duplicate',
    icon: Copy,
    onClick,
})

export default RiDataTable
