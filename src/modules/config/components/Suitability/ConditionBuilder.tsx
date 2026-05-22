/**
 * ConditionBuilder Component
 * Visual builder for @KEYWORD-based conditions (replaces raw JS textarea)
 * Builds strings like: @AGE > 18 && '@PLANTYPE' == 'COMPREHENSIVE'
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button, Input, Select } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { useMasterKeyword } from '@/hooks/queries/useMasterKeywords'

interface IConditionRow {
    keyword: string
    operator: string
    value: string
    valueType: 'string' | 'number'
    connector: 'AND' | 'OR'
}

const FALLBACK_OPERATORS = [
    { value: '==', label: '==' },
    { value: '!=', label: '!=' },
    { value: '>', label: '>' },
    { value: '>=', label: '>=' },
    { value: '<', label: '<' },
    { value: '<=', label: '<=' },
]

const CONNECTOR_OPTIONS = [
    { value: 'AND', label: 'AND' },
    { value: 'OR', label: 'OR' },
]

const VALUE_TYPE_OPTIONS = [
    { value: 'string', label: 'Text' },
    { value: 'number', label: 'Number' },
]

const EMPTY_ROW: IConditionRow = {
    keyword: '',
    operator: '==',
    value: '',
    valueType: 'string',
    connector: 'AND',
}

/** Parse a condition string back into rows */
function parseCondition(condition: string): IConditionRow[] {
    if (!condition?.trim()) return []

    // Split by && or || while preserving the connector
    const parts: { expr: string; connector: 'AND' | 'OR' }[] = []
    let remaining = condition.trim()

    while (remaining) {
        // Find next && or ||
        const andIdx = remaining.indexOf('&&')
        const orIdx = remaining.indexOf('||')

        let splitIdx = -1
        let connector: 'AND' | 'OR' = 'AND'

        if (andIdx === -1 && orIdx === -1) {
            parts.push({ expr: remaining.trim(), connector: 'AND' })
            break
        } else if (andIdx === -1) {
            splitIdx = orIdx
            connector = 'OR'
        } else if (orIdx === -1) {
            splitIdx = andIdx
            connector = 'AND'
        } else if (andIdx < orIdx) {
            splitIdx = andIdx
            connector = 'AND'
        } else {
            splitIdx = orIdx
            connector = 'OR'
        }

        parts.push({
            expr: remaining.substring(0, splitIdx).trim(),
            connector,
        })
        remaining = remaining.substring(splitIdx + 2).trim()
    }

    return parts.map(({ expr, connector }) => {
        // Match patterns like: @KEYWORD op value, '@KEYWORD' op 'value'
        const match = expr.match(/^'?@(\w+)'?\s*(==|!=|>=?|<=?)\s*(.+)$/)
        if (!match) {
            return { ...EMPTY_ROW, keyword: expr, connector }
        }

        const keyword = match[1]
        const operator = match[2]
        let value = match[3].trim()

        // Determine value type from quoting
        const isStringValue =
            (value.startsWith("'") && value.endsWith("'")) ||
            (value.startsWith('"') && value.endsWith('"'))

        if (isStringValue) {
            value = value.slice(1, -1)
        }

        const isNumeric = !isStringValue && !isNaN(Number(value))

        return {
            keyword,
            operator,
            value,
            valueType:
                isNumeric || (!isStringValue && /^\d+(\.\d+)?$/.test(value))
                    ? ('number' as const)
                    : ('string' as const),
            connector,
        }
    })
}

/** Build a condition string from rows */
function buildCondition(rows: IConditionRow[]): string {
    const validRows = rows.filter((r) => r.keyword.trim() && r.value.trim())
    if (validRows.length === 0) return ''

    return validRows
        .map((row, idx) => {
            const keyword =
                row.valueType === 'string' &&
                (row.operator === '==' || row.operator === '!=')
                    ? `'@${row.keyword.toUpperCase()}'`
                    : `@${row.keyword.toUpperCase()}`

            const value =
                row.valueType === 'string' ? `'${row.value}'` : row.value

            const expr = `${keyword} ${row.operator} ${value}`

            if (idx === 0) return expr
            const conn = rows[idx - 1]?.connector === 'OR' ? '||' : '&&'
            return `${conn} ${expr}`
        })
        .join(' ')
}

interface IKeywordOption {
    value: string
    label: string
}

interface IConditionBuilderProps {
    value: string
    onChange: (value: string) => void
    keywordOptions?: IKeywordOption[]
}

