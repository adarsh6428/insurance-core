/**
 * QuoteSummaryDrawer — Floating summary card for quote wizards
 *
 * Lightweight popover card anchored bottom-right near the trigger.
 * Shows consolidated selections across steps with "Edit" navigation.
 * Uses portal + scale/fade animation — no heavy sidebar.
 *
 * Supports: dark mode, i18n, responsive, keyboard dismiss (Esc)
 */
import React, { useMemo, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
    ClipboardList,
    Shield,
    Pencil,
    Check,
    X,
    IndianRupee,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { formatCurrency, formatCurrencyShort } from '@/constants/currency'

// ─── Types ───────────────────────────────────────────────────────────────────

interface SummarySection {
    key: string
    label: string
    icon?: React.ComponentType<{ className?: string }>
    stepId: number
    items: Array<{
        label: string
        value: string | number | null | undefined
        type?: 'text' | 'currency' | 'badge' | 'list'
    }>
}

export interface QuoteSummaryDrawerProps {
    isOpen: boolean
    onClose: () => void
    sections: SummarySection[]
    onEditStep?: (stepId: number) => void
    premiumAmount?: number | null
    /** Payment mode label from INPUTMODE keyword (e.g., "Annual", "Monthly") */
    premiumModeLabel?: string
}

// ─── Value Display ──────────────────────────────────────────────────────────

const ValueDisplay: React.FC<{
    value: string | number | null | undefined
    type?: 'text' | 'currency' | 'badge' | 'list'
}> = ({ value, type = 'text' }) => {
    if (value == null || value === '') return null

    if (type === 'currency') {
        const numVal = typeof value === 'number' ? value : Number(value)
        const display = !isNaN(numVal)
            ? formatCurrencyShort(numVal)
            : String(value)
        return (
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                {display}
            </span>
        )
    }

    if (type === 'badge') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-200/60 dark:border-primary-700/40">
                {String(value)}
            </span>
        )
    }

    return (
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 text-right max-w-[60%] truncate">
            {String(value)}
        </span>
    )
}

// ─── Section Card ───────────────────────────────────────────────────────────

const SectionCard: React.FC<{
    section: SummarySection
    onEdit?: (stepId: number) => void
    onClose: () => void
    index: number
}> = ({ section, onEdit, onClose, index }) => {
    const { t } = useTranslation()
    const SectionIcon = section.icon || Shield
    const visibleItems = section.items.filter(
        (i) => i.value != null && i.value !== ''
    )
    if (visibleItems.length === 0) return null

    return (
        <div
            className="group"
            style={{ animationDelay: `${50 + index * 40}ms` }}
        >
            {/* Section header — compact */}
            <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                    <SectionIcon className="w-3.5 h-3.5 text-primary-500 dark:text-primary-400" />
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                        {section.label}
                    </span>
                </div>
                {onEdit && (
                    <button
                        type="button"
                        onClick={() => {
                            onEdit(section.stepId)
                            onClose()
                        }}
                        className="opacity-0 group-hover:opacity-100 inline-flex items-center gap-0.5 text-[10px] font-medium text-primary-500 hover:text-primary-600 dark:text-primary-400 dark:hover:text-primary-300 transition-all duration-150"
                    >
                        <Pencil className="w-2.5 h-2.5" />
                        {t('common.edit', 'Edit')}
                    </button>
                )}
            </div>

            {/* Items */}
            <div className="space-y-1 pl-5">
                {visibleItems.map((item, idx) => (
                    <div
                        key={`${section.key}-${idx}`}
                        className="flex items-center justify-between gap-3"
                    >
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.label}
                        </span>
                        <ValueDisplay value={item.value} type={item.type} />
                    </div>
                ))}
            </div>
        </div>
    )
}

// ─── Main Component ─────────────────────────────────────────────────────────

