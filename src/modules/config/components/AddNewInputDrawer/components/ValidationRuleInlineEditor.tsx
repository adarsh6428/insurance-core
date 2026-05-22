import React, { useState, useEffect, useCallback } from 'react'
import { Plus, Trash2, FolderPlus, Save, Loader2 } from 'lucide-react'
import { clsx } from 'clsx'

import { Button, IconButton } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Input } from '@/components/ui/form-inputs/Input'
import { SearchableSelect } from '@/components/ui/form-inputs/SearchableSelect'
import { Select } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'

import {
    isFilterGroup,
    type IKeywordPropertyOverride,
    type IFilterGroup,
    type IOverrideCondition,
    type IOverrideError,
    type ProductKeyword,
    type ValidationRuleInlineEditorProps,
} from '../../../types'

// ============================================================================
// Condition Row
// ============================================================================

const ConditionRowEditor: React.FC<{
    condition: IOverrideCondition
    onChange: (field: keyof IOverrideCondition, value: string) => void
    onDelete: () => void
    keywordOptions: { value: string; label: string }[]
    operatorOptions: { value: string; label: string }[]
    isKeywordLoading: boolean
    isOperatorLoading: boolean
}> = ({
    condition,
    onChange,
    onDelete,
    keywordOptions,
    operatorOptions,
    isKeywordLoading,
    isOperatorLoading,
}) => {
    const { t } = useTranslation()

    const isBetweenOperator =
        condition.comparer === 'BET' || condition.comparer === 'NOTBET'

    const handleBetweenChange = (part: 'min' | 'max', val: string) => {
        const [currentMin, currentMax] = (condition.values || '-').split('-')
        const newValue =
            part === 'min'
                ? `${val}-${currentMax || ''}`
                : `${currentMin || ''}-${val}`
        onChange('values', newValue)
    }

    const [betweenMin, betweenMax] = isBetweenOperator
        ? (condition.values || '-').split('-')
        : ['', '']

    return (
        <div className="flex items-end gap-2 p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
            <div className="flex-1">
                <SearchableSelect
                    label={t('config.validations.input', 'Input')}
                    size="sm"
                    value={condition.attribute}
                    onChange={(val) => onChange('attribute', val)}
                    options={keywordOptions}
                    placeholder={t(
                        'config.validations.selectKeyword',
                        'Select keyword...'
                    )}
                    isLoading={isKeywordLoading}
                />
            </div>
            <div className="w-36">
                <SearchableSelect
                    label={t('config.validations.operator', 'Operator')}
                    size="sm"
                    value={condition.comparer}
                    onChange={(val) => onChange('comparer', val)}
                    options={operatorOptions}
                    placeholder={t(
                        'config.validations.operatorPlaceholder',
                        'Op...'
                    )}
                    isLoading={isOperatorLoading}
                />
            </div>
            <div className="flex-1">
                {isBetweenOperator ? (
                    <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                            {t('config.validations.value', 'Value')}
                        </label>
                        <div className="flex items-center gap-2">
                            <Input
                                size="sm"
                                value={betweenMin}
                                onChange={(e) =>
                                    handleBetweenChange('min', e.target.value)
                                }
                                placeholder={t('config.validations.min', 'Min')}
                            />
                            <span className="text-slate-400">-</span>
                            <Input
                                size="sm"
                                value={betweenMax}
                                onChange={(e) =>
                                    handleBetweenChange('max', e.target.value)
                                }
                                placeholder={t('config.validations.max', 'Max')}
                            />
                        </div>
                    </div>
                ) : (
                    <Input
                        label={t('config.validations.value', 'Value')}
                        size="sm"
                        value={condition.values}
                        onChange={(e) => onChange('values', e.target.value)}
                        placeholder={t(
                            'config.validations.enterValue',
                            'Enter value'
                        )}
                    />
                )}
            </div>
            <IconButton
                icon={
                    <Trash2 className="w-4 h-4 text-slate-400 hover:text-rose-500 transition-colors" />
                }
                aria-label={t(
                    'config.validations.removeCondition',
                    'Remove condition'
                )}
                variant="ghost"
                size="sm"
                onClick={onDelete}
                className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 mb-0.5"
            />
        </div>
    )
}

// ============================================================================
// Group Block (recursive filter editor)
// ============================================================================

