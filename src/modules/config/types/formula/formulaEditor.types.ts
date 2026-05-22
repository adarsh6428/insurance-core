/**
 * Formula Editor Types
 * Types for formula code editor, completions, and syntax highlighting.
 */

// ============================================================================
// Trigger & Category Types
// ============================================================================

export type TriggerChar = '@' | '$' | '[' | '#' | '?'

/** Which built-in function sets to include in # trigger. Default: both */
export type FunctionSet = 'csharp' | 'js'

/** Which API keyword categories to enable. Controls trigger buttons + autocomplete results */
export type KeywordCategory = 'input' | 'output' | 'system' | 'function'

// ============================================================================
// Matched Keyword
// ============================================================================

export interface IMatchedKeyword {
    keyword: string
    keywordtype?: string
    keyworddatatype?: string | null
    formula?: string | null
    description?: string | null
    category: string
    prefix: string
    suffix: string
}

// ============================================================================
// Keyword Lookups
// ============================================================================

export interface IKeywordLookups {
    functionKeywords: Set<string>
    systemKeywords: Set<string>
    inputKeywords: Set<string>
    productKeywords: Set<string>
    allBracketKeywords: Set<string>
}
