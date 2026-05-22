/**
 * Formula-specific autocomplete source for CodeMirror.
 * Listens for trigger characters (@, $, [, #, ?) and provides keyword completions.
 */
import type {
    CompletionContext,
    CompletionResult,
    Completion,
} from '@codemirror/autocomplete'
import type {
    IKeywordLookups,
    ICategorizedKeywords,
    FunctionSet,
    KeywordCategory,
    IMatchedKeyword,
    ITriggerPattern,
} from '@/modules/config/types'
import { buildKeywordsForTrigger } from './formulaCompletionsHelper'

const TRIGGER_PATTERNS: ITriggerPattern[] = [
    { char: '@', regex: /@([A-Za-z0-9_]*)$/ },
    { char: '$', regex: /\$([A-Za-z0-9_]*)$/ },
    { char: '[', regex: /\[([A-Za-z0-9_ ]*)$/ },
    { char: '#', regex: /#([A-Za-z0-9_.]*)$/ },
    { char: '?', regex: /\?([A-Za-z0-9_.]*)$/ },
]

// ============================================================================
// Boost mapping (higher = more relevant)
// ============================================================================

const CATEGORY_BOOST: Record<string, number> = {
    INPUT: 3,
    SYSTEM: 2,
    OUTPUT: 1,
    FUNCTION: 0,
    'C#': -1,
    JS: -1,
    PRODUCT: -2,
}

// ============================================================================
// Create completion source
// ============================================================================

/**
 * Creates a CodeMirror CompletionSource for formula keywords.
 * Uses the same `buildKeywordsForTrigger` logic as the old popup autocomplete.
 */
export function createFormulaCompletions(
    lookups: IKeywordLookups,
    categorizedData: ICategorizedKeywords | undefined,
    functionSets: FunctionSet[],
    enabledCategories: KeywordCategory[]
): (ctx: CompletionContext) => CompletionResult | null {
    return (ctx: CompletionContext): CompletionResult | null => {
        const textBefore = ctx.state.sliceDoc(0, ctx.pos)

        for (const { char, regex } of TRIGGER_PATTERNS) {
            const match = textBefore.match(regex)
            if (!match) continue

            const query = match[1] || ''
            const from = ctx.pos - query.length - 1 // include trigger char position

            const allKeywords = buildKeywordsForTrigger(
                char,
                categorizedData,
                lookups,
                functionSets,
                enabledCategories
            )

            // Filter by typed query
            const lower = query.toLowerCase()
            const filtered = lower
                ? allKeywords.filter(
                      (kw) =>
                          kw.keyword.toLowerCase().includes(lower) ||
                          kw.description?.toLowerCase().includes(lower)
                  )
                : allKeywords

            if (filtered.length === 0) return null

            const options: Completion[] = filtered
                .slice(0, 80)
                .map((kw: IMatchedKeyword) => {
                    const insertion = `${kw.prefix}${kw.keyword}${kw.suffix}`
                    return {
                        label: insertion,
                        detail: kw.keyworddatatype ?? undefined,
                        info: kw.description ?? undefined,
                        type: mapCategoryToType(kw.category),
                        boost: CATEGORY_BOOST[kw.category] ?? 0,
                    }
                })

            return {
                from,
                options,
                filter: false, // we already filtered
            }
        }

        return null
    }
}

// ============================================================================
// Helpers
// ============================================================================

function mapCategoryToType(category: string): string {
    switch (category) {
        case 'INPUT':
            return 'variable'
        case 'SYSTEM':
            return 'constant'
        case 'OUTPUT':
            return 'property'
        case 'FUNCTION':
            return 'function'
        case 'C#':
            return 'method'
        case 'JS':
            return 'method'
        case 'PRODUCT':
            return 'class'
        default:
            return 'text'
    }
}