export function ConditionBuilder({ value, onChange }: IConditionBuilderProps) {
    const { t } = useTranslation()
    const [rows, setRows] = useState<IConditionRow[]>([])
    const [isRawMode, setIsRawMode] = useState(false)
    const [rawValue, setRawValue] = useState(value || '')

    // Fetch comparer options from master keywords API
    const { data: comparerKeywords = [] } = useMasterKeyword('comparer')
    const operatorOptions = useMemo(() => {
        if (comparerKeywords.length === 0) return FALLBACK_OPERATORS
        return comparerKeywords.map((kw) => ({
            value: kw.value,
            label: kw.label || kw.value,
        }))
    }, [comparerKeywords])

    // Sync when value changes externally (e.g., set data loads after mount)
    // Skip if the value matches what we already built to avoid loops
    useEffect(() => {
        const currentBuilt = buildCondition(rows)
        if (value === currentBuilt) return
        const parsed = parseCondition(value)
        setRows(parsed.length > 0 ? parsed : [])
        setRawValue(value || '')
    }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

    const updateRows = useCallback(
        (newRows: IConditionRow[]) => {
            setRows(newRows)
            const built = buildCondition(newRows)
            onChange(built)
            setRawValue(built)
        },
        [onChange]
    )

    const handleAddRow = () => {
        updateRows([...rows, { ...EMPTY_ROW }])
    }

    const handleRemoveRow = (index: number) => {
        const newRows = rows.filter((_, i) => i !== index)
        updateRows(newRows)
    }

    const handleRowChange = (
        index: number,
        field: keyof IConditionRow,
        val: string
    ) => {
        const newRows = [...rows]
        newRows[index] = { ...newRows[index], [field]: val }
        updateRows(newRows)
    }

    const handleRawChange = (val: string) => {
        setRawValue(val)
        onChange(val)
    }

    const switchToBuilder = () => {
        const parsed = parseCondition(rawValue)
        setRows(parsed.length > 0 ? parsed : [])
        setIsRawMode(false)
    }

    if (isRawMode) {
        return (
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t(
                            'config.suitability.addlCondition',
                            'Additional Condition'
                        )}
                    </label>
                    <button
                        type="button"
                        onClick={switchToBuilder}
                        className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                    >
                        {t(
                            'config.suitability.switchToBuilder',
                            'Switch to Builder'
                        )}
                    </button>
                </div>
                <textarea
                    value={rawValue}
                    onChange={(e) => handleRawChange(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="@AGE > 18 && '@PLANTYPE' == 'COMPREHENSIVE'"
                />
            </div>
        )
    }

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t(
                        'config.suitability.addlCondition',
                        'Additional Condition'
                    )}
                </label>
                <button
                    type="button"
                    onClick={() => {
                        setRawValue(buildCondition(rows))
                        setIsRawMode(true)
                    }}
                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                >
                    {t('config.suitability.switchToRaw', 'Edit Raw')}
                </button>
            </div>

            {rows.length > 0 && (
                <div className="space-y-2">
                    {rows.map((row, index) => (
                        <div key={index}>
                            {index > 0 && (
                                <div className="flex justify-center py-1">
                                    <Select
                                        value={rows[index - 1].connector}
                                        onChange={(val) =>
                                            handleRowChange(
                                                index - 1,
                                                'connector',
                                                String(val)
                                            )
                                        }
                                        options={CONNECTOR_OPTIONS}
                                        size="sm"
                                        className="w-20"
                                    />
                                </div>
                            )}
                            <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600 space-y-2">
                                {/* Row 1: Keyword + Operator + Delete */}
                                <div className="flex items-center gap-2">
                                    <div className="flex-1 min-w-0">
                                        <Input
                                            value={row.keyword}
                                            onChange={(e) =>
                                                handleRowChange(
                                                    index,
                                                    'keyword',
                                                    e.target.value.toUpperCase()
                                                )
                                            }
                                            placeholder="KEYWORD"
                                            size="sm"
                                            className="font-mono"
                                            leftIcon={
                                                <span className="text-xs font-mono text-primary-600 dark:text-primary-400">
                                                    @
                                                </span>
                                            }
                                        />
                                    </div>
                                    <div className="w-28 shrink-0">
                                        <Select
                                            value={row.operator}
                                            onChange={(val) =>
                                                handleRowChange(
                                                    index,
                                                    'operator',
                                                    String(val)
                                                )
                                            }
                                            options={operatorOptions}
                                            size="sm"
                                        />
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="xs"
                                        icon={
                                            <Trash2 className="w-3.5 h-3.5" />
                                        }
                                        onClick={() => handleRemoveRow(index)}
                                        className="shrink-0 hover:!text-red-600 dark:hover:!text-red-400"
                                        type="button"
                                    />
                                </div>
                                {/* Row 2: Value + ValueType */}
                                <div className="flex items-center gap-2">
                                    <div className="flex-1 min-w-0">
                                        <Input
                                            value={row.value}
                                            onChange={(e) =>
                                                handleRowChange(
                                                    index,
                                                    'value',
                                                    e.target.value
                                                )
                                            }
                                            placeholder="Enter value"
                                            size="sm"
                                        />
                                    </div>
                                    <div className="w-28 shrink-0">
                                        <Select
                                            value={row.valueType}
                                            onChange={(val) =>
                                                handleRowChange(
                                                    index,
                                                    'valueType',
                                                    String(val)
                                                )
                                            }
                                            options={VALUE_TYPE_OPTIONS}
                                            size="sm"
                                        />
                                    </div>
                                    <div className="w-7 shrink-0" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Button
                variant="outline"
                size="xs"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={handleAddRow}
                type="button"
            >
                {t('config.suitability.addCondition', 'Add Condition')}
            </Button>

            {/* Preview */}
            {rows.some((r) => r.keyword && r.value) && (
                <div className="px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg">
                    <p className="text-2xs text-gray-500 dark:text-gray-400 mb-0.5">
                        {t('config.suitability.conditionPreview', 'Preview')}
                    </p>
                    <code className="text-xs font-mono text-gray-800 dark:text-gray-200 break-all">
                        {buildCondition(rows) || '—'}
                    </code>
                </div>
            )}
        </div>
    )
}
