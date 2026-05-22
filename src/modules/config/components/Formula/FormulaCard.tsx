import React from 'react'
import { clsx } from 'clsx'
import { Pencil, Trash2, Link } from 'lucide-react'
import { CopyButton, IconButton, Tooltip } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import type { IFormulaCardProps } from '@/modules/config/types'

import { CustomFormulaDisplay } from './CustomFormulaDisplay'

export type { IFormulaCardProps } from '@/modules/config/types'

// ============================================================================
// Component
// ============================================================================

export const FormulaCard: React.FC<IFormulaCardProps> = React.memo(
    ({ item, isUsed, dependents, keywordLookups, onEdit }) => {
        const { t } = useTranslation()
        const hasFormula = !!item.formulasetup?.trim()

        return (
            <div
                className={clsx(
                    'p-3 rounded-lg border transition-colors',
                    'bg-white dark:bg-slate-900',
                    'border-slate-200 dark:border-slate-700'
                )}
            >
                {/* Keyword row */}
                <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <code className="px-1.5 py-0.5 rounded text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-600 truncate">
                            {item.formulakeyword ||
                                t('config.formula.empty', 'empty')}
                        </code>
                        {item.formulakeyword ? (
                            <CopyButton
                                text={item.formulakeyword}
                                size="sm"
                                title={t(
                                    'config.formula.copyKeyword',
                                    'Copy keyword'
                                )}
                            />
                        ) : null}
                        {isUsed ? (
                            <Tooltip
                                content={`Used by: ${dependents.join(', ')}`}
                            >
                                <Link className="w-3 h-3 text-primary-400 shrink-0" />
                            </Tooltip>
                        ) : null}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                        {hasFormula ? (
                            <Tooltip
                                content={t(
                                    'formula.editFormula',
                                    'Edit formula'
                                )}
                            >
                                <IconButton
                                    variant="ghost-primary"
                                    size="sm"
                                    icon={<Pencil size={14} />}
                                    onClick={() =>
                                        onEdit?.(item.calculationformulaid)
                                    }
                                    aria-label={t(
                                        'formula.editFormula',
                                        'Edit formula'
                                    )}
                                />
                            </Tooltip>
                        ) : null}
                        <Tooltip
                            content={t(
                                'config.formula.deleteFormula',
                                'Delete formula'
                            )}
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Trash2 size={14} />}
                                aria-label={t(
                                    'config.formula.deleteFormula',
                                    'Delete formula'
                                )}
                                className="rounded-md! text-slate-400! dark:text-slate-500! hover:text-slate-700! dark:hover:text-slate-300! dark:hover:bg-slate-700!"
                            />
                        </Tooltip>
                    </div>
                </div>

                {/* Formula row */}
                <div
                    className={clsx(
                        'group/fm flex items-start gap-1 px-2 py-1.5 rounded border',
                        hasFormula
                            ? 'bg-slate-50/80 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                            : 'bg-slate-50/40 dark:bg-slate-800/30 border-dashed border-slate-200 dark:border-slate-600'
                    )}
                >
                    {hasFormula ? (
                        <CustomFormulaDisplay
                            formula={item.formulasetup}
                            lookups={keywordLookups}
                        />
                    ) : (
                        <span className="flex-1 text-[11px] text-slate-400 dark:text-slate-500 italic">
                            {t('config.formula.notDefined', 'Not defined')}
                        </span>
                    )}
                    {hasFormula ? (
                        <CopyButton
                            text={item.formulasetup}
                            size="sm"
                            title={t(
                                'config.formula.copyFormula',
                                'Copy formula'
                            )}
                            className="opacity-0 group-hover/fm:opacity-100 transition-opacity shrink-0"
                        />
                    ) : null}
                </div>
            </div>
        )
    }
)

FormulaCard.displayName = 'FormulaCard'
