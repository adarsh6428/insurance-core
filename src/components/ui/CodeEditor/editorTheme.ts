import { EditorView } from '@codemirror/view'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import type { Extension } from '@codemirror/state'

// ============================================================================
// Light theme
// ============================================================================

const lightEditorTheme = EditorView.theme(
    {
        '&': {
            backgroundColor: 'transparent',
            fontSize: '13px',
            fontFamily:
                'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
            width: '100%',
            height: '100%',
        },
        '.cm-scroller': {
            overflow: 'auto',
            fontFamily: 'inherit',
        },
        '.cm-content': {
            caretColor: '#334155',
            padding: '10px 12px',
        },
        '.cm-cursor, .cm-dropCursor': {
            borderLeftColor: '#334155',
        },
        '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
            {
                backgroundColor: '#c7d2fe',
            },
        '.cm-activeLine': {
            backgroundColor: 'transparent',
        },
        '.cm-gutters': {
            backgroundColor: '#f8fafc',
            color: '#94a3b8',
            borderRight: '1px solid #e2e8f0',
        },
        '.cm-activeLineGutter': {
            backgroundColor: '#f1f5f9',
            color: '#475569',
        },
        // Lint gutter markers
        '.cm-lint-marker': {
            width: '0.8em',
            height: '0.8em',
        },
        '.cm-foldPlaceholder': {
            backgroundColor: '#e2e8f0',
            border: 'none',
            color: '#64748b',
        },
        '.cm-tooltip': {
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        },
        '.cm-tooltip-autocomplete': {
            '& > ul': {
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: '12px',
            },
            '& > ul > li[aria-selected]': {
                backgroundColor: '#eff6ff',
                color: '#1e40af',
            },
        },
        '.cm-searchMatch': {
            backgroundColor: '#fef08a',
            outline: '1px solid #eab308',
        },
        '.cm-searchMatch.cm-searchMatch-selected': {
            backgroundColor: '#bbf7d0',
        },
        '.cm-matchingBracket': {
            backgroundColor: '#dbeafe',
            outline: '1px solid #93c5fd',
        },
        '.cm-nonmatchingBracket': {
            backgroundColor: '#fecaca',
            outline: '1px solid #f87171',
        },
        '.cm-placeholder': {
            color: '#94a3b8',
            fontStyle: 'italic',
        },
        // Lint diagnostics
        '.cm-diagnostic': {
            padding: '3px 6px 3px 8px',
            marginLeft: '-1px',
            fontSize: '12px',
        },
        '.cm-diagnostic-error': {
            borderLeft: '3px solid #ef4444',
        },
        '.cm-diagnostic-warning': {
            borderLeft: '3px solid #f59e0b',
        },
        '.cm-diagnostic-info': {
            borderLeft: '3px solid #3b82f6',
        },
        '.cm-lintRange-error': {
            backgroundImage: 'none',
            textDecoration: 'underline wavy #ef4444',
            textUnderlineOffset: '3px',
        },
        '.cm-lintRange-warning': {
            backgroundImage: 'none',
            textDecoration: 'underline wavy #f59e0b',
            textUnderlineOffset: '3px',
        },
        // Lint tooltip (hover on underlined text)
        '.cm-tooltip-lint': {
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            padding: '0',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
        },
        // Lint panel (Ctrl+Shift+M)
        '.cm-panel.cm-panel-lint': {
            backgroundColor: '#fefce8',
            borderTop: '1px solid #e2e8f0',
        },
        '.cm-panel.cm-panel-lint ul [aria-selected]': {
            backgroundColor: '#fef9c3',
        },
    },
    { dark: false }
)

const lightHighlightStyle = HighlightStyle.define([
    { tag: t.keyword, color: '#7c3aed' },
    { tag: [t.name, t.deleted, t.character, t.macroName], color: '#1e293b' },
    { tag: [t.function(t.variableName), t.labelName], color: '#2563eb' },
    {
        tag: [t.color, t.constant(t.name), t.standard(t.name)],
        color: '#0891b2',
    },
    { tag: [t.definition(t.name), t.separator], color: '#1e293b' },
    {
        tag: [
            t.typeName,
            t.className,
            t.number,
            t.changed,
            t.annotation,
            t.modifier,
            t.self,
            t.namespace,
        ],
        color: '#c2410c',
    },
    {
        tag: [
            t.operator,
            t.operatorKeyword,
            t.url,
            t.escape,
            t.regexp,
            t.link,
            t.special(t.string),
        ],
        color: '#be185d',
    },
    { tag: [t.meta, t.comment], color: '#64748b', fontStyle: 'italic' },
    { tag: t.strong, fontWeight: 'bold' },
    { tag: t.emphasis, fontStyle: 'italic' },
    { tag: t.strikethrough, textDecoration: 'line-through' },
    { tag: t.link, color: '#2563eb', textDecoration: 'underline' },
    { tag: t.heading, fontWeight: 'bold', color: '#1e293b' },
    { tag: [t.atom, t.bool, t.special(t.variableName)], color: '#0891b2' },
    { tag: [t.processingInstruction, t.string, t.inserted], color: '#059669' },
    { tag: t.invalid, color: '#ef4444' },
])

// ============================================================================
// Dark theme
// ============================================================================

