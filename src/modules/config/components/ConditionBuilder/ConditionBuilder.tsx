import { useCallback, useEffect } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import clsx from 'clsx'
import { Plus, FolderPlus, Trash2 } from 'lucide-react'
import { Button, IconButton } from '@/components/ui'
import {
    RHFTextInput,
    RHFSearchableSelect,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IFilterGroup,
    ISelectOption,
} from '../../schemas/conditionBuilder.schema'
import {
    createEmptyCondition,
    createEmptyGroup,
} from '../../schemas/conditionBuilder.schema'
import type {
    IKeywordOption,
    IKeywordValueOption,
} from '../../types/UINDetails/UINDetails.types'
import {
    useConditionKeywords,
    useConditionKeywordValues,
    useComparerTypes,
} from '../../hooks/UINDetails/useConditionKeywords'

/* ================= CONSTANTS ================= */

const LOGICAL_OPERATOR_OPTIONS: ISelectOption[] = [
    { value: 'AND', label: 'And' },
    { value: 'OR', label: 'Or' },
]

/* ================= HELPERS ================= */

const isGroup = (item: unknown): item is IFilterGroup => {
    const g = item as IFilterGroup
    return Array.isArray(g?.conditions) && g.conditions.length > 0
}

/* ================= CONDITION ROW ================= */

function ConditionRow({
    path,
    onDelete,
    keywords,
    comparerOptions,
    keywordValues,
    onKeywordSelect,
}: {
    path: string
    onDelete?: () => void
    keywords: IKeywordOption[]
    comparerOptions: ISelectOption[]
    keywordValues: IKeywordValueOption[]
    onKeywordSelect: (keyword: string) => void
}) {
    const { t } = useTranslation()

    const attribute = useWatch({ name: `${path}.attribute` }) as string
    const selectedKeyword = keywords.find((k) => k.keyword === attribute)
    const isListType = selectedKeyword?.keywordtype === 'List'

    // Fetch keyword values when attribute changes
    useEffect(() => {
        if (attribute) onKeywordSelect(attribute)
    }, [attribute, onKeywordSelect])

    const keywordOptions = keywords.map((k) => ({
        value: k.keyword,
        label: k.keywordcaption || k.keyword,
    }))

    const valueOptions = keywordValues.map((v) => ({
        value: v.keyword ?? v.keywordsValue ?? '',
        label: v.keyworddisplay ?? v.keyword ?? '',
    }))

    return (
        <div className="grid grid-cols-[1.5fr_1fr_1fr_auto] gap-2 items-end">
            <RHFSearchableSelect
                name={`${path}.attribute`}
                label={t('config.uinDetails.condition.input', 'Input')}
                options={keywordOptions}
                placeholder={t('common.select', 'Select...')}
                size="sm"
            />

            <RHFSearchableSelect
                name={`${path}.comparer`}
                label={t('config.uinDetails.condition.operator', 'Operator')}
                options={comparerOptions}
                placeholder={t('common.select', 'Select...')}
                size="sm"
            />

            {isListType ? (
                <RHFSearchableSelect
                    name={`${path}.values`}
                    label={t('config.uinDetails.condition.value', 'Value')}
                    options={valueOptions}
                    placeholder={t('common.select', 'Select...')}
                    size="sm"
                />
            ) : (
                <RHFTextInput
                    name={`${path}.values`}
                    label={t('config.uinDetails.condition.value', 'Value')}
                    placeholder={t(
                        'config.uinDetails.condition.enterValue',
                        'Enter value'
                    )}
                    size="sm"
                />
            )}

            <IconButton
                icon={<Trash2 className="w-3.5 h-3.5" />}
                variant="ghost"
                size="sm"
                onClick={onDelete}
                disabled={!onDelete}
                aria-label={t(
                    'config.uinDetails.condition.remove',
                    'Remove condition'
                )}
                className={
                    onDelete
                        ? '!text-rose-400 hover:!text-rose-600 hover:!bg-rose-50 dark:hover:!bg-rose-500/10 mb-0.5'
                        : '!text-slate-300 dark:!text-slate-600 !cursor-not-allowed mb-0.5'
                }
            />
        </div>
    )
}

/* ================= GROUP BLOCK ================= */

