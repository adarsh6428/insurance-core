import { useRef, useEffect, useCallback, useMemo } from 'react'
import {
    EditorState,
    Compartment,
    Transaction,
    type Extension,
} from '@codemirror/state'
import {
    EditorView,
    keymap,
    placeholder as placeholderExt,
    lineNumbers,
    highlightActiveLineGutter,
    drawSelection,
    dropCursor,
} from '@codemirror/view'
import {
    defaultKeymap,
    history,
    historyKeymap,
    indentWithTab,
} from '@codemirror/commands'
import {
    bracketMatching,
    indentOnInput,
    foldGutter,
    foldKeymap,
    syntaxHighlighting,
    defaultHighlightStyle,
    syntaxTree,
} from '@codemirror/language'
import {
    closeBrackets,
    closeBracketsKeymap,
    autocompletion,
    startCompletion,
    type CompletionSource,
} from '@codemirror/autocomplete'
import {
    linter,
    lintGutter,
    lintKeymap,
    type Diagnostic,
} from '@codemirror/lint'
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search'
import { getEditorTheme } from './editorTheme'
import { getLanguageExtensions, type SupportedLanguage } from './languageMap'

// ============================================================================
// Types
// ============================================================================

export interface IUseCodeEditorOptions {
    value: string
    onChange: (value: string) => void
    onBlur?: () => void
    language?: SupportedLanguage | SupportedLanguage[] | 'custom'
    customLanguage?: Extension
    extensions?: Extension[]
    completions?: CompletionSource
    diagnostics?: (view: EditorView) => Diagnostic[]
    placeholder?: string
    readOnly?: boolean
    showLineNumbers?: boolean
    lineWrapping?: boolean
    theme?: 'light' | 'dark' | 'auto'
}

// ============================================================================
// Built-in syntax error linter
// ============================================================================

/**
 * Walks the Lezer parse tree and reports syntax error nodes as diagnostics.
 * Works automatically with any built-in language (JS, TS, C#, HTML, etc.).
 * Skips errors at the very end of the document (user is still typing).
 */
function syntaxErrorLinter(view: EditorView): Diagnostic[] {
    const diagnostics: Diagnostic[] = []
    const tree = syntaxTree(view.state)
    const docLength = view.state.doc.length

    tree.iterate({
        enter(node) {
            if (node.type.isError) {
                const from = node.from
                const to = Math.max(node.to, from + 1)
                // Skip errors at the very end — user is likely still typing
                if (from >= docLength) return
                diagnostics.push({
                    from,
                    to: Math.min(to, docLength),
                    severity: 'error',
                    message: 'Syntax error',
                })
            }
        },
    })

    return diagnostics
}

// ============================================================================
// Dark mode detector
// ============================================================================

function isDarkMode(): boolean {
    if (typeof document === 'undefined') return false
    return document.documentElement.classList.contains('dark')
}

// ============================================================================
// Hook
// ============================================================================