const darkEditorTheme = EditorView.theme(
    {
        '&': {
            backgroundColor: 'transparent',
            fontSize: '13px',
            fontFamily:
                'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
            width: '100%',
            height: '100%',
        },
        '.cm-scroller': {
            overflow: 'auto',
            fontFamily: 'inherit',
        },
        '.cm-content': {
            caretColor: '#e2e8f0',
            padding: '10px 12px',
        },
        '.cm-cursor, .cm-dropCursor': {
            borderLeftColor: '#e2e8f0',
        },
        '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
            {
                backgroundColor: '#334155',
            },
        '.cm-activeLine': {
            backgroundColor: 'transparent',
        },
        '.cm-gutters': {
            backgroundColor: '#0f172a',
            color: '#475569',
            borderRight: '1px solid #1e293b',
        },
        '.cm-activeLineGutter': {
            backgroundColor: '#1e293b',
            color: '#94a3b8',
        },
        // Lint gutter markers
        '.cm-lint-marker': {
            width: '0.8em',
            height: '0.8em',
        },
        '.cm-foldPlaceholder': {
            backgroundColor: '#1e293b',
            border: 'none',
            color: '#94a3b8',
        },
        '.cm-tooltip': {
            backgroundColor: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)',
        },
        '.cm-tooltip-autocomplete': {
            '& > ul': {
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: '12px',
            },
            '& > ul > li[aria-selected]': {
                backgroundColor: '#1e3a5f',
                color: '#93c5fd',
            },
        },
        '.cm-searchMatch': {
            backgroundColor: '#854d0e',
            outline: '1px solid #a16207',
        },
        '.cm-searchMatch.cm-searchMatch-selected': {
            backgroundColor: '#166534',
        },
        '.cm-matchingBracket': {
            backgroundColor: '#1e3a5f',
            outline: '1px solid #3b82f6',
        },
        '.cm-nonmatchingBracket': {
            backgroundColor: '#7f1d1d',
            outline: '1px solid #ef4444',
        },
        '.cm-placeholder': {
            color: '#475569',
            fontStyle: 'italic',
        },
        '.cm-diagnostic': {
            padding: '3px 6px 3px 8px',
            marginLeft: '-1px',
            fontSize: '12px',
        },
        '.cm-diagnostic-error': {
            borderLeft: '3px solid #ef4444',
        },
        '.cm-diagnostic-warning': {
            borderLeft: '3px solid #f59e0b',
        },
        '.cm-diagnostic-info': {
            borderLeft: '3px solid #3b82f6',
        },
        '.cm-lintRange-error': {
            backgroundImage: 'none',
            textDecoration: 'underline wavy #ef4444',
            textUnderlineOffset: '3px',
        },
        '.cm-lintRange-warning': {
            backgroundImage: 'none',
            textDecoration: 'underline wavy #f59e0b',
            textUnderlineOffset: '3px',
        },
        // Lint tooltip (hover on underlined text)
        '.cm-tooltip-lint': {
            backgroundColor: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '6px',
            padding: '0',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
        },
        // Lint panel (Ctrl+Shift+M)
        '.cm-panel.cm-panel-lint': {
            backgroundColor: '#1e293b',
            borderTop: '1px solid #334155',
        },
        '.cm-panel.cm-panel-lint ul [aria-selected]': {
            backgroundColor: '#334155',
        },
    },
    { dark: true }
)

const darkHighlightStyle = HighlightStyle.define([
    { tag: t.keyword, color: '#c084fc' },
    { tag: [t.name, t.deleted, t.character, t.macroName], color: '#e2e8f0' },
    { tag: [t.function(t.variableName), t.labelName], color: '#60a5fa' },
    {
        tag: [t.color, t.constant(t.name), t.standard(t.name)],
        color: '#22d3ee',
    },
    { tag: [t.definition(t.name), t.separator], color: '#e2e8f0' },
    {
        tag: [
            t.typeName,
            t.className,
            t.number,
            t.changed,
            t.annotation,
            t.modifier,
            t.self,
            t.namespace,
        ],
        color: '#fb923c',
    },
    {
        tag: [
            t.operator,
            t.operatorKeyword,
            t.url,
            t.escape,
            t.regexp,
            t.link,
            t.special(t.string),
        ],
        color: '#f472b6',
    },
    { tag: [t.meta, t.comment], color: '#64748b', fontStyle: 'italic' },
    { tag: t.strong, fontWeight: 'bold' },
    { tag: t.emphasis, fontStyle: 'italic' },
    { tag: t.strikethrough, textDecoration: 'line-through' },
    { tag: t.link, color: '#60a5fa', textDecoration: 'underline' },
    { tag: t.heading, fontWeight: 'bold', color: '#e2e8f0' },
    { tag: [t.atom, t.bool, t.special(t.variableName)], color: '#22d3ee' },
    { tag: [t.processingInstruction, t.string, t.inserted], color: '#34d399' },
    { tag: t.invalid, color: '#f87171' },
])

// ============================================================================
// Exports
// ============================================================================

export function getEditorTheme(dark: boolean): Extension[] {
    if (dark) {
        return [darkEditorTheme, syntaxHighlighting(darkHighlightStyle)]
    }
    return [lightEditorTheme, syntaxHighlighting(lightHighlightStyle)]
}