export const QuoteSummaryDrawer: React.FC<QuoteSummaryDrawerProps> = ({
    isOpen,
    onClose,
    sections,
    onEditStep,
    premiumAmount,
    premiumModeLabel,
}) => {
    const { t } = useTranslation()
    const panelRef = useRef<HTMLDivElement>(null)

    const nonEmptySections = useMemo(
        () =>
            sections.filter((s) =>
                s.items.some((i) => i.value != null && i.value !== '')
            ),
        [sections]
    )

    // Escape key to close
    useEffect(() => {
        if (!isOpen) return
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', handleKey)
        return () => document.removeEventListener('keydown', handleKey)
    }, [isOpen, onClose])

    // Click outside to close
    useEffect(() => {
        if (!isOpen) return
        const handleClick = (e: MouseEvent) => {
            if (
                panelRef.current &&
                !panelRef.current.contains(e.target as Node)
            ) {
                onClose()
            }
        }
        // Delay to prevent trigger click from immediately closing
        const timer = setTimeout(
            () => document.addEventListener('mousedown', handleClick),
            10
        )
        return () => {
            clearTimeout(timer)
            document.removeEventListener('mousedown', handleClick)
        }
    }, [isOpen, onClose])

    if (!isOpen) return null

    const hasPremium = premiumAmount != null && premiumAmount > 0

    return createPortal(
        <>
            {/* Subtle backdrop — doesn't block content reading */}
            <div
                className="fixed inset-0 z-40 bg-black/10 dark:bg-black/25 transition-opacity duration-200 animate-[fadeIn_150ms_ease-out]"
                aria-hidden="true"
            />

            {/* Floating card — anchored bottom-right, above sticky bar */}
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label={t('quote.summary.title', 'Quote Summary')}
                className={clsx(
                    'fixed z-50',
                    // Position: bottom-right, above sticky premium bar
                    'right-4 bottom-20 sm:right-6 sm:bottom-24',
                    // Card styling
                    'w-[340px] max-h-[70vh]',
                    'bg-white dark:bg-slate-900',
                    'rounded-2xl',
                    'border border-slate-200/80 dark:border-slate-700/60',
                    'shadow-xl shadow-slate-900/10 dark:shadow-black/30',
                    // Animation: scale + fade from bottom-right origin
                    'origin-bottom-right',
                    'animate-[summaryPopIn_200ms_cubic-bezier(0.34,1.56,0.64,1)]'
                )}
                style={{
                    // @ts-expect-error -- CSS custom animation via inline keyframe
                    '--tw-animate': 'summaryPopIn',
                }}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center">
                            <ClipboardList className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-none">
                                {t('quote.summary.title', 'Quote Summary')}
                            </h3>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                                {t(
                                    'quote.summary.subtitle',
                                    'Review your selections'
                                )}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-slate-300 dark:hover:bg-slate-800 transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Content — scrollable */}
                <div className="overflow-y-auto max-h-[calc(70vh-120px)] px-4 py-3 space-y-4">
                    {nonEmptySections.length === 0 ? (
                        <div className="text-center py-8">
                            <ClipboardList className="w-8 h-8 mx-auto text-slate-200 dark:text-slate-700 mb-2" />
                            <p className="text-xs text-slate-400 dark:text-slate-500">
                                {t(
                                    'quote.summary.noSelections',
                                    'No selections yet'
                                )}
                            </p>
                        </div>
                    ) : (
                        nonEmptySections.map((section, idx) => (
                            <SectionCard
                                key={section.key}
                                section={section}
                                onEdit={onEditStep}
                                onClose={onClose}
                                index={idx}
                            />
                        ))
                    )}
                </div>

                {/* Premium footer */}
                {hasPremium && (
                    <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 rounded-b-2xl">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                                <IndianRupee className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    {t('premium.totalPremium', 'Total Premium')}
                                </span>
                            </div>
                            <div className="text-right">
                                <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                                    {formatCurrency(premiumAmount!)}
                                </span>
                                {premiumModeLabel && (
                                    <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-0.5">
                                        /{premiumModeLabel}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>,
        document.body
    )
}