const GroupBlock: React.FC<{
    group: IFilterGroup
    onChange: (newGroup: IFilterGroup) => void
    onDelete?: () => void
    isRoot?: boolean
    keywordOptions: { value: string; label: string }[]
    operatorOptions: { value: string; label: string }[]
    isKeywordLoading: boolean
    isOperatorLoading: boolean
    createEmptyCondition: () => IOverrideCondition
    createEmptyGroup: () => IFilterGroup
    allKeywords: ProductKeyword[]
    fetchKeywordValues: (
        kwName: string
    ) => Promise<{ value: string; label: string }[]>
}> = ({
    group,
    onChange,
    onDelete,
    isRoot = false,
    keywordOptions,
    operatorOptions,
    isKeywordLoading,
    isOperatorLoading,
    createEmptyCondition,
    createEmptyGroup,
    allKeywords,
    fetchKeywordValues,
}) => {
    const { t } = useTranslation()

    const updateChildAtIndex = (
        index: number,
        newChild: IOverrideCondition | IFilterGroup
    ) => {
        const updated = [...group.conditions]
        updated[index] = newChild
        onChange({ ...group, conditions: updated })
    }

    const removeChildAtIndex = (index: number) => {
        onChange({
            ...group,
            conditions: group.conditions.filter((_, x) => x !== index),
        })
    }

    return (
        <div
            className={clsx(
                'space-y-2',
                !isRoot
                    ? 'ml-4 pl-3 border-l-2 border-blue-200 dark:border-blue-800'
                    : ''
            )}
        >
            {/* Logical operator toggle */}
            <div className="flex items-center gap-2">
                <div className="w-24">
                    <Select
                        value={group.logicalOperator}
                        onChange={(val) =>
                            onChange({
                                ...group,
                                logicalOperator: val as 'AND' | 'OR',
                            })
                        }
                        options={[
                            {
                                value: 'AND',
                                label: t('config.validations.and', 'And'),
                            },
                            {
                                value: 'OR',
                                label: t('config.validations.or', 'Or'),
                            },
                        ]}
                        size="sm"
                    />
                </div>
                {!isRoot && onDelete ? (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onDelete}
                        className="text-rose-500 hover:text-rose-600"
                    >
                        {t('config.validations.removeGroup', 'Remove Group')}
                    </Button>
                ) : null}
            </div>

            {/* Conditions */}
            {Array.isArray(group.conditions)
                ? group.conditions.map((c, i) =>
                      isFilterGroup(c) ? (
                          <GroupBlock
                              key={`group-${i}`}
                              group={c}
                              onChange={(g) => updateChildAtIndex(i, g)}
                              onDelete={() => removeChildAtIndex(i)}
                              keywordOptions={keywordOptions}
                              operatorOptions={operatorOptions}
                              isKeywordLoading={isKeywordLoading}
                              isOperatorLoading={isOperatorLoading}
                              createEmptyCondition={createEmptyCondition}
                              createEmptyGroup={createEmptyGroup}
                              allKeywords={allKeywords}
                              fetchKeywordValues={fetchKeywordValues}
                          />
                      ) : (
                          <ConditionRowEditor
                              key={`cond-${i}`}
                              condition={c}
                              keywordOptions={keywordOptions}
                              operatorOptions={operatorOptions}
                              isKeywordLoading={isKeywordLoading}
                              isOperatorLoading={isOperatorLoading}
                              onChange={(field, value) =>
                                  updateChildAtIndex(i, {
                                      ...c,
                                      [field]: value,
                                  })
                              }
                              onDelete={() => removeChildAtIndex(i)}
                          />
                      )
                  )
                : null}

            {/* Action buttons */}
            <div className="flex items-center gap-2 pt-1">
                <Button
                    variant="outline"
                    size="sm"
                    icon={<Plus className="w-3.5 h-3.5" />}
                    onClick={() =>
                        onChange({
                            ...group,
                            conditions: [
                                ...group.conditions,
                                createEmptyCondition(),
                            ],
                        })
                    }
                >
                    {t('config.validations.addCondition', 'Add Condition')}
                </Button>
                {isRoot ? (
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<FolderPlus className="w-3.5 h-3.5" />}
                        onClick={() =>
                            onChange({
                                ...group,
                                conditions: [
                                    ...group.conditions,
                                    createEmptyGroup(),
                                ],
                            })
                        }
                    >
                        {t('config.validations.addGroup', 'Add Group')}
                    </Button>
                ) : null}
            </div>
        </div>
    )
}

// ============================================================================
// Checkbox Properties
// ============================================================================

const CHECKBOX_PROPERTIES = ['isreadonly', 'defaultuibehavior', 'ismandatory']
const RANGE_PROPERTY = 'isbitween'

