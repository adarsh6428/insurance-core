/**
 * WorkspaceTeamModal - Modal showing a team member's assigned items
 * Premium fintech aesthetic with refined animations
 */
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, User, Briefcase, Clock, FileText, Loader2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import type { WorkspaceTeamModalProps, WorkspaceItem } from './types'

export function WorkspaceTeamModal<T extends WorkspaceItem>({
    isOpen,
    onClose,
    member,
    items,
    isLoading,
    itemLabel,
    emptyIcon,
    renderItem,
}: WorkspaceTeamModalProps<T>) {
    const { t } = useTranslation()
    const modalRef = useRef<HTMLDivElement>(null)
    const previousActiveElement = useRef<HTMLElement | null>(null)

    // Handle escape key and focus trap
    useEffect(() => {
        if (!isOpen) return

        previousActiveElement.current = document.activeElement as HTMLElement

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose()
            }
        }

        document.addEventListener('keydown', handleKeyDown)

        // Lock body scroll with scrollbar compensation
        const scrollbarWidth =
            window.innerWidth - document.documentElement.clientWidth
        document.body.style.overflow = 'hidden'
        document.body.style.paddingRight = `${scrollbarWidth}px`

        // Focus the modal after render
        requestAnimationFrame(() => {
            modalRef.current?.focus()
        })

        return () => {
            document.removeEventListener('keydown', handleKeyDown)
            document.body.style.overflow = ''
            document.body.style.paddingRight = ''
            previousActiveElement.current?.focus()
        }
    }, [isOpen, onClose])

    if (!isOpen || !member) return null

    const totalCount = items.length

    const modalContent = (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-member-modal-title"
        >
            {/* Backdrop with blur */}
            <div
                className="absolute inset-0 bg-slate-900/60 dark:bg-black/70 backdrop-blur-xs animate-fade-in"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Modal Container */}
            <div
                ref={modalRef}
                tabIndex={-1}
                className={clsx(
                    'relative w-full max-w-2xl max-h-[85vh]',
                    'bg-white dark:bg-slate-900',
                    'rounded-2xl shadow-2xl',
                    'border border-slate-200/80 dark:border-slate-700/60',
                    'overflow-hidden flex flex-col',
                    'transform transition-all duration-300 ease-out'
                )}
                style={{
                    animation:
                        'modalEnter 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                }}
            >
                {/* Premium gradient accent bar */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-primary-500 via-primary-400 to-primary-600" />

                {/* Decorative background elements */}
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-linear-to-br from-primary-500-10 to-transparent rounded-full blur-3xl pointer-events-none" />

                {/* Close Button */}
                <button
                    onClick={onClose}
                    className={clsx(
                        'absolute top-4 right-4 z-10',
                        'w-9 h-9 rounded-xl',
                        'flex items-center justify-center',
                        'bg-slate-100 dark:bg-slate-800',
                        'text-slate-500 dark:text-slate-400',
                        'hover:bg-slate-200 dark:hover:bg-slate-700',
                        'hover:text-slate-700 dark:hover:text-slate-200',
                        'transition-all duration-200',
                        'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900'
                    )}
                    aria-label={t('common.close', 'Close')}
                >
                    <X className="w-4 h-4" />
                </button>

                {/* Header - Fixed */}
                <div className="relative p-6 pb-4 border-b border-slate-200 dark:border-slate-700/60">
                    {/* Member Header */}
                    <div className="flex items-center gap-4 mb-4">
                        {/* Avatar */}
                        <div className="relative">
                            <div
                                className={clsx(
                                    'w-14 h-14 rounded-xl',
                                    'bg-linear-to-br from-primary-500 to-primary-600',
                                    'dark:from-primary-400 dark:to-primary-500',
                                    'flex items-center justify-center',
                                    'shadow-lg shadow-primary-500-25',
                                    'ring-3 ring-white dark:ring-slate-800'
                                )}
                            >
                                <User className="w-7 h-7 text-white" />
                            </div>
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-800" />
                        </div>

                        {/* Name and Role */}
                        <div className="flex-1 min-w-0">
                            <h2
                                id="team-member-modal-title"
                                className="text-lg font-semibold text-slate-900 dark:text-white tracking-tight truncate"
                            >
                                {member.name}
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                                <Briefcase className="w-3.5 h-3.5" />
                                {member.role}
                            </p>
                        </div>
                    </div>

                    {/* Statistics Row - only show if not loading and has data */}
                    {!isLoading && totalCount > 0 && (
                        <div className="flex items-center gap-3">
                            {/* Total Assigned */}
                            <div
                                className={clsx(
                                    'flex items-center gap-2 px-3 py-1.5 rounded-lg',
                                    'bg-primary-50 dark:bg-slate-800',
                                    'border border-primary-200-60 dark:border-slate-700'
                                )}
                            >
                                <Clock className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                                <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
                                    {t(
                                        'workspace.pendingCount',
                                        '{{count}} Pending',
                                        { count: totalCount }
                                    )}
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Items List - Scrollable */}
                <div className="flex-1 overflow-y-auto p-4">
                    <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-3 px-2">
                        {t(
                            'workspace.assignedItems',
                            'Assigned {{itemLabel}}',
                            { itemLabel }
                        )}
                    </h3>

                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-primary-500 mb-3" />
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('common.loading', 'Loading...')}
                            </p>
                        </div>
                    ) : items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3 text-slate-400">
                                {emptyIcon || <FileText className="w-7 h-7" />}
                            </div>
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                {t(
                                    'workspace.noItemsAssigned',
                                    'No {{itemLabel}} assigned',
                                    { itemLabel }
                                )}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                {t(
                                    'workspace.memberNoItems',
                                    'This team member has no {{itemLabel}} in their queue.',
                                    { itemLabel }
                                )}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {items.map((item, index) => (
                                <div
                                    key={item.id}
                                    className={clsx(
                                        'group relative p-4',
                                        'bg-slate-50 dark:bg-slate-800/50',
                                        'hover:bg-slate-100 dark:hover:bg-slate-800',
                                        'border border-slate-200/60 dark:border-slate-700/50',
                                        'rounded-xl transition-all duration-200',
                                        'animate-fade-in'
                                    )}
                                    style={{
                                        animationDelay: `${index * 50}ms`,
                                    }}
                                >
                                    {renderItem(item, index)}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Custom animation styles */}
            <style>{`
        @keyframes modalEnter {
          from {
            opacity: 0;
            transform: scale(0.95) translateY(10px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
        </div>
    )

    return createPortal(modalContent, document.body)
}
