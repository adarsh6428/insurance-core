import React, { useMemo } from 'react'
import { Check, X } from 'lucide-react'
import { Tooltip } from '@/components/ui'
import type {
    ICustomFormulaDisplayProps,
    IKeywordLookups,
    TokenKind,
    IToken,
} from '@/modules/config/types'

export type { ICustomFormulaDisplayProps } from '@/modules/config/types'

// ============================================================================
// Tokenizer
// ============================================================================

const FORMULA_REGEX =
    /(OPKW(?:\s*\[[^\[\]]+\])+)|(@\w+)|(\[[^\[\]]+\])|([A-Za-z_][A-Za-z0-9_]*)|(\d+(?:\.\d+)?)|([+\-*/])|([()])|([<>]=?|==|!=|=)|(.)/g

function resolveAtVarKind(
    varName: string,
    lookups: IKeywordLookups
): TokenKind {
    if (lookups.inputKeywords.has(varName)) return 'validInput'
    return 'invalid'
}

function tokenize(formula: string, lookups: IKeywordLookups): IToken[] {
    const tokens: IToken[] = []
    FORMULA_REGEX.lastIndex = 0

    let match: RegExpExecArray | null
    while ((match = FORMULA_REGEX.exec(formula)) !== null) {
        const [
            fullMatch,
            opkwGroup,
            atVarGroup,
            bracketGroup,
            identGroup,
            numberGroup,
            operatorGroup,
            parenGroup,
            compGroup,
            otherGroup,
        ] = match

        if (opkwGroup) {
            const parts = opkwGroup.match(/\[[^\[\]]+\]/g) ?? []
            const isValid = parts.every((p) =>
                lookups.allBracketKeywords.has(p.slice(1, -1).trim())
            )
            tokens.push({
                text: opkwGroup,
                kind: isValid ? 'validOpkw' : 'invalid',
            })
        } else if (atVarGroup) {
            tokens.push({
                text: atVarGroup,
                kind: resolveAtVarKind(atVarGroup.slice(1), lookups),
            })
        } else if (bracketGroup) {
            const inner = bracketGroup.slice(1, -1).trim()
            tokens.push({
                text: bracketGroup,
                kind: lookups.allBracketKeywords.has(inner)
                    ? 'validBracket'
                    : 'invalid',
            })
        } else if (identGroup) {
            if (lookups.functionKeywords.has(identGroup)) {
                tokens.push({ text: identGroup, kind: 'function' })
            } else if (lookups.systemKeywords.has(identGroup)) {
                tokens.push({ text: identGroup, kind: 'validSystem' })
            } else {
                tokens.push({ text: identGroup, kind: 'plain' })
            }
        } else if (numberGroup) {
            tokens.push({ text: numberGroup, kind: 'number' })
        } else if (operatorGroup || compGroup) {
            tokens.push({ text: operatorGroup || compGroup, kind: 'operator' })
        } else if (parenGroup) {
            tokens.push({ text: parenGroup, kind: 'paren' })
        } else if (otherGroup) {
            tokens.push({ text: fullMatch, kind: 'plain' })
        }
    }

    return tokens
}

// ============================================================================
// Token styles
// ============================================================================

const TOKEN_STYLES: Record<
    string,
    { cls: string; title: string; hasIcon: boolean }
> = {
    validInput: {
        cls: 'bg-primary-50/70 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800',
        title: 'Input Keyword',
        hasIcon: true,
    },
    validSystem: {
        cls: 'bg-cyan-50/70 dark:bg-cyan-900/20 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
        title: 'System Keyword',
        hasIcon: true,
    },
    validBracket: {
        cls: 'bg-emerald-50/70 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        title: 'Output Keyword',
        hasIcon: true,
    },
    validOpkw: {
        cls: 'bg-purple-50/70 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
        title: 'Product Keyword',
        hasIcon: true,
    },
    validIdent: {
        cls: 'bg-teal-50/70 dark:bg-teal-900/20 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800',
        title: 'Known Keyword',
        hasIcon: true,
    },
    invalid: {
        cls: 'bg-red-50/70 dark:bg-red-900/20 text-red-600 dark:text-red-300 border-red-200 dark:border-red-700 border-dashed',
        title: 'Not found in keyword list',
        hasIcon: true,
    },
}

// ============================================================================
// Component
// ============================================================================

export const CustomFormulaDisplay: React.FC<ICustomFormulaDisplayProps> =
    React.memo(({ formula, lookups }) => {
        const tokens = useMemo(
            () => tokenize(formula, lookups),
            [formula, lookups]
        )

        return (
            <code className="flex-1 min-w-0 text-[13px] font-mono font-bold leading-relaxed inline-flex flex-wrap items-center gap-0.5 text-slate-800 dark:text-slate-200">
                {tokens.map((token, idx) => {
                    const key = `${idx}-${token.text}`
                    const style = TOKEN_STYLES[token.kind]

                    if (style) {
                        const isInvalid = token.kind === 'invalid'
                        return (
                            <Tooltip key={key} content={style.title}>
                                <span
                                    className={`inline-flex items-center gap-0.5 px-1 py-px rounded border cursor-default ${style.cls}`}
                                >
                                    {token.text}
                                    {isInvalid ? (
                                        <X className="w-3 h-3 text-red-500 dark:text-red-400 shrink-0" />
                                    ) : (
                                        <Check className="w-3 h-3 text-emerald-500 dark:text-emerald-400 shrink-0" />
                                    )}
                                </span>
                            </Tooltip>
                        )
                    }

                    switch (token.kind) {
                        case 'function':
                            return (
                                <Tooltip key={key} content="Function">
                                    <span className="text-blue-700 dark:text-blue-400 cursor-default">
                                        {token.text}
                                    </span>
                                </Tooltip>
                            )
                        case 'number':
                            return (
                                <Tooltip key={key} content="Number">
                                    <span className="text-amber-700 dark:text-amber-400 cursor-default">
                                        {token.text}
                                    </span>
                                </Tooltip>
                            )
                        case 'operator':
                            return (
                                <Tooltip key={key} content="Operator">
                                    <span className="text-rose-600 dark:text-rose-400 cursor-default">
                                        {token.text}
                                    </span>
                                </Tooltip>
                            )
                        case 'paren':
                            return (
                                <span
                                    key={key}
                                    className="text-slate-800 dark:text-slate-300"
                                >
                                    {token.text}
                                </span>
                            )
                        default:
                            return <span key={key}>{token.text}</span>
                    }
                })}
            </code>
        )
    })

CustomFormulaDisplay.displayName = 'CustomFormulaDisplay'
