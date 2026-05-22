import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { clsx } from 'clsx'
import { Search, FileCode } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Input } from '@/components/ui/form-inputs/Input'
import { Card } from '@/components/ui/Card'
import { ListState } from '@/components/ui/ListState'
import { useStandardFormulas } from '@/modules/config/hooks/useFormulas'
import { CustomFormulaDisplay } from './CustomFormulaDisplay'
import type {
    Formula,
    IStandardFormulaPanelProps,
    IKeywordLookups,
} from '@/modules/config/types'

export type { IStandardFormulaPanelProps } from '@/modules/config/types'

// Empty lookups fallback when none provided
const EMPTY_LOOKUPS: IKeywordLookups = {
    functionKeywords: new Set(),
    systemKeywords: new Set(),
    inputKeywords: new Set(),
    productKeywords: new Set(),
    allBracketKeywords: new Set(),
}

// ============================================================================
// Component
// ============================================================================

export const StandardFormulaPanel: React.FC<IStandardFormulaPanelProps> =
    React.memo(
        ({ isOpen, onClose, formulakeyword, onSelectFormula, lookups }) => {
            const { t } = useTranslation()
            const [search, setSearch] = useState('')

            const [selectedIndex, setSelectedIndex] = useState<number | null>(
                null
            )
            const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
            const formulaLookups = lookups ?? EMPTY_LOOKUPS

            // Reset when panel opens
            useEffect(() => {
                if (isOpen) {
                    setSearch('')
                    setSelectedIndex(null)
                }
                return () => {
                    if (timerRef.current) clearTimeout(timerRef.current)
                }
            }, [isOpen])

            // Wrap keyword in brackets only if not already wrapped
            const wrappedKeyword = useMemo(() => {
                if (!formulakeyword) return ''
                const trimmed = formulakeyword.trim()
                if (trimmed.startsWith('[') && trimmed.endsWith(']'))
                    return trimmed
                return `[${trimmed}]`
            }, [formulakeyword])

            const { data: formulas, isLoading } = useStandardFormulas(
                wrappedKeyword,
                isOpen && !!formulakeyword
            )

            const filteredFormulas = useMemo(() => {
                if (!formulas) return []
                if (!search.trim()) return formulas
                const term = search.toLowerCase()
                return formulas.filter(
                    (f) =>
                        f.formulakeyword.toLowerCase().includes(term) ||
                        f.formulasetup.toLowerCase().includes(term) ||
                        f.description?.toLowerCase().includes(term)
                )
            }, [formulas, search])

            // Click card → show selected, then set formula + close after brief delay
            const handleCardClick = useCallback(
                (formula: Formula, index: number) => {
                    setSelectedIndex(index)
                    if (timerRef.current) clearTimeout(timerRef.current)
                    timerRef.current = setTimeout(() => {
                        onSelectFormula(formula)
                    }, 400)
                },
                [onSelectFormula]
            )

            const handleClose = useCallback(() => {
                setSearch('')
                onClose()
            }, [onClose])

            return (
                <SlidePanel
                    isOpen={isOpen}
                    onClose={handleClose}
                    title={t(
                        'config.formula.standardFormulas',
                        'Standard Formulas'
                    )}
                    subtitle={`${t('config.formula.formulaSection', 'Formulas')} for ${wrappedKeyword}`}
                    headerIcon={<FileCode className="w-4 h-4" />}
                    size="lg"
                    position="right"
                    animation="slide-right"
                >
                    <div className="flex flex-col h-full p-4 space-y-3">
                        {/* Search */}
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t(
                                'config.formula.searchPlaceholder',
                                'Search by keyword, formula, description...'
                            )}
                            leftIcon={<Search />}
                            size="sm"
                        />

                        {/* Formula cards */}
                        <div className="flex-1 min-h-0 overflow-y-auto space-y-2">
                            <ListState
                                isLoading={isLoading}
                                isEmpty={filteredFormulas.length === 0}
                                emptyIcon={<FileCode />}
                                emptyMessage={
                                    search
                                        ? `No results for "${search}"`
                                        : t(
                                              'config.formula.noStandardFormulasFound',
                                              'No standard formulas found'
                                          )
                                }
                                size="sm"
                            >
                                {filteredFormulas.map((formula, index) => {
                                    const isSelected = selectedIndex === index
                                    const hasFormula =
                                        !!formula.formulasetup?.trim()
                                    return (
                                        <Card
                                            key={formula.formulaid ?? index}
                                            variant="bordered"
                                            padding="sm"
                                            hover
                                            className={clsx(
                                                'cursor-pointer transition-all duration-150 mb-2',
                                                isSelected
                                                    ? '!border-primary-500 !bg-primary-50/60 dark:!bg-primary-900/20 ring-1 ring-primary-500/30'
                                                    : 'hover:!border-primary-400 dark:hover:!border-primary-500 hover:!bg-primary-50/30 dark:hover:!bg-primary-900/10'
                                            )}
                                            onClick={() =>
                                                handleCardClick(formula, index)
                                            }
                                        >
                                            <div className="flex items-start gap-3">
                                                {/* Radio indicator */}
                                                <div className="pt-0.5 shrink-0">
                                                    <div
                                                        className={clsx(
                                                            'w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors',
                                                            isSelected
                                                                ? 'border-primary-500 bg-primary-500'
                                                                : 'border-slate-300 dark:border-slate-600'
                                                        )}
                                                    >
                                                        {isSelected ? (
                                                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                                        ) : null}
                                                    </div>
                                                </div>

                                                <div className="flex-1 min-w-0 space-y-1.5">
                                                    {/* Keyword */}
                                                    <code
                                                        className={clsx(
                                                            'px-1.5 py-0.5 rounded text-xs font-mono font-bold',
                                                            'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600',
                                                            isSelected
                                                                ? 'text-primary-700 dark:text-primary-400'
                                                                : 'text-slate-800 dark:text-slate-200'
                                                        )}
                                                    >
                                                        {formula.formulakeyword}
                                                    </code>

                                                    {/* Formula expression */}
                                                    <div
                                                        className={clsx(
                                                            'flex items-center gap-1.5 px-2 py-1 rounded-lg border',
                                                            hasFormula
                                                                ? 'bg-slate-50/80 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                                                                : 'bg-slate-50/40 dark:bg-slate-800/30 border-dashed border-slate-200 dark:border-slate-600'
                                                        )}
                                                    >
                                                        {hasFormula ? (
                                                            <div className="flex-1 min-w-0 py-0.5 break-all whitespace-normal">
                                                                <CustomFormulaDisplay
                                                                    formula={
                                                                        formula.formulasetup
                                                                    }
                                                                    lookups={
                                                                        formulaLookups
                                                                    }
                                                                />
                                                            </div>
                                                        ) : (
                                                            <span className="flex-1 text-xs text-slate-400 dark:text-slate-500 italic">
                                                                {t(
                                                                    'config.formula.notDefined',
                                                                    'Not defined'
                                                                )}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Description */}
                                                    {formula.description ? (
                                                        <p className="text-2xs text-slate-400 dark:text-slate-500 truncate">
                                                            {
                                                                formula.description
                                                            }
                                                        </p>
                                                    ) : null}
                                                </div>
                                            </div>
                                        </Card>
                                    )
                                })}
                            </ListState>
                        </div>
                    </div>
                </SlidePanel>
            )
        }
    )

StandardFormulaPanel.displayName = 'StandardFormulaPanel'
