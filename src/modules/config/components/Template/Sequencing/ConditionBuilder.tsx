import { clsx } from 'clsx'
import { Plus, Trash2, Zap } from 'lucide-react'
import React from 'react'
import { Toggle } from '@nvest-solutions/common-react-components'

import { Button, IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { Textarea } from '@/components/ui/form-inputs/Textarea'
import { useLanguage } from '@/context/LanguageContext'

import type { IConditionBuilderProps, IConditionRowProps } from './types'

// ─── Constants ────────────────────────────────────────────────────────────────

const LOGIC_OPTIONS = [
    { value: 'AND', label: 'AND' },
    { value: 'OR', label: 'OR' },
]

const OPERATOR_OPTIONS = [
    { value: '>', label: '>' },
    { value: '<', label: '<' },
    { value: '>=', label: '>=' },
    { value: '<=', label: '<=' },
    { value: '==', label: '==' },
    { value: '!=', label: '!=' },
    { value: '!==', label: '!==' },
]

// ─── Sub-component: ConditionRow ──────────────────────────────────────────────

const ConditionRow: React.FC<IConditionRowProps> = ({
    row,
    isFirst,
    keyOptions,
    isLoadingKeys,
    errors,
    onChange,
    onRemove,
}) => {
    const { t } = useLanguage()

    return (
        <div className="group flex items-start gap-2.5">
            {/* And / Or toggle */}
            <div
                className={clsx(
                    'shrink-0 mt-0.5 w-24',
                    isFirst && 'opacity-50 pointer-events-none'
                )}
            >
                <div className="flex h-8 rounded-lg bg-slate-100 dark:bg-slate-700 p-0.5 gap-0.5">
                    {LOGIC_OPTIONS.map((opt) => (
                        <Button
                            key={opt.value}
                            type="button"
                            onClick={() => onChange('logic', opt.value)}
                            disabled={isFirst}
                            className={clsx(
                                'flex-1 rounded-md text-2xs font-bold tracking-wide transition-all duration-200',
                                row.logic === opt.value
                                    ? 'bg-primary-600 text-white shadow-sm dark:bg-primary-500'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-600/50'
                            )}
                        >
                            {opt.label}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Key select */}
            <div className="flex-1 min-w-0">
                <Select
                    name={`key-${row.id}`}
                    value={row.key}
                    onChange={(v) => onChange('key', String(v))}
                    options={keyOptions}
                    placeholder={
                        isLoadingKeys
                            ? t('common.loading', 'Loading...')
                            : t(
                                  'config.template.sequencing.selectKey',
                                  'Select key...'
                              )
                    }
                    disabled={isLoadingKeys}
                    searchable
                    size="sm"
                    error={errors?.key}
                />
            </div>

            {/* Operator select */}
            <div className="w-32 shrink-0">
                <Select
                    name={`operator-${row.id}`}
                    value={row.operator}
                    onChange={(v) => onChange('operator', String(v))}
                    options={OPERATOR_OPTIONS}
                    placeholder={t(
                        'config.template.sequencing.operator',
                        'Operator'
                    )}
                    clearable
                    size="sm"
                    error={errors?.operator}
                />
            </div>

            {/* Value input */}
            <div className="flex-1 min-w-0">
                <Input
                    name={`value-${row.id}`}
                    value={row.value}
                    onChange={(e) => onChange('value', e.target.value)}
                    placeholder={t(
                        'config.template.sequencing.enterValue',
                        'Enter value...'
                    )}
                    size="sm"
                    error={errors?.value}
                />
            </div>

            {/* Remove row button */}
            <IconButton
                aria-label={t(
                    'config.template.sequencing.removeCondition',
                    'Remove condition'
                )}
                icon={<Trash2 className="w-3.5 h-3.5" />}
                onClick={onRemove}
                className="shrink-0 !w-7 !h-7 !rounded-lg mt-0.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 border border-transparent hover:border-red-200 dark:hover:border-red-800/50 transition-all"
            />
        </div>
    )
}

// ─── Main: ConditionBuilder ───────────────────────────────────────────────────

export const ConditionBuilder: React.FC<IConditionBuilderProps> = ({
    rows,
    isExpression,
    expressionText,
    keyOptions,
    isLoadingKeys,
    rowErrors,
    expressionError,
    hasExistingConditions,
    onRowChange,
    onAddRow,
    onRemoveRow,
    onExpressionToggle,
    onExpressionTextChange,
    onSave,
    isSaving = false,
}) => {
    const { t } = useLanguage()

    return (
        <div className="space-y-4">
            {/* Condition group card */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden shadow-sm">
                {/* Card header */}
                <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-700/60">
                    <div className="flex items-center gap-2.5">
                        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary-100 dark:bg-primary-900/30">
                            <Zap className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                            {t(
                                'config.template.sequencing.condition1',
                                'Condition 1'
                            )}
                        </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {t(
                                'config.template.sequencing.expression',
                                'Expression'
                            )}
                        </span>
                        <Toggle
                            checked={isExpression}
                            onChange={onExpressionToggle}
                        />
                    </div>
                </div>

                {/* Card body */}
                <div className="p-4">
                    {isExpression ? (
                        // Expression mode
                        <Textarea
                            label={t(
                                'config.template.sequencing.expression',
                                'Expression'
                            )}
                            value={expressionText}
                            onChange={(e) =>
                                onExpressionTextChange(e.target.value)
                            }
                            placeholder={t(
                                'config.template.sequencing.enterExpression',
                                'Enter the expression...'
                            )}
                            rows={4}
                            error={expressionError}
                        />
                    ) : (
                        // Row builder mode
                        <div className="space-y-3">
                            {/* Column headers */}
                            <div className="flex items-center gap-2.5 pl-26.5">
                                <div className="flex-1 min-w-0">
                                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                        {t(
                                            'config.template.sequencing.key',
                                            'Key'
                                        )}
                                    </span>
                                </div>
                                <div className="w-32 shrink-0">
                                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                        {t(
                                            'config.template.sequencing.operator',
                                            'Operator'
                                        )}
                                    </span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                        {t(
                                            'config.template.sequencing.value',
                                            'Value'
                                        )}
                                    </span>
                                </div>
                                <div className="w-7 shrink-0" />
                            </div>

                            {/* Divider */}
                            <div className="border-t border-slate-100 dark:border-slate-700/50" />

                            {/* Rows */}
                            {rows.map((row, index) => (
                                <ConditionRow
                                    key={row.id}
                                    row={row}
                                    isFirst={index === 0}
                                    keyOptions={keyOptions}
                                    isLoadingKeys={isLoadingKeys}
                                    errors={rowErrors?.[row.id]}
                                    onChange={(field, value) =>
                                        onRowChange(row.id, field, value)
                                    }
                                    onRemove={() => onRemoveRow(row.id)}
                                />
                            ))}
                        </div>
                    )}
                </div>

                {/* Add row footer — only in row builder mode */}
                {!isExpression && (
                    <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/40">
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                            {rows.length}
                            {rows.length === 1
                                ? t(
                                      'config.template.sequencing.condition',
                                      'condition'
                                  )
                                : t(
                                      'config.template.sequencing.conditions',
                                      'conditions'
                                  )}
                        </span>
                        <div className="flex items-center gap-1.5">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={onAddRow}
                                className="gap-1.5 !h-7 !text-xs"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                {t(
                                    'config.template.sequencing.addRow',
                                    'Add Row'
                                )}
                            </Button>
                            <IconButton
                                aria-label={t(
                                    'config.template.sequencing.deleteLastRow',
                                    'Delete last row'
                                )}
                                icon={<Trash2 className="w-3.5 h-3.5" />}
                                onClick={() =>
                                    rows.length > 1 &&
                                    onRemoveRow(rows[rows.length - 1].id)
                                }
                                disabled={rows.length <= 1}
                                className={clsx(
                                    '!w-7 !h-7 !rounded-lg border',
                                    'text-slate-400 hover:text-red-500 hover:bg-red-50 border-slate-200 hover:border-red-200',
                                    'dark:border-slate-700 dark:hover:bg-red-900/20 dark:hover:border-red-800/50',
                                    rows.length <= 1 &&
                                        'opacity-30 cursor-not-allowed'
                                )}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Save button */}
            <div className="flex justify-end">
                <Button
                    variant="primary"
                    size="sm"
                    onClick={onSave}
                    loading={isSaving}
                    className="min-w-28"
                >
                    {t(
                        'config.template.sequencing.saveCondition',
                        'Save Condition'
                    )}
                </Button>
            </div>
        </div>
    )
}
