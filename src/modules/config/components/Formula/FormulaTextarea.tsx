import React, { useCallback, useMemo, useRef } from 'react'
import { clsx } from 'clsx'
import { X } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { CodeEditor, type ICodeEditorHandle } from '@/components/ui/CodeEditor'
import { createFormulaLanguageExtension } from './formulaLanguageExtension'
import { createFormulaCompletions } from './formulaCompletions'
import { createFormulaDiagnostics } from './formulaDiagnostics'
import type {
    IFormulaTextareaProps,
    TriggerChar,
    FunctionSet,
    KeywordCategory,
    ITriggerMeta,
} from '@/modules/config/types'
import { OPERATORS, FUNCTIONS } from '@/modules/config/hooks/useAddFormulaForm'

// Re-export types for consumers
export type {
    TriggerChar,
    FunctionSet,
    KeywordCategory,
    IMatchedKeyword,
    IFormulaTextareaProps,
} from '@/modules/config/types'

const TRIGGER_META: Record<TriggerChar, ITriggerMeta> = {
    '@': {
        label: '@',
        titleKey: 'config.formula.triggers.input',
        title: 'Input',
        color: 'text-emerald-600 dark:text-emerald-400',
        insertChar: '@',
    },
    $: {
        label: '$',
        titleKey: 'config.formula.triggers.system',
        title: 'System',
        color: 'text-blue-600 dark:text-blue-400',
        insertChar: '$',
    },
    '[': {
        label: '[ ]',
        titleKey: 'config.formula.triggers.output',
        title: 'Output',
        color: 'text-amber-600 dark:text-amber-400',
        insertChar: '[',
    },
    '#': {
        label: '#',
        titleKey: 'config.formula.triggers.function',
        title: 'Function',
        color: 'text-violet-600 dark:text-violet-400',
        insertChar: '#',
    },
    '?': {
        label: '?',
        titleKey: 'config.formula.triggers.all',
        title: 'All',
        color: 'text-slate-600 dark:text-slate-400',
        insertChar: '?',
    },
}

const ALL_TRIGGERS: TriggerChar[] = ['@', '$', '[', '#', '?']

const TRIGGER_TO_CATEGORY: Record<TriggerChar, KeywordCategory | null> = {
    '@': 'input',
    $: 'system',
    '[': 'output',
    '#': 'function',
    '?': null,
}

const DEFAULT_FUNCTION_SETS: FunctionSet[] = ['csharp', 'js']
const DEFAULT_CATEGORIES: KeywordCategory[] = [
    'input',
    'output',
    'system',
    'function',
]

// Re-export buildKeywordsForTrigger for backward compatibility
export { buildKeywordsForTrigger } from './formulaCompletionsHelper'

// ============================================================================
// Component
// ============================================================================

