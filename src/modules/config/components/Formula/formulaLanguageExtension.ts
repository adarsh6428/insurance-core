/**
 * Custom CodeMirror StreamLanguage for the formula DSL.
 * Reuses the tokenization logic from CustomFormulaDisplay.tsx.
 *
 * Tokenizes: @input, $system, [output], #function, OPKW[...], numbers, operators, etc.
 */
import { StreamLanguage, type StreamParser } from '@codemirror/language'
import type { Extension } from '@codemirror/state'
import type { IKeywordLookups, FormulaTokenType } from '@/modules/config/types'

// ============================================================================
// Parser
// ============================================================================

function createFormulaParser(
    lookups: IKeywordLookups
): StreamParser<Record<string, never>> {
    return {
        name: 'formula-dsl',
        startState: () => ({}),
        token(stream): FormulaTokenType {
            // Skip whitespace
            if (stream.eatSpace()) return null

            // OPKW — e.g. OPKW[foo][bar]
            if (stream.match(/^OPKW/, false)) {
                stream.match(/^OPKW/)
                // Consume all bracket groups
                while (stream.match(/^\s*\[[^\[\]]+\]/)) {
                    /* keep consuming */
                }
                return 'macroName'
            }

            // @variable (input keyword)
            if (stream.match(/^@[A-Za-z_][A-Za-z0-9_]*/)) {
                const text = stream.current()
                const varName = text.slice(1)
                if (lookups.inputKeywords.has(varName)) return 'keyword'
                return 'invalid'
            }

            // $variable (system keyword)
            if (stream.match(/^\$[A-Za-z_][A-Za-z0-9_]*/)) {
                const text = stream.current()
                const varName = text.slice(1)
                if (lookups.systemKeywords.has(varName)) return 'typeName'
                return 'invalid'
            }

            // [bracket keyword] (output)
            if (stream.peek() === '[') {
                stream.next() // consume [
                const start = stream.pos
                while (!stream.eol() && stream.peek() !== ']') stream.next()
                const inner = stream.string.slice(start, stream.pos).trim()
                if (stream.peek() === ']') stream.next() // consume ]
                if (lookups.allBracketKeywords.has(inner)) return 'string'
                return 'invalid'
            }

            // Number
            if (stream.match(/^\d+(\.\d+)?/)) return 'number'

            // Comparison operators (multi-char first)
            if (stream.match(/^(>=|<=|==|!=|&&|\|\|)/)) return 'operator'

            // Single-char operators
            if (stream.match(/^[+\-*/%<>=!]/)) return 'operator'

            // Parentheses
            if (stream.match(/^[()]/)) return 'paren'

            // Identifier (function or plain)
            if (stream.match(/^[A-Za-z_][A-Za-z0-9_.]*/)) {
                const word = stream.current()
                if (lookups.functionKeywords.has(word)) return 'variableName'
                if (lookups.systemKeywords.has(word)) return 'typeName'
                return 'comment'
            }

            // ? trigger char and # trigger char — just consume
            if (stream.match(/^[?#]/)) return 'comment'

            // Consume any other single char
            stream.next()
            return null
        },
    }
}

// ============================================================================
// Export
// ============================================================================

/**
 * Create a CodeMirror language extension for the formula DSL.
 * Accepts keyword lookups so the tokenizer can validate keywords in real-time.
 */
export function createFormulaLanguageExtension(
    lookups: IKeywordLookups
): Extension {
    return StreamLanguage.define(createFormulaParser(lookups))
}
