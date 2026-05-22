import type { Extension } from '@codemirror/state'
import { javascript } from '@codemirror/lang-javascript'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { cpp } from '@codemirror/lang-cpp'
import { json } from '@codemirror/lang-json'
import { sql } from '@codemirror/lang-sql'
import { xml } from '@codemirror/lang-xml'
import { markdown } from '@codemirror/lang-markdown'
import { python } from '@codemirror/lang-python'
import { StreamLanguage } from '@codemirror/language'
import { csharp } from '@codemirror/legacy-modes/mode/clike'

// ============================================================================
// Types
// ============================================================================

export type SupportedLanguage =
    | 'javascript'
    | 'typescript'
    | 'csharp'
    | 'cpp'
    | 'html'
    | 'css'
    | 'json'
    | 'sql'
    | 'xml'
    | 'markdown'
    | 'python'

// ============================================================================
// Language map
// ============================================================================

const LANGUAGE_MAP: Record<SupportedLanguage, () => Extension> = {
    javascript: () => javascript({ jsx: true }),
    typescript: () => javascript({ jsx: true, typescript: true }),
    csharp: () => StreamLanguage.define(csharp),
    cpp: () => cpp(),
    html: () => html({ matchClosingTags: true }),
    css: () => css(),
    json: () => json(),
    sql: () => sql(),
    xml: () => xml(),
    markdown: () => markdown(),
    python: () => python(),
}

/**
 * Get CodeMirror language extensions for one or multiple languages.
 * When multiple languages are passed, all their grammars are loaded into the
 * same editor instance so keywords/syntax from each is highlighted.
 */
export function getLanguageExtensions(
    lang: SupportedLanguage | SupportedLanguage[]
): Extension[] {
    const langs = Array.isArray(lang) ? lang : [lang]
    return langs
        .map((l) => LANGUAGE_MAP[l]?.())
        .filter((ext): ext is Extension => ext != null)
}
