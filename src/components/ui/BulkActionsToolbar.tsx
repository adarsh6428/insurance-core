/**
 * BulkActionsToolbar - Floating toolbar for bulk operations
 *
 * Features:
 * - Appears when items are selected
 * - Configurable actions
 * - Confirmation dialogs
 * - Loading states
 * - Keyboard shortcuts
 * - Responsive design
 */
import React, { useState, useCallback } from 'react'
import { clsx } from 'clsx'
import {
    X,
    Trash2,
    Download,
    Send,
    Archive,
    CheckCircle,
    XCircle,
    MoreHorizontal,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button, IconButton } from './Button'
import { WarningModal } from './feedback'

export interface BulkAction {
    /** Unique action ID */
    id: string
    /** Action label */
    label: string
    /** Action icon */
    icon: React.ReactNode
    /** Action handler */
    onClick: (selectedIds: Set<string | number>) => Promise<void> | void
    /** Require confirmation */
    confirm?: boolean
    /** Confirmation message */
    confirmMessage?: string
    /** Action variant for styling */
    variant?: 'default' | 'danger' | 'success' | 'warning'
    /** Keyboard shortcut */
    shortcut?: string
    /** Disabled state */
    disabled?: boolean
    /** Show in overflow menu only */
    overflow?: boolean
}

export interface BulkActionsToolbarProps {
    /** Selected item IDs */
    selectedIds: Set<string | number>
    /** Total item count */
    totalCount: number
    /** Available actions */
    actions: BulkAction[]
    /** Clear selection callback */
    onClearSelection: () => void
    /** Select all callback */
    onSelectAll?: () => void
    /** Custom class name */
    className?: string
    /** Position */
    position?: 'top' | 'bottom'
}

// Common bulk actions factory
export const createBulkActions = {
    delete: (
        onDelete: (ids: Set<string | number>) => Promise<void>
    ): BulkAction => ({
        id: 'delete',
        label: 'Delete',
        icon: <Trash2 className="w-4 h-4" />,
        variant: 'danger',
        confirm: true,
        confirmMessage:
            'Are you sure you want to delete the selected items? This action cannot be undone.',
        onClick: onDelete,
        shortcut: 'Del',
    }),

    export: (
        onExport: (ids: Set<string | number>) => Promise<void>
    ): BulkAction => ({
        id: 'export',
        label: 'Export',
        icon: <Download className="w-4 h-4" />,
        onClick: onExport,
        shortcut: 'Ctrl+E',
    }),

    archive: (
        onArchive: (ids: Set<string | number>) => Promise<void>
    ): BulkAction => ({
        id: 'archive',
        label: 'Archive',
        icon: <Archive className="w-4 h-4" />,
        confirm: true,
        confirmMessage: 'Are you sure you want to archive the selected items?',
        onClick: onArchive,
    }),

    approve: (
        onApprove: (ids: Set<string | number>) => Promise<void>
    ): BulkAction => ({
        id: 'approve',
        label: 'Approve',
        icon: <CheckCircle className="w-4 h-4" />,
        variant: 'success',
        onClick: onApprove,
    }),

    reject: (
        onReject: (ids: Set<string | number>) => Promise<void>
    ): BulkAction => ({
        id: 'reject',
        label: 'Reject',
        icon: <XCircle className="w-4 h-4" />,
        variant: 'danger',
        confirm: true,
        confirmMessage: 'Are you sure you want to reject the selected items?',
        onClick: onReject,
    }),

    send: (
        onSend: (ids: Set<string | number>) => Promise<void>
    ): BulkAction => ({
        id: 'send',
        label: 'Send',
        icon: <Send className="w-4 h-4" />,
        onClick: onSend,
    }),
}