export function useCodeEditor({
    value,
    onChange,
    onBlur,
    language,
    customLanguage,
    extensions: extraExtensions,
    completions,
    diagnostics,
    placeholder,
    readOnly = false,
    showLineNumbers = true,
    lineWrapping: enableLineWrapping = false,
    theme = 'auto',
}: IUseCodeEditorOptions) {
    const containerRef = useRef<HTMLDivElement>(null)
    const viewRef = useRef<EditorView | null>(null)
    const onChangeRef = useRef(onChange)
    const onBlurRef = useRef(onBlur)

    // Keep refs up to date
    onChangeRef.current = onChange
    onBlurRef.current = onBlur

    // Compartments for reconfigurable extensions
    const languageComp = useRef(new Compartment())
    const completionComp = useRef(new Compartment())
    const lintComp = useRef(new Compartment())
    const themeComp = useRef(new Compartment())
    const readOnlyComp = useRef(new Compartment())
    const extraComp = useRef(new Compartment())

    // Resolve dark mode
    const resolvedDark = useMemo(() => {
        if (theme === 'dark') return true
        if (theme === 'light') return false
        return isDarkMode()
    }, [theme])

    // Build language extensions
    const languageExtensions = useMemo((): Extension => {
        if (language === 'custom' && customLanguage) return customLanguage
        if (language && language !== 'custom') {
            const exts = getLanguageExtensions(
                language as SupportedLanguage | SupportedLanguage[]
            )
            return exts
        }
        return []
    }, [language, customLanguage])

    // Build completion extension
    const completionExtension = useMemo((): Extension => {
        if (!completions) return []
        return autocompletion({
            override: [completions],
            activateOnTyping: true,
            maxRenderedOptions: 50,
        })
    }, [completions])

    // Build lint extension (linter + lint gutter for visible error markers)
    // Automatically adds syntax-error linter for built-in languages (JS, TS, C#, etc.)
    // Custom diagnostics (e.g., formula validation) are added alongside or standalone
    const hasBuiltinLanguage = !!language && language !== 'custom'

    const lintExtension = useMemo((): Extension => {
        const linters: Extension[] = []

        // Built-in syntax error linter for standard languages
        if (hasBuiltinLanguage) {
            linters.push(linter(syntaxErrorLinter, { delay: 400 }))
        }

        // Custom diagnostics (e.g., formula-specific validation)
        if (diagnostics) {
            linters.push(linter((view) => diagnostics(view), { delay: 300 }))
        }

        if (linters.length === 0) return []
        return [...linters, lintGutter()]
    }, [diagnostics, hasBuiltinLanguage])

    // Initialize editor
    useEffect(() => {
        if (!containerRef.current) return

        const updateListener = EditorView.updateListener.of((update) => {
            if (update.docChanged) {
                const newDoc = update.state.doc.toString()
                onChangeRef.current(newDoc)
            }
        })

        const blurHandler = EditorView.domEventHandlers({
            blur: () => {
                onBlurRef.current?.()
                return false
            },
        })

        const baseExtensions: Extension[] = [
            // Line numbers
            ...(showLineNumbers
                ? [lineNumbers(), highlightActiveLineGutter()]
                : []),
            // Core editing
            drawSelection(),
            dropCursor(),
            indentOnInput(),
            bracketMatching(),
            closeBrackets(),
            history(),
            highlightSelectionMatches(),
            ...(enableLineWrapping ? [EditorView.lineWrapping] : []),
            // Fold gutter — only when line numbers are visible (avoids empty gutter space)
            ...(showLineNumbers ? [foldGutter()] : []),
            // Default syntax highlighting as fallback
            syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
            // Placeholder
            ...(placeholder ? [placeholderExt(placeholder)] : []),
            // Keymaps
            keymap.of([
                ...closeBracketsKeymap,
                ...defaultKeymap,
                ...searchKeymap,
                ...historyKeymap,
                ...foldKeymap,
                ...lintKeymap,
                indentWithTab,
            ]),
            // Compartments (reconfigurable)
            languageComp.current.of(languageExtensions),
            completionComp.current.of(completionExtension),
            lintComp.current.of(lintExtension),
            themeComp.current.of(getEditorTheme(resolvedDark)),
            readOnlyComp.current.of(EditorState.readOnly.of(readOnly)),
            extraComp.current.of(extraExtensions ?? []),
            // Listeners
            updateListener,
            blurHandler,
        ]

        const state = EditorState.create({
            doc: value,
            extensions: baseExtensions,
        })

        const view = new EditorView({
            state,
            parent: containerRef.current,
        })

        viewRef.current = view

        return () => {
            view.destroy()
            viewRef.current = null
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only on mount
    }, [])

    // Sync external value → CodeMirror doc (prevent infinite loop)
    useEffect(() => {
        const view = viewRef.current
        if (!view) return
        const currentDoc = view.state.doc.toString()
        if (currentDoc !== value) {
            view.dispatch({
                changes: { from: 0, to: currentDoc.length, insert: value },
            })
        }
    }, [value])

    // Reconfigure: language
    useEffect(() => {
        const view = viewRef.current
        if (!view) return
        view.dispatch({
            effects: languageComp.current.reconfigure(languageExtensions),
        })
    }, [languageExtensions])

    // Reconfigure: completions
    useEffect(() => {
        const view = viewRef.current
        if (!view) return
        view.dispatch({
            effects: completionComp.current.reconfigure(completionExtension),
        })
    }, [completionExtension])

    // Reconfigure: diagnostics
    useEffect(() => {
        const view = viewRef.current
        if (!view) return
        view.dispatch({ effects: lintComp.current.reconfigure(lintExtension) })
    }, [lintExtension])

    // Reconfigure: theme
    useEffect(() => {
        const view = viewRef.current
        if (!view) return
        view.dispatch({
            effects: themeComp.current.reconfigure(
                getEditorTheme(resolvedDark)
            ),
        })
    }, [resolvedDark])

    // Reconfigure: readOnly
    useEffect(() => {
        const view = viewRef.current
        if (!view) return
        view.dispatch({
            effects: readOnlyComp.current.reconfigure(
                EditorState.readOnly.of(readOnly)
            ),
        })
    }, [readOnly])

    // Reconfigure: extra extensions
    useEffect(() => {
        const view = viewRef.current
        if (!view) return
        view.dispatch({
            effects: extraComp.current.reconfigure(extraExtensions ?? []),
        })
    }, [extraExtensions])

    // Observe dark class changes for auto theme
    useEffect(() => {
        if (theme !== 'auto') return
        const observer = new MutationObserver(() => {
            const view = viewRef.current
            if (!view) return
            const dark = isDarkMode()
            view.dispatch({
                effects: themeComp.current.reconfigure(getEditorTheme(dark)),
            })
        })
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
        })
        return () => observer.disconnect()
    }, [theme])

    // ── Imperative methods ──

    const insertText = useCallback((text: string) => {
        const view = viewRef.current
        if (!view) return
        const { from, to } = view.state.selection.main
        view.dispatch({
            changes: { from, to, insert: text },
            selection: { anchor: from + text.length },
            annotations: Transaction.userEvent.of('input.type'),
        })
        view.focus()
        // Explicitly trigger autocomplete after programmatic insert
        startCompletion(view)
    }, [])

    const replaceAll = useCallback((text: string) => {
        const view = viewRef.current
        if (!view) return
        view.dispatch({
            changes: { from: 0, to: view.state.doc.length, insert: text },
        })
    }, [])

    const getCursorPosition = useCallback(() => {
        const view = viewRef.current
        if (!view) return 0
        return view.state.selection.main.head
    }, [])

    const focus = useCallback(() => {
        viewRef.current?.focus()
    }, [])

    const clear = useCallback(() => {
        const view = viewRef.current
        if (!view) return
        view.dispatch({
            changes: { from: 0, to: view.state.doc.length, insert: '' },
        })
        view.focus()
    }, [])

    return {
        containerRef,
        viewRef,
        insertText,
        replaceAll,
        getCursorPosition,
        focus,
        clear,
    }
}