export const FormulaTextarea: React.FC<IFormulaTextareaProps> = React.memo(
    ({
        value,
        onChange,
        onBlur,
        error,
        editorRef,
        onInsertOperator,
        lookups,
        categorizedData,
        hideOperators,
        functionSets = DEFAULT_FUNCTION_SETS,
        enabledCategories = DEFAULT_CATEGORIES,
    }) => {
        const { t } = useTranslation()
        const hasFormula = !!value.trim()
        const internalRef = useRef<ICodeEditorHandle>(null)
        const codeEditorRef = editorRef ?? internalRef

        // Build formula language extension (memoized on lookups)
        const formulaLanguage = useMemo(
            () => createFormulaLanguageExtension(lookups),
            [lookups]
        )

        // Build formula completions source
        const formulaCompletions = useMemo(
            () =>
                createFormulaCompletions(
                    lookups,
                    categorizedData,
                    functionSets,
                    enabledCategories
                ),
            [lookups, categorizedData, functionSets, enabledCategories]
        )

        // Build formula diagnostics
        const formulaDiagnostics = useMemo(
            () => createFormulaDiagnostics(lookups),
            [lookups]
        )

        // Determine which triggers are visible as BUTTONS
        const visibleTriggers = useMemo(() => {
            const hasFnApi = enabledCategories.includes('function')
            const hasFnSets = functionSets.length > 0
            const showHashButton = hasFnApi && !hasFnSets
            return ALL_TRIGGERS.filter((ch) => {
                if (ch === '?') return true
                if (ch === '#') return showHashButton
                const cat = TRIGGER_TO_CATEGORY[ch]
                return cat ? enabledCategories.includes(cat) : true
            })
        }, [enabledCategories, functionSets])

        // Separate function set buttons (C# / JS) — shown instead of # when built-in sets enabled
        const functionSetButtons = useMemo(() => {
            const buttons: Array<{
                key: FunctionSet
                label: string
                insertChar: string
                color: string
            }> = []
            if (functionSets.includes('csharp')) {
                buttons.push({
                    key: 'csharp',
                    label: 'C#',
                    insertChar: '#',
                    color: 'text-indigo-600 dark:text-indigo-400',
                })
            }
            if (functionSets.includes('js')) {
                buttons.push({
                    key: 'js',
                    label: 'JS',
                    insertChar: '#',
                    color: 'text-yellow-600 dark:text-yellow-400',
                })
            }
            if (enabledCategories.includes('function')) {
                buttons.push({
                    key: 'csharp' as FunctionSet,
                    label: '#',
                    insertChar: '#',
                    color: 'text-violet-600 dark:text-violet-400',
                })
            }
            return buttons
        }, [functionSets, enabledCategories])

        // Click a trigger button → insert trigger char into editor (which opens autocomplete)
        const handleTriggerClick = useCallback(
            (ch: TriggerChar) => {
                const editor = codeEditorRef.current
                if (!editor) return
                editor.insertText(TRIGGER_META[ch].insertChar)
            },
            [codeEditorRef]
        )

        const handleFunctionSetClick = useCallback(() => {
            const editor = codeEditorRef.current
            if (!editor) return
            editor.insertText('#')
        }, [codeEditorRef])

        const handleClear = useCallback(() => {
            onChange('')
            const editor = codeEditorRef.current
            if (editor) {
                editor.clear()
            }
        }, [onChange, codeEditorRef])

        return (
            <div className="space-y-2">
                {/* Operators bar */}
                {!hideOperators ? (
                    <div className="flex flex-wrap gap-1">
                        {OPERATORS.map((op) => (
                            <button
                                key={op}
                                type="button"
                                onClick={() => onInsertOperator(op)}
                                className="px-2 py-1 text-xs font-mono bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 rounded transition-colors"
                            >
                                {op}
                            </button>
                        ))}
                        <span className="border-l border-slate-300 dark:border-slate-600 mx-1" />
                        {FUNCTIONS.map((fn) => (
                            <button
                                key={fn}
                                type="button"
                                onClick={() => onInsertOperator(fn)}
                                className="px-2 py-1 text-xs font-mono bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded transition-colors"
                            >
                                {fn}
                            </button>
                        ))}
                    </div>
                ) : null}

                {/* Trigger buttons — keyword triggers + separate C#/JS + Clear */}
                <div className="flex items-center gap-1 flex-wrap">
                    {/* Keyword category triggers (@, $, [, ?) */}
                    {visibleTriggers.map((ch) => {
                        const meta = TRIGGER_META[ch]
                        return (
                            <button
                                key={ch}
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => handleTriggerClick(ch)}
                                className={clsx(
                                    'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all border',
                                    'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-750'
                                )}
                            >
                                <kbd
                                    className={clsx(
                                        'font-mono font-bold text-[11px]',
                                        meta.color
                                    )}
                                >
                                    {meta.label}
                                </kbd>
                                <span>{t(meta.titleKey, meta.title)}</span>
                            </button>
                        )
                    })}

                    {/* Separate C# / JS / API function buttons */}
                    {functionSetButtons.length > 0 ? (
                        <>
                            <span className="border-l border-slate-300 dark:border-slate-600 mx-0.5 h-5" />
                            {functionSetButtons.map((btn) => (
                                <button
                                    key={btn.label}
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleFunctionSetClick()}
                                    className={clsx(
                                        'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all border',
                                        'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-750'
                                    )}
                                >
                                    <kbd
                                        className={clsx(
                                            'font-mono font-bold text-[11px]',
                                            btn.color
                                        )}
                                    >
                                        {btn.label}
                                    </kbd>
                                    <span>
                                        {btn.label === '#'
                                            ? t(
                                                  'config.formula.triggers.fn',
                                                  'Fn'
                                              )
                                            : btn.label}
                                    </span>
                                </button>
                            ))}
                        </>
                    ) : null}

                    {/* Clear button — only visible when there's content */}
                    {hasFormula ? (
                        <>
                            <span className="border-l border-slate-300 dark:border-slate-600 mx-0.5 h-5" />
                            <button
                                type="button"
                                onClick={handleClear}
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition-all"
                            >
                                <X className="w-3 h-3" />
                                <span>{t('common.clear', 'Clear')}</span>
                            </button>
                        </>
                    ) : null}
                </div>

                {/* CodeEditor — formula DSL mode */}
                <CodeEditor
                    ref={codeEditorRef as React.Ref<ICodeEditorHandle>}
                    value={value}
                    onChange={onChange}
                    onBlur={onBlur}
                    language="custom"
                    customLanguage={formulaLanguage}
                    completions={formulaCompletions}
                    diagnostics={formulaDiagnostics}
                    placeholder={t(
                        'config.formula.placeholder',
                        'Start typing or click a trigger button above to insert keywords...'
                    )}
                    lineNumbers={false}
                    lineWrapping
                    error={error}
                />

                {/* Live preview */}
                {/* {!hidePreview && hasFormula && (
          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Preview
            </div>
            <CustomFormulaDisplay formula={value} lookups={lookups} />
          </div>
        )} */}
            </div>
        )
    }
)

FormulaTextarea.displayName = 'FormulaTextarea'
