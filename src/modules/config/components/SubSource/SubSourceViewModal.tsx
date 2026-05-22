import { clsx } from 'clsx'
import { Building2, Key, LayoutTemplate, Network } from 'lucide-react'
import React from 'react'

import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'

import {
    formatName,
    TEMPLATE_SECTIONS,
} from '../../hooks/Source/useSourceConfig'
import type { ISubSourceViewModalProps } from '../../types/SubSource/subSourceComponent.types'

/** Section icon emojis — matches SourceTemplateModal */
const SECTION_ICONS: Record<string, string> = {
    JOUR: '\uD83E\uDDED',
    PRODACCESS: '\uD83D\uDD11',
    PRODCONFIG: '\u2699\uFE0F',
    PROP: '\uD83D\uDCCB',
    CONT: '\uD83D\uDCC4',
}

/** Accent colors for key-value rows */
const KEY_ACCENT_COLORS = [
    {
        border: 'border-l-blue-400 dark:border-l-blue-500',
        label: 'text-blue-600 dark:text-blue-400',
        badge: 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700',
    },
    {
        border: 'border-l-violet-400 dark:border-l-violet-500',
        label: 'text-violet-600 dark:text-violet-400',
        badge: 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-700',
    },
    {
        border: 'border-l-amber-400 dark:border-l-amber-500',
        label: 'text-amber-600 dark:text-amber-400',
        badge: 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-700',
    },
    {
        border: 'border-l-emerald-400 dark:border-l-emerald-500',
        label: 'text-emerald-600 dark:text-emerald-400',
        badge: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700',
    },
    {
        border: 'border-l-rose-400 dark:border-l-rose-500',
        label: 'text-rose-600 dark:text-rose-400',
        badge: 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-700',
    },
]

