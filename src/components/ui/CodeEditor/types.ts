import type { Extension } from '@codemirror/state'
import type { EditorView } from '@codemirror/view'
import type { CompletionSource } from '@codemirror/autocomplete'
import type { Diagnostic } from '@codemirror/lint'

import type { SupportedLanguage } from './languageMap'

// ============================================================================
// Size
// ============================================================================

export type CodeEditorSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

// ============================================================================
// Props
// ============================================================================

export interface ICodeEditorProps {
    /** Editor content */
    value: string
    onChange: (value: string) => void
    onBlur?: () => void

    /**
     * Language(s) — pass one or many, all active simultaneously in one editor.
     * Examples:
     *   language="javascript"                        => JS only
     *   language={['javascript', 'csharp', 'css']}   => JS + C# + CSS all active together
     *   language="custom"                            => custom DSL via customLanguage prop
     */
    language?: SupportedLanguage | SupportedLanguage[] | 'custom'

    /** Custom language extension (when language='custom') */
    customLanguage?: Extension

    /** Additional CodeMirror extensions (for advanced use cases) */
    extensions?: Extension[]

    /** Custom autocomplete completions source */
    completions?: CompletionSource

    /** Custom diagnostics (linting errors/warnings) */
    diagnostics?: (view: EditorView) => Diagnostic[]

    /** Editor config */
    placeholder?: string
    readOnly?: boolean
    lineNumbers?: boolean
    lineWrapping?: boolean
    /** Editor size — controls height and min-height. Default: 'md' (120px) */
    size?: CodeEditorSize
    /** Maximum height variant. Default: none (unconstrained) */
    maxHeightSize?: CodeEditorSize

    /** Appearance */
    error?: string
    className?: string

    /** Theme override */
    theme?: 'light' | 'dark' | 'auto'
}

// ============================================================================
// Imperative Handle
// ============================================================================

export interface ICodeEditorHandle {
    insertText: (text: string) => void
    replaceAll: (text: string) => void
    getCursorPosition: () => number
    focus: () => void
    clear: () => void
    getView: () => EditorView | null
}