export const BulkActionsToolbar: React.FC<BulkActionsToolbarProps> = ({
    selectedIds,
    totalCount,
    actions,
    onClearSelection,
    onSelectAll,
    className,
    position = 'bottom',
}) => {
    const { t } = useTranslation()
    const [loadingAction, setLoadingAction] = useState<string | null>(null)
    const [confirmAction, setConfirmAction] = useState<BulkAction | null>(null)
    const [showOverflow, setShowOverflow] = useState(false)

    const selectedCount = selectedIds.size
    const allSelected = selectedCount === totalCount && totalCount > 0

    // Handle action click
    const handleAction = useCallback(
        async (action: BulkAction) => {
            if (action.confirm) {
                setConfirmAction(action)
                return
            }

            setLoadingAction(action.id)
            try {
                await action.onClick(selectedIds)
            } finally {
                setLoadingAction(null)
            }
        },
        [selectedIds]
    )

    // Handle confirmed action
    const handleConfirm = useCallback(async () => {
        if (!confirmAction) return

        setLoadingAction(confirmAction.id)
        setConfirmAction(null)

        try {
            await confirmAction.onClick(selectedIds)
        } finally {
            setLoadingAction(null)
        }
    }, [confirmAction, selectedIds])

    // Separate visible and overflow actions
    const visibleActions = actions.filter((a) => !a.overflow)
    const overflowActions = actions.filter((a) => a.overflow)

    // Get variant styles
    const getVariantStyles = (variant: BulkAction['variant'] = 'default') => {
        switch (variant) {
            case 'danger':
                return 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-900/20'
            case 'success':
                return 'text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/20'
            case 'warning':
                return 'text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/20'
            default:
                return 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
        }
    }

    if (selectedCount === 0) return null

    return (
        <>
            <div
                className={clsx(
                    'fixed left-1/2 -translate-x-1/2 z-40',
                    position === 'bottom' ? 'bottom-6' : 'top-20',
                    'animate-slide-in-up',
                    className
                )}
            >
                <div
                    className={clsx(
                        'flex items-center gap-1 px-2 py-1.5 rounded-xl',
                        'bg-white dark:bg-slate-800',
                        'border border-slate-200 dark:border-slate-700',
                        'shadow-xl shadow-black/10 dark:shadow-black/30'
                    )}
                >
                    {/* Selection info */}
                    <div className="flex items-center gap-2 px-3 py-1.5 border-r border-slate-200 dark:border-slate-700">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t('common.itemsSelected', '{{count}} selected', {
                                count: selectedCount,
                            })}
                        </span>

                        {onSelectAll && !allSelected && (
                            <Button
                                variant="link"
                                size="xs"
                                onClick={onSelectAll}
                                className="text-xs text-primary-600 dark:text-primary-400"
                            >
                                {t('common.selectAll', 'Select all {{count}}', {
                                    count: totalCount,
                                })}
                            </Button>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 px-1">
                        {visibleActions.map((action) => (
                            <button
                                key={action.id}
                                onClick={() => handleAction(action)}
                                disabled={
                                    action.disabled ||
                                    loadingAction === action.id
                                }
                                className={clsx(
                                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg',
                                    'text-sm font-medium',
                                    'transition-colors duration-150',
                                    'disabled:opacity-50 disabled:cursor-not-allowed',
                                    getVariantStyles(action.variant)
                                )}
                                title={
                                    action.shortcut
                                        ? `${action.label} (${action.shortcut})`
                                        : action.label
                                }
                            >
                                {loadingAction === action.id ? (
                                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                ) : (
                                    action.icon
                                )}
                                <span className="hidden sm:inline">
                                    {action.label}
                                </span>
                            </button>
                        ))}

                        {/* Overflow menu */}
                        {overflowActions.length > 0 && (
                            <div className="relative">
                                <IconButton
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                        setShowOverflow(!showOverflow)
                                    }
                                    className={clsx(
                                        'rounded-lg',
                                        'text-slate-600 hover:bg-slate-100',
                                        'dark:text-slate-400 dark:hover:bg-slate-800'
                                    )}
                                    aria-label={t(
                                        'common.moreActions',
                                        'More actions'
                                    )}
                                    icon={
                                        <MoreHorizontal className="w-4 h-4" />
                                    }
                                />

                                {showOverflow && (
                                    <>
                                        <div
                                            className="fixed inset-0 z-10"
                                            onClick={() =>
                                                setShowOverflow(false)
                                            }
                                        />
                                        <div
                                            className={clsx(
                                                'absolute right-0 bottom-full mb-2 z-20',
                                                'min-w-[160px] py-1 rounded-lg',
                                                'bg-white dark:bg-slate-800',
                                                'border border-slate-200 dark:border-slate-700',
                                                'shadow-lg'
                                            )}
                                        >
                                            {overflowActions.map((action) => (
                                                <button
                                                    key={action.id}
                                                    onClick={() => {
                                                        setShowOverflow(false)
                                                        handleAction(action)
                                                    }}
                                                    disabled={
                                                        action.disabled ||
                                                        loadingAction ===
                                                            action.id
                                                    }
                                                    className={clsx(
                                                        'w-full flex items-center gap-2 px-3 py-2',
                                                        'text-sm text-left',
                                                        'disabled:opacity-50 disabled:cursor-not-allowed',
                                                        getVariantStyles(
                                                            action.variant
                                                        )
                                                    )}
                                                >
                                                    {action.icon}
                                                    <span>{action.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Clear selection */}
                    <IconButton
                        variant="ghost"
                        size="sm"
                        onClick={onClearSelection}
                        className={clsx(
                            'rounded-lg ml-1',
                            'text-slate-400 hover:text-slate-600 hover:bg-slate-100',
                            'dark:text-slate-500 dark:hover:text-slate-300 dark:hover:bg-slate-800'
                        )}
                        aria-label={t(
                            'common.clearSelection',
                            'Clear selection'
                        )}
                        icon={<X className="w-4 h-4" />}
                    />
                </div>
            </div>

            {/* Confirmation modal */}
            {confirmAction && (
                <WarningModal
                    isOpen={true}
                    onClose={() => setConfirmAction(null)}
                    onConfirm={handleConfirm}
                    title={confirmAction.label}
                    message={
                        confirmAction.confirmMessage ||
                        `Are you sure you want to ${confirmAction.label.toLowerCase()} ${selectedCount} item(s)?`
                    }
                    confirmLabel={confirmAction.label}
                />
            )}
        </>
    )
}

export default BulkActionsToolbar