export const SubSourceViewModal: React.FC<ISubSourceViewModalProps> = ({
    isOpen,
    onClose,
    subSource,
    sourceName,
    keyValues = [],
    templateMap = {},
    sections = TEMPLATE_SECTIONS,
}) => {
    const { t } = useTranslation()

    if (!subSource) return null

    const displayName = formatName(subSource?.name)
    const isActive = subSource?.status === 'active'

    const mappedSections = sections?.filter(
        (section) => !!templateMap?.[section?.key]
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            closeOnBackdropClick
            title={t('config.source.subSourceDetails', 'Sub-Source Details')}
            icon={<Network className="w-5 h-5" />}
            footer={
                <div className="flex justify-end">
                    <Button variant="primary" onClick={onClose}>
                        {t('common.close', 'Close')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                {/* ── Header Card ────────────────────────────────── */}
                <div className="flex items-center gap-3 p-3 bg-linear-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-primary-800/20 rounded-xl border border-primary-100 dark:border-primary-700/40">
                    <div className="p-2.5 bg-primary-100 dark:bg-primary-900/40 rounded-xl shrink-0">
                        <Network className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                            {displayName}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                            <Building2 className="w-3 h-3" />
                            {sourceName ? formatName(sourceName) : '\u2014'}
                        </p>
                    </div>
                    <StatusBadge
                        status={isActive ? 'ACTV' : 'INACTV'}
                        showDot
                    />
                </div>

                {/* ── Key Values ─────────────────────────────────────── */}
                {keyValues?.length > 0 && (
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-primary-800/20 border border-primary-100 dark:border-primary-700/40">
                            <div className="p-1.5 bg-primary-100 dark:bg-primary-900/50 rounded-lg">
                                <Key className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                            </div>
                            <h4 className="text-xs font-semibold text-primary-800 dark:text-primary-200 uppercase tracking-wide">
                                {t('config.source.keyValues', 'Key Values')}
                            </h4>
                            <span className="ml-auto text-2xs font-semibold px-2 py-0.5 rounded-full bg-primary-200/60 dark:bg-primary-800/40 text-primary-700 dark:text-primary-300">
                                {keyValues.length}{' '}
                                {keyValues.length === 1 ? 'key' : 'keys'}
                            </span>
                        </div>

                        {(() => {
                            // Separate simple (1-3 items) and multi-value (4+) keys
                            const simpleKeys: {
                                kv: (typeof keyValues)[number]
                                idx: number
                            }[] = []
                            const multiKeys: {
                                kv: (typeof keyValues)[number]
                                idx: number
                                items: string[]
                            }[] = []

                            keyValues.forEach((kv, idx) => {
                                const rawValues = Array.isArray(kv?.values)
                                    ? kv.values
                                    : []
                                const allItems = rawValues.flatMap((v) =>
                                    typeof v === 'string'
                                        ? v
                                              .split(',')
                                              .map((s) => s.trim())
                                              .filter(Boolean)
                                        : []
                                )
                                if (allItems.length > 3) {
                                    multiKeys.push({ kv, idx, items: allItems })
                                } else {
                                    simpleKeys.push({ kv, idx })
                                }
                            })

                            return (
                                <div className="space-y-2">
                                    {/* Simple key-values in a responsive grid */}
                                    {simpleKeys.length > 0 && (
                                        <div className="grid grid-cols-2 gap-2">
                                            {simpleKeys.map(({ kv, idx }) => {
                                                const accent =
                                                    KEY_ACCENT_COLORS[
                                                        idx %
                                                            KEY_ACCENT_COLORS.length
                                                    ]
                                                const rawValues = Array.isArray(
                                                    kv?.values
                                                )
                                                    ? kv.values
                                                    : []
                                                const allItems =
                                                    rawValues.flatMap((v) =>
                                                        typeof v === 'string'
                                                            ? v
                                                                  .split(',')
                                                                  .map((s) =>
                                                                      s.trim()
                                                                  )
                                                                  .filter(
                                                                      Boolean
                                                                  )
                                                            : []
                                                    )
                                                return (
                                                    <div
                                                        key={idx}
                                                        className={clsx(
                                                            'px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 border-l-4 bg-white dark:bg-slate-800/40',
                                                            accent.border
                                                        )}
                                                    >
                                                        <div
                                                            className={clsx(
                                                                'text-2xs font-semibold uppercase tracking-wider mb-1',
                                                                accent.label
                                                            )}
                                                        >
                                                            {kv?.keyword}
                                                        </div>
                                                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                                            {allItems.length > 0
                                                                ? allItems.join(
                                                                      ', '
                                                                  )
                                                                : '\u2014'}
                                                        </span>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}

                                    {/* Multi-value keys — full width with badges */}
                                    {Array.isArray(multiKeys) &&
                                        multiKeys.map(({ kv, idx, items }) => {
                                            const accent =
                                                KEY_ACCENT_COLORS[
                                                    idx %
                                                        KEY_ACCENT_COLORS.length
                                                ]
                                            return (
                                                <div
                                                    key={idx}
                                                    className={clsx(
                                                        'px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 border-l-4 bg-white dark:bg-slate-800/40',
                                                        accent.border
                                                    )}
                                                >
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span
                                                            className={clsx(
                                                                'text-2xs font-semibold uppercase tracking-wider',
                                                                accent.label
                                                            )}
                                                        >
                                                            {kv?.keyword}
                                                        </span>
                                                        <span className="text-2xs font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                                                            {items.length}{' '}
                                                            values
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
                                                        {Array.isArray(items) &&
                                                            items.map(
                                                                (
                                                                    item,
                                                                    index
                                                                ) => (
                                                                    <span
                                                                        key={
                                                                            index
                                                                        }
                                                                        className={clsx(
                                                                            'inline-flex px-2 py-0.5 text-xs font-medium rounded-md border',
                                                                            accent.badge
                                                                        )}
                                                                    >
                                                                        {item}
                                                                    </span>
                                                                )
                                                            )}
                                                    </div>
                                                </div>
                                            )
                                        })}
                                </div>
                            )
                        })()}
                    </div>
                )}

                {/* ── Sections & Template Mapping ────────────────────── */}
                {mappedSections?.length > 0 && (
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-primary-800/20 border border-primary-100 dark:border-primary-700/40">
                            <div className="p-1.5 bg-primary-100 dark:bg-primary-900/50 rounded-lg">
                                <LayoutTemplate className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                            </div>
                            <h4 className="text-xs font-semibold text-primary-800 dark:text-primary-200 uppercase tracking-wide">
                                {t(
                                    'config.source.sectionsTemplateMapping',
                                    'Sections & Template Mapping'
                                )}
                            </h4>
                        </div>
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                            {mappedSections.map((section) => (
                                <div
                                    key={section?.key}
                                    className="flex items-center justify-between px-3 py-2.5 bg-white dark:bg-slate-800/40"
                                >
                                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                        {SECTION_ICONS[section?.key] ||
                                            '\uD83D\uDCC4'}{' '}
                                        {section?.label}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-md">
                                        {templateMap?.[section?.key] ||
                                            '\u2014'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    )
}
