/**
 * Shared helpers for formula keyword completions.
 * Types are defined in @/modules/config/types/formula/formulaEditor.types.ts
 */
import type {
    IKeywordLookups,
    ICategorizedKeywords,
    IKeywordItem,
    TriggerChar,
    FunctionSet,
    KeywordCategory,
    IMatchedKeyword,
} from '@/modules/config/types'
import { CSHARP_FUNCTIONS, JAVASCRIPT_FUNCTIONS } from './formulaFunctions'

// Re-export types for backwards compatibility
export type {
    TriggerChar,
    FunctionSet,
    KeywordCategory,
    IMatchedKeyword,
} from '@/modules/config/types'

// ============================================================================
// Defaults
// ============================================================================

const DEFAULT_FUNCTION_SETS: FunctionSet[] = ['csharp', 'js']
const DEFAULT_CATEGORIES: KeywordCategory[] = [
    'input',
    'output',
    'system',
    'function',
]

// ============================================================================
// Build keyword list
// ============================================================================

/**
 * Build keyword list for a trigger character.
 * @param functionSets - which built-in function sets to include (default: both).
 * @param enabledCategories - which API keyword categories are enabled (default: all four).
 */
export function buildKeywordsForTrigger(
    trigger: TriggerChar,
    categorizedData: ICategorizedKeywords | undefined,
    lookups: IKeywordLookups,
    functionSets: FunctionSet[] = DEFAULT_FUNCTION_SETS,
    enabledCategories: KeywordCategory[] = DEFAULT_CATEGORIES
): IMatchedKeyword[] {
    if (!categorizedData) return []

    const toMatched = (
        items: IKeywordItem[],
        category: string,
        prefix: string,
        suffix = ''
    ): IMatchedKeyword[] =>
        items.map((item) => ({ ...item, category, prefix, suffix }))

    const getBuiltInFunctions = (): IMatchedKeyword[] => {
        const result: IMatchedKeyword[] = []
        if (functionSets.includes('csharp')) {
            result.push(
                ...CSHARP_FUNCTIONS.map(
                    (h) =>
                        ({
                            ...h,
                            category: 'C#',
                            prefix: '',
                            suffix: '()',
                        }) as IMatchedKeyword
                )
            )
        }
        if (functionSets.includes('js')) {
            result.push(
                ...JAVASCRIPT_FUNCTIONS.map(
                    (h) =>
                        ({
                            ...h,
                            category: 'JS',
                            prefix: '',
                            suffix: '()',
                        }) as IMatchedKeyword
                )
            )
        }
        return result
    }

    const has = (cat: KeywordCategory) => enabledCategories.includes(cat)

    switch (trigger) {
        case '@':
            return has('input')
                ? toMatched(categorizedData.inputkeyword ?? [], 'INPUT', '@')
                : []
        case '$':
            return has('system')
                ? toMatched(categorizedData.systemkeyword ?? [], 'SYSTEM', '$')
                : []
        case '[':
            return has('output')
                ? [
                      ...toMatched(
                          categorizedData.outputkeyword ?? [],
                          'OUTPUT',
                          '[',
                          ']'
                      ),
                      ...Array.from(lookups.productKeywords)
                          .filter(
                              (kw) =>
                                  !(categorizedData.outputkeyword ?? []).some(
                                      (o) => o.keyword === kw
                                  )
                          )
                          .map(
                              (kw) =>
                                  ({
                                      keyword: kw,
                                      category: 'PRODUCT',
                                      prefix: '[',
                                      suffix: ']',
                                  }) as IMatchedKeyword
                          ),
                  ]
                : []
        case '#':
            return [
                ...(has('function')
                    ? toMatched(
                          categorizedData.functionkeyword ?? [],
                          'FUNCTION',
                          '',
                          '()'
                      )
                    : []),
                ...getBuiltInFunctions(),
            ]
        case '?': {
            return [
                ...(has('input')
                    ? toMatched(
                          categorizedData.inputkeyword ?? [],
                          'INPUT',
                          '@'
                      )
                    : []),
                ...(has('output')
                    ? toMatched(
                          categorizedData.outputkeyword ?? [],
                          'OUTPUT',
                          '[',
                          ']'
                      )
                    : []),
                ...(has('system')
                    ? toMatched(
                          categorizedData.systemkeyword ?? [],
                          'SYSTEM',
                          '$'
                      )
                    : []),
                ...(has('function')
                    ? toMatched(
                          categorizedData.functionkeyword ?? [],
                          'FUNCTION',
                          '',
                          '()'
                      )
                    : []),
                ...getBuiltInFunctions(),
            ]
        }
        default:
            return []
    }
}