// ============================================================================
// Inline Editor
// ============================================================================

export const ValidationRuleInlineEditor: React.FC<
    ValidationRuleInlineEditorProps
> = ({
    override,
    filterGroup: initialFilterGroup,
    onCancel,
    onSave,
    propertyOptions,
    operatorOptions,
    keywordOptions,
    isPropertyLoading,
    isOperatorLoading,
    isKeywordLoading,
    onMount,
    createEmptyOverride,
    createEmptyGroup,
    createEmptyCondition,
    collectFlatConditions,
    validateOverride,
    isSaving = false,
    readOnly = false,
    allKeywords,
    fetchKeywordValues,
}) => {
    const { t } = useTranslation()
    const [draft, setDraft] = useState<IKeywordPropertyOverride>(
        createEmptyOverride()
    )
    const [filterGroup, setFilterGroup] =
        useState<IFilterGroup>(createEmptyGroup())
    const [error, setError] = useState<IOverrideError>({})
    const [rangeMin, setRangeMin] = useState('')
    const [rangeMax, setRangeMax] = useState('')

    const isEditMode = !!override

    useEffect(() => {
        onMount()
        if (override) {
            setDraft({ ...override })
            setFilterGroup(initialFilterGroup)
        } else {
            setDraft(createEmptyOverride())
            setFilterGroup(createEmptyGroup())
        }
        setError({})
        setRangeMin('')
        setRangeMax('')
    }, [])

    // Parse range values when property changes
    useEffect(() => {
        if (
            draft.propertyname === RANGE_PROPERTY &&
            draft.propertyvalue.includes('-')
        ) {
            const [min, max] = draft.propertyvalue.split('-')
            setRangeMin(min || '')
            setRangeMax(max || '')
        } else if (draft.propertyname === RANGE_PROPERTY) {
            setRangeMin('')
            setRangeMax('')
        }
    }, [draft.propertyname, draft.propertyvalue])

    const set = <K extends keyof IKeywordPropertyOverride>(
        f: K,
        v: IKeywordPropertyOverride[K]
    ) => setDraft((p) => ({ ...p, [f]: v }))

    const updateFilterGroup = useCallback((g: IFilterGroup) => {
        setFilterGroup(g)
    }, [])

    const handleSave = () => {
        const validConditions = collectFlatConditions(filterGroup).filter(
            (c) => c.attribute && c.attribute.trim() !== ''
        )

        const updatedDraft = { ...draft }
        if (draft.propertyname === RANGE_PROPERTY) {
            updatedDraft.propertyvalue = `${rangeMin}-${rangeMax}`
        }

        const errs = validateOverride({
            ...updatedDraft,
            conditions: validConditions,
        })
        if (Object.keys(errs).length > 0) {
            setError(errs)
            return
        }

        onSave(updatedDraft, filterGroup)
    }

    const handlePropertyChange = (val: string) => {
        const option = propertyOptions.find((o) => o.value === val)
        set('propertyname', val)
        set('displaypropertyname', option?.label || val)

        switch (val) {
            case 'isreadonly':
                set('propertyvalue', 'DISABLE')
                break
            case 'defaultuibehavior':
                set('propertyvalue', 'SHOW')
                break
            case 'ismandatory':
                set('propertyvalue', 'false')
                break
            case RANGE_PROPERTY:
                set('propertyvalue', '')
                setRangeMin('')
                setRangeMax('')
                break
            default:
                set('propertyvalue', '')
        }
    }

    const isCheckboxProperty = CHECKBOX_PROPERTIES.includes(draft.propertyname)
    const isRangeProperty = draft.propertyname === RANGE_PROPERTY

    const renderValueInput = () => {
        if (isCheckboxProperty) {
            return (
                <div className="pt-5">
                    <Checkbox
                        label={
                            draft.propertyname === 'isreadonly'
                                ? t('config.validations.readOnly', 'Read Only')
                                : draft.propertyname === 'defaultuibehavior'
                                  ? t('config.validations.hidden', 'Hidden')
                                  : t(
                                        'config.validations.mandatory',
                                        'Mandatory'
                                    )
                        }
                        size="sm"
                        checked={
                            draft.propertyname === 'isreadonly'
                                ? draft.propertyvalue === 'DISABLE'
                                : draft.propertyname === 'defaultuibehavior'
                                  ? draft.propertyvalue === 'HIDE'
                                  : draft.propertyvalue === 'true'
                        }
                        onChange={(e) => {
                            if (draft.propertyname === 'isreadonly') {
                                set(
                                    'propertyvalue',
                                    e.target.checked ? 'DISABLE' : 'ENABLE'
                                )
                            } else if (
                                draft.propertyname === 'defaultuibehavior'
                            ) {
                                set(
                                    'propertyvalue',
                                    e.target.checked ? 'HIDE' : 'SHOW'
                                )
                            } else {
                                set(
                                    'propertyvalue',
                                    e.target.checked ? 'true' : 'false'
                                )
                            }
                        }}
                    />
                </div>
            )
        }

        if (isRangeProperty) {
            return (
                <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        {t('config.validations.minMax', 'Min - Max')}
                    </label>
                    <div className="flex items-center gap-2">
                        <Input
                            size="sm"
                            value={rangeMin}
                            onChange={(e) => setRangeMin(e.target.value)}
                            placeholder={t('config.validations.min', 'Min')}
                            error={error.propertyvalue}
                        />
                        <span className="text-slate-400">-</span>
                        <Input
                            size="sm"
                            value={rangeMax}
                            onChange={(e) => setRangeMax(e.target.value)}
                            placeholder={t('config.validations.max', 'Max')}
                        />
                    </div>
                </div>
            )
        }

        return (
            <Input
                label={t('config.validations.value', 'Value')}
                size="sm"
                value={draft.propertyvalue}
                onChange={(e) => set('propertyvalue', e.target.value)}
                error={error.propertyvalue}
                placeholder={t('config.validations.enterValue', 'Enter value')}
            />
        )
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                    {isEditMode
                        ? t('config.validations.editRule', 'Edit Rule')
                        : t('config.validations.addNewRule', 'Add New Rule')}
                </p>
                <Button variant="outline" size="sm" onClick={onCancel}>
                    {t('common.cancel', 'Cancel')}
                </Button>
            </div>

            <fieldset disabled={readOnly} className="space-y-4">
                {/* Target row */}
                <div className="space-y-3">
                    <div className="px-3 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {t('config.validations.target', 'Target')}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
                        <div className="sm:col-span-3">
                            <SearchableSelect
                                label={t(
                                    'config.validations.property',
                                    'Property'
                                )}
                                size="sm"
                                value={draft.propertyname}
                                onChange={handlePropertyChange}
                                options={propertyOptions}
                                placeholder={t(
                                    'config.validations.chooseProperty',
                                    'Choose property'
                                )}
                                isLoading={isPropertyLoading}
                                error={error.propertyname}
                                required
                            />
                        </div>
                        <div className="sm:col-span-3">
                            {renderValueInput()}
                        </div>
                        <div className="sm:col-span-4">
                            <Input
                                label={t(
                                    'config.validations.ruleName',
                                    'Rule Name'
                                )}
                                size="sm"
                                value={draft.rulename}
                                onChange={(e) =>
                                    set('rulename', e.target.value)
                                }
                                error={error.rulename}
                                placeholder={t(
                                    'config.validations.ruleNamePlaceholder',
                                    'Descriptive rule name...'
                                )}
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <Input
                                label={t(
                                    'config.validations.priority',
                                    'Priority'
                                )}
                                size="sm"
                                type="number"
                                value={String(draft.priority)}
                                onChange={(e) =>
                                    set('priority', Number(e.target.value))
                                }
                                error={error.priority}
                                placeholder="10"
                            />
                        </div>
                    </div>
                </div>

                {/* Conditions */}
                <div className="space-y-3">
                    <div className="px-3 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {t('config.validations.conditions', 'Conditions')}
                    </div>
                    <GroupBlock
                        group={filterGroup}
                        onChange={updateFilterGroup}
                        isRoot
                        keywordOptions={keywordOptions}
                        operatorOptions={operatorOptions}
                        isKeywordLoading={isKeywordLoading}
                        isOperatorLoading={isOperatorLoading}
                        createEmptyCondition={createEmptyCondition}
                        createEmptyGroup={createEmptyGroup}
                        allKeywords={allKeywords}
                        fetchKeywordValues={fetchKeywordValues}
                    />
                </div>

                {/* Save / Cancel */}
                <div className="flex justify-end gap-3 pt-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onCancel}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        icon={
                            isSaving ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Save className="w-4 h-4" />
                            )
                        }
                        onClick={handleSave}
                        disabled={isSaving || readOnly}
                    >
                        {isSaving
                            ? t('common.saving', 'Saving...')
                            : isEditMode
                              ? t('common.update', 'Update Rule')
                              : t('common.add', 'Add Rule')}
                    </Button>
                </div>
            </fieldset>
        </div>
    )
}
