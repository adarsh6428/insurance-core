import { useCallback, useMemo } from 'react'
import { Edit, Trash2, ChevronDown, Link2 } from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import { type IDraggableColumn } from '@/components/ui/DraggableTable'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'

import type { IValidationRuleRaw } from '../../types'

/** Max dependencies shown inline before "view more" */
const MAX_INLINE_DEPS = 3

/** Parse comma-separated dependency keywords into an array */
function parseDependencyKeywords(raw: string | null): string[] {
    if (!raw) return []
    return raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
}

/**
 * Shared column definitions for validation rule tables.
 * Used by product rules, aggregator rider, individual riders, and rule group tables.
 */
export function useValidationRuleColumns(
    onEdit: (rule: IValidationRuleRaw) => void,
    onDelete: (rule: IValidationRuleRaw) => void
): IDraggableColumn<IValidationRuleRaw>[] {
    const { t } = useTranslation()

    return useMemo(
        () => [
            {
                key: 'validationcode',
                header: t('config.validations.name', 'RULE NAME'),
                sortable: true,
                width: '200px',
                render: (item: IValidationRuleRaw) => (
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                        {item.validationcode}
                    </span>
                ),
            },
            {
                key: 'validationkeywordtype',
                header: t('config.validations.type', 'TYPE'),
                sortable: true,
                width: '120px',
                render: (item: IValidationRuleRaw) => (
                    <Badge variant="outline">
                        {item.validationkeywordtype}
                    </Badge>
                ),
            },
            {
                key: 'validationkeyword',
                header: t('config.validations.keyword', 'KEYWORD'),
                sortable: true,
                width: '150px',
                render: (item: IValidationRuleRaw) => (
                    <span className="text-sm text-slate-700 dark:text-slate-200">
                        {item.validationkeyword || '-'}
                    </span>
                ),
            },
            {
                key: 'comparer',
                header: t('config.validations.conditionType', 'CONDITION TYPE'),
                sortable: true,
                width: '150px',
                render: (item: IValidationRuleRaw) => (
                    <span className="text-sm text-slate-700 dark:text-slate-200">
                        {item.comparer || '-'}
                    </span>
                ),
            },
            {
                key: 'dependencykeywords',
                header: t('config.validations.dependency', 'DEPENDENCY'),
                sortable: false,
                expandable: true,
                width: '250px',
                render: (item: IValidationRuleRaw) => {
                    const deps = parseDependencyKeywords(
                        item.dependencykeywords
                    )
                    if (deps?.length === 0) {
                        return (
                            <span className="text-sm text-slate-400 dark:text-slate-500">
                                -
                            </span>
                        )
                    }
                    const visible = deps.slice(0, MAX_INLINE_DEPS)
                    const remaining = deps.length - MAX_INLINE_DEPS
                    return (
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {visible?.map((dep, idx) => (
                                <span
                                    key={`${dep}_${idx}`}
                                    className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                                >
                                    {dep}
                                </span>
                            ))}
                            {remaining > 0 ? (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-medium bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400 cursor-pointer">
                                    +{remaining}
                                    <ChevronDown className="w-3 h-3" />
                                </span>
                            ) : null}
                        </div>
                    )
                },
            },
            {
                key: 'actions',
                header: '',
                width: '80px',
                render: (item: IValidationRuleRaw) => (
                    <div className="flex items-center gap-1">
                        <TooltipIconButton
                            tooltip={t('common.edit', 'Edit')}
                            icon={<Edit className="w-4 h-4" />}
                            onClick={() => onEdit(item)}
                        />
                        <TooltipIconButton
                            tooltip={t('common.delete', 'Delete')}
                            icon={<Trash2 className="w-4 h-4" />}
                            onClick={() => onDelete(item)}
                        />
                    </div>
                ),
            },
        ],
        [t, onEdit, onDelete]
    )
}

/**
 * Shared filter function for IValidationRuleRaw arrays.
 */
export function filterValidationRules(
    rules: IValidationRuleRaw[],
    searchTerm: string
): IValidationRuleRaw[] {
    if (!searchTerm) return rules
    const lowSearch = searchTerm.toLowerCase()
    return rules.filter(
        (rule) =>
            rule.validationcode.toLowerCase().includes(lowSearch) ||
            rule.validationkeyword.toLowerCase().includes(lowSearch) ||
            rule.customerrormessage?.toLowerCase().includes(lowSearch)
    )
}

/** Shared pagination config */
export const VALIDATION_TABLE_PAGINATION = {
    type: 'arrowpage' as const,
    pageSize: 10,
}

/**
 * Shared renderExpandedRow for validation rule tables.
 * Shows all dependency keywords when the dependency column is expanded.
 */
export function useValidationExpandedRow() {
    const { t } = useTranslation()

    return useCallback(
        (item: IValidationRuleRaw, _index: number, _columnKey: string) => {
            const deps = parseDependencyKeywords(item.dependencykeywords)

            return (
                <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/10 p-3">
                    <div className="flex items-center gap-2 mb-2.5">
                        <Link2 className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                        <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wider">
                            {t(
                                'config.validations.dependencies',
                                'Dependencies'
                            )}{' '}
                            ({deps.length})
                        </span>
                    </div>
                    {deps.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                            {deps?.map((dep, idx) => (
                                <span
                                    key={`${dep}_${idx}`}
                                    className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-white dark:bg-slate-800 border border-blue-100 dark:border-blue-900/40 text-slate-700 dark:text-slate-200"
                                >
                                    {dep}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                            {t(
                                'config.validations.noDependencies',
                                'No dependencies'
                            )}
                        </span>
                    )}
                </div>
            )
        },
        [t]
    )
}