function GroupBlock({
    path,
    onDelete,
    isRoot = false,
    keywords,
    comparerOptions,
    valuesMap,
    fetchValues,
}: {
    path: string
    onDelete?: () => void
    isRoot?: boolean
    keywords: IKeywordOption[]
    comparerOptions: ISelectOption[]
    valuesMap: Record<string, IKeywordValueOption[]>
    fetchValues: (keyword: string) => void
}) {
    const { t } = useTranslation()
    const { setValue, getValues } = useFormContext()

    const group = useWatch({ name: path }) as IFilterGroup
    const conditions = group?.conditions ?? []
    const logicalOperator = group?.logicalOperator ?? 'AND'

    const setGroup = useCallback(
        (newGroup: IFilterGroup) => {
            setValue(path, newGroup, { shouldDirty: true })
        },
        [setValue, path]
    )

    const removeChildAtIndex = (index: number) => {
        const current = getValues(path) as IFilterGroup
        setGroup({
            ...current,
            conditions: current.conditions.filter((_, i) => i !== index),
        })
    }

    const addCondition = () => {
        const current = getValues(path) as IFilterGroup
        setGroup({
            ...current,
            conditions: [...current.conditions, createEmptyCondition()],
        })
    }

    const addGroup = () => {
        const current = getValues(path) as IFilterGroup
        setGroup({
            ...current,
            conditions: [...current.conditions, createEmptyGroup()],
        })
    }

    return (
        <div
            className={clsx(
                'space-y-3',
                !isRoot &&
                    'ml-4 pl-4 border-l-2 border-slate-200 dark:border-slate-700'
            )}
        >
            {/* Logical operator selector + remove group */}
            <div className="flex items-center gap-2">
                <div className="inline-flex h-7 rounded-full bg-slate-100 dark:bg-slate-700 p-0.5 gap-0.5">
                    {LOGICAL_OPERATOR_OPTIONS.map((op) => (
                        <Button
                            key={op.value}
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                                const current = getValues(path) as IFilterGroup
                                setGroup({
                                    ...current,
                                    logicalOperator: op.value as 'AND' | 'OR',
                                })
                            }}
                            className={clsx(
                                '!px-3 !rounded-full !text-xs !font-semibold !min-w-0 !h-auto !shadow-none',
                                logicalOperator === op.value
                                    ? '!bg-white dark:!bg-slate-600 !text-primary-700 dark:!text-primary-300 !shadow-sm'
                                    : '!bg-transparent !text-slate-400 dark:!text-slate-500 hover:!text-slate-600 dark:hover:!text-slate-300'
                            )}
                        >
                            {op.label}
                        </Button>
                    ))}
                </div>

                {!isRoot && onDelete && (
                    <Button
                        variant="ghost"
                        size="xs"
                        onClick={onDelete}
                        className="!text-rose-500 hover:!text-rose-700 !text-xs"
                    >
                        {t(
                            'config.uinDetails.condition.removeGroup',
                            'Remove Group'
                        )}
                    </Button>
                )}
            </div>

            {/* Conditions / nested groups */}
            {conditions.map((c, i) => {
                const canDelete = conditions.length > 1
                return isGroup(c) ? (
                    <GroupBlock
                        key={i}
                        path={`${path}.conditions.${i}`}
                        onDelete={
                            canDelete ? () => removeChildAtIndex(i) : undefined
                        }
                        keywords={keywords}
                        comparerOptions={comparerOptions}
                        valuesMap={valuesMap}
                        fetchValues={fetchValues}
                    />
                ) : (
                    <ConditionRow
                        key={i}
                        path={`${path}.conditions.${i}`}
                        keywords={keywords}
                        comparerOptions={comparerOptions}
                        keywordValues={valuesMap[c.attribute] ?? []}
                        onKeywordSelect={fetchValues}
                        onDelete={
                            canDelete ? () => removeChildAtIndex(i) : undefined
                        }
                    />
                )
            })}

            {/* Action buttons */}
            <div className="flex items-center gap-2 pt-1">
                <Button
                    variant="ghost"
                    size="xs"
                    onClick={addCondition}
                    className="!text-slate-500 hover:!text-slate-700 hover:!bg-slate-100 dark:!text-slate-400 dark:hover:!text-slate-300 dark:hover:!bg-slate-800"
                >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    {t(
                        'config.uinDetails.condition.addCondition',
                        'Add Condition'
                    )}
                </Button>

                {isRoot && (
                    <Button
                        variant="ghost"
                        size="xs"
                        onClick={addGroup}
                        className="!text-slate-500 hover:!text-slate-700 hover:!bg-slate-100 dark:!text-slate-400 dark:hover:!text-slate-300 dark:hover:!bg-slate-800"
                    >
                        <FolderPlus className="w-3.5 h-3.5 mr-1" />
                        {t('config.uinDetails.condition.addGroup', 'Add Group')}
                    </Button>
                )}
            </div>
        </div>
    )
}

/* ================= MAIN COMPONENT ================= */

export function ConditionBuilder() {
    const { data: keywords = [] } = useConditionKeywords()
    const { data: comparerOptions = [] } = useComparerTypes()
    const { valuesMap, fetchValues } = useConditionKeywordValues()

    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 p-4">
            <GroupBlock
                path="filterGroup"
                isRoot
                keywords={keywords}
                comparerOptions={comparerOptions}
                valuesMap={valuesMap}
                fetchValues={fetchValues}
            />
        </div>
    )
}
