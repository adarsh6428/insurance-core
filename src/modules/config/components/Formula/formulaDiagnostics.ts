/**
 * Formula-specific diagnostics (linting) for CodeMirror.
 * Detects unknown keywords and mismatched brackets.
 */
import type { EditorView } from '@codemirror/view'
import type { Diagnostic } from '@codemirror/lint'
import type { IKeywordLookups } from '@/modules/config/types'

// ============================================================================
// Patterns
// ============================================================================

// Matches @KEYWORD
const AT_VAR_RE = /@([A-Za-z_][A-Za-z0-9_]*)/g

// Matches $KEYWORD
const DOLLAR_VAR_RE = /\$([A-Za-z_][A-Za-z0-9_]*)/g

// Matches [KEYWORD]
const BRACKET_VAR_RE = /\[([^\[\]]+)\]/g

// ============================================================================
// Diagnostics factory
// ============================================================================

/**
 * Creates a diagnostics function for formula validation.
 * Checks:
 * 1. Unknown @input keywords
 * 2. Unknown $system keywords
 * 3. Unknown [bracket] keywords
 * 4. Mismatched parentheses
 */
export function createFormulaDiagnostics(
    lookups: IKeywordLookups
): (view: EditorView) => Diagnostic[] {
    return (view: EditorView): Diagnostic[] => {
        const diagnostics: Diagnostic[] = []
        const doc = view.state.doc.toString()

        // Check @input keywords
        AT_VAR_RE.lastIndex = 0
        let match: RegExpExecArray | null
        while ((match = AT_VAR_RE.exec(doc)) !== null) {
            const varName = match[1]
            if (!lookups.inputKeywords.has(varName)) {
                diagnostics.push({
                    from: match.index,
                    to: match.index + match[0].length,
                    severity: 'error',
                    message: `Unknown input keyword: @${varName}`,
                })
            }
        }

        // Check $system keywords
        DOLLAR_VAR_RE.lastIndex = 0
        while ((match = DOLLAR_VAR_RE.exec(doc)) !== null) {
            const varName = match[1]
            if (!lookups.systemKeywords.has(varName)) {
                diagnostics.push({
                    from: match.index,
                    to: match.index + match[0].length,
                    severity: 'error',
                    message: `Unknown system keyword: $${varName}`,
                })
            }
        }

        // Check [bracket] keywords
        BRACKET_VAR_RE.lastIndex = 0
        while ((match = BRACKET_VAR_RE.exec(doc)) !== null) {
            const inner = match[1].trim()
            if (!lookups.allBracketKeywords.has(inner)) {
                diagnostics.push({
                    from: match.index,
                    to: match.index + match[0].length,
                    severity: 'error',
                    message: `Unknown output keyword: [${inner}]`,
                })
            }
        }

        // Check mismatched parentheses
        let parenDepth = 0
        for (let i = 0; i < doc.length; i++) {
            if (doc[i] === '(') parenDepth++
            else if (doc[i] === ')') {
                parenDepth--
                if (parenDepth < 0) {
                    diagnostics.push({
                        from: i,
                        to: i + 1,
                        severity: 'warning',
                        message: 'Unmatched closing parenthesis',
                    })
                    parenDepth = 0
                }
            }
        }
        if (parenDepth > 0) {
            // Find last opening paren without match
            let depth = 0
            for (let i = doc.length - 1; i >= 0; i--) {
                if (doc[i] === ')') depth++
                else if (doc[i] === '(') {
                    if (depth > 0) {
                        depth--
                    } else {
                        diagnostics.push({
                            from: i,
                            to: i + 1,
                            severity: 'warning',
                            message: 'Unmatched opening parenthesis',
                        })
                        break
                    }
                }
            }
        }

        // Check mismatched square brackets (outside of valid [KEYWORD] patterns)
        let bracketDepth = 0
        for (let i = 0; i < doc.length; i++) {
            if (doc[i] === '[') bracketDepth++
            else if (doc[i] === ']') {
                bracketDepth--
                if (bracketDepth < 0) {
                    diagnostics.push({
                        from: i,
                        to: i + 1,
                        severity: 'warning',
                        message: 'Unmatched closing bracket',
                    })
                    bracketDepth = 0
                }
            }
        }

        return diagnostics
    }
}
