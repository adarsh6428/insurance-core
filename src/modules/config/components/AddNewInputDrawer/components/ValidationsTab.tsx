import React from 'react'
import { Plus, Loader2, Edit2, Trash2 } from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import {
    isFilterGroup,
    type IKeywordPropertyOverride,
    type IFilterGroup,
    type IOverrideCondition,
    type ValidationsTabProps,
} from '../../../types'
import { useValidationsTab } from '../hooks/useValidationsTab'
import { ValidationRuleInlineEditor } from './ValidationRuleInlineEditor'

// ============================================================================
// Sub-components
// ============================================================================

const ConditionChip: React.FC<{
    condition: IOverrideCondition
    opSymbols: Record<string, string>
}> = ({ condition, opSymbols }) => (
    <span className="inline-flex items-center gap-1 text-xs">
        <span className="font-medium text-blue-700 dark:text-blue-400">
            {condition.attribute}
        </span>
        <span className="text-slate-500 dark:text-slate-400">
            {opSymbols[condition.comparer] ?? condition.comparer}
        </span>
        <span className="font-medium text-emerald-700 dark:text-emerald-400">
            {condition.values}
        </span>
    </span>
)

const GroupConditions: React.FC<{
    group: IFilterGroup
    opSymbols: Record<string, string>
    isNested?: boolean
}> = ({ group, opSymbols, isNested = false }) => {
    const validItems = group.conditions.filter((item) =>
        isFilterGroup(item)
            ? item.conditions.length > 0
            : !!(item as IOverrideCondition).attribute
    )

    if (!validItems.length) return null

    const content = validItems.map((item, i) => (
        <React.Fragment key={i}>
            {i > 0 ? (
                <span className="text-orange-500 dark:text-orange-400 font-medium mx-1">
                    {group.logicalOperator}
                </span>
            ) : null}
            {isFilterGroup(item) ? (
                <GroupConditions group={item} opSymbols={opSymbols} isNested />
            ) : (
                <ConditionChip
                    condition={item as IOverrideCondition}
                    opSymbols={opSymbols}
                />
            )}
        </React.Fragment>
    ))

    if (isNested) {
        return (
            <span className="inline-flex flex-wrap items-center gap-1 px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700/50 rounded border border-slate-200 dark:border-slate-600">
                <span className="text-slate-400 dark:text-slate-500">(</span>
                {content}
                <span className="text-slate-400 dark:text-slate-500">)</span>
            </span>
        )
    }

    return <>{content}</>
}

const ConditionsDisplay: React.FC<{
    filterGroup: IFilterGroup
    opSymbols: Record<string, string>
}> = ({ filterGroup, opSymbols }) => {
    const hasContent = filterGroup.conditions.some((item) =>
        isFilterGroup(item)
            ? item.conditions.length > 0
            : !!(item as IOverrideCondition).attribute
    )

    if (!hasContent) return null

    return (
        <div className="flex flex-wrap items-center gap-1 text-xs">
            <span className="font-semibold text-slate-500 dark:text-slate-400 mr-1">
                IF
            </span>
            <GroupConditions group={filterGroup} opSymbols={opSymbols} />
        </div>
    )
}

const ThenDisplay: React.FC<{
    keyword: string
    prop: string
    value: string
}> = ({ keyword, prop, value }) => (
    <div className="flex items-center gap-1 text-xs mt-1">
        <span className="font-semibold text-slate-500 dark:text-slate-400 mr-1">
            THEN
        </span>
        <span className="font-medium text-purple-700 dark:text-purple-400">
            {keyword}
        </span>
        <span className="text-slate-400">.</span>
        <span className="text-slate-600 dark:text-slate-300">{prop}</span>
        <span className="text-slate-400">=</span>
        <span className="font-medium text-emerald-700 dark:text-emerald-400">
            {value}
        </span>
    </div>
)

const RuleCard: React.FC<{
    override: IKeywordPropertyOverride
    filterGroup?: IFilterGroup
    opSymbols: Record<string, string>
    onEdit: () => void
    onDelete: () => void
    readOnly?: boolean
}> = ({
    override,
    filterGroup,
    opSymbols,
    onEdit,
    onDelete,
    readOnly = false,
}) => {
    const { t } = useTranslation()

    return (
        <div className="flex items-start gap-2 p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                        {override.rulename ||
                            t('config.validations.unnamedRule', 'Unnamed Rule')}
                    </span>
                    <Badge variant="default" size="sm">
                        P{override.priority}
                    </Badge>
                    <Badge variant="outline" size="sm">
                        {override.conditionlogic}
                    </Badge>
                </div>

                {filterGroup ? (
                    <ConditionsDisplay
                        filterGroup={filterGroup}
                        opSymbols={opSymbols}
                    />
                ) : null}

                <ThenDisplay
                    keyword={override.keyword}
                    prop={override.displaypropertyname || override.propertyname}
                    value={override.propertyvalue}
                />
            </div>

            {readOnly ? null : (
                <div className="flex items-center gap-1">
                    <IconButton
                        icon={<Edit2 className="w-4 h-4" />}
                        aria-label={t(
                            'config.validations.editRule',
                            'Edit rule'
                        )}
                        variant="ghost"
                        size="sm"
                        onClick={onEdit}
                    />
                    <IconButton
                        icon={<Trash2 className="w-4 h-4" />}
                        aria-label={t(
                            'config.validations.deleteRule',
                            'Delete rule'
                        )}
                        variant="ghost"
                        size="sm"
                        className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                        onClick={onDelete}
                    />
                </div>
            )}
        </div>
    )
}

// ============================================================================
// Main Component
// ============================================================================

export const ValidationsTab: React.FC<ValidationsTabProps> = ({
    apiFilter,
    keyword,
    isLobFlow = false,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const logic = useValidationsTab({
        apiFilter,
        keyword,
        isLobFlow,
    })

    // When editing/adding, show inline editor instead of the list
    if (logic.modalOpen) {
        return (
            <ValidationRuleInlineEditor
                override={
                    logic.editIdx !== null
                        ? logic.overrides[logic.editIdx]
                        : null
                }
                filterGroup={
                    logic.editIdx !== null
                        ? (logic.filterMap[
                              logic.overrides[logic.editIdx]?.keywordoverrideid
                          ] ?? logic.createEmptyGroup())
                        : logic.createEmptyGroup()
                }
                onCancel={logic.closeModal}
                onSave={logic.handleModalSave}
                propertyOptions={logic.propertyOptions}
                operatorOptions={logic.operatorOptions}
                keywordOptions={logic.keywordOptions}
                isPropertyLoading={logic.isPropertyLoading}
                isOperatorLoading={logic.isOperatorLoading}
                isKeywordLoading={logic.isKeywordLoading}
                onMount={logic.fetchDropdownOptions}
                createEmptyOverride={logic.createEmptyOverride}
                createEmptyGroup={logic.createEmptyGroup}
                createEmptyCondition={logic.createEmptyCondition}
                collectFlatConditions={logic.collectFlatConditions}
                validateOverride={logic.validateOverride}
                isSaving={logic.isSaving}
                allKeywords={logic.allKeywords}
                fetchKeywordValues={logic.fetchKeywordValues}
                readOnly={readOnly}
            />
        )
    }

    return (
        <div className="space-y-4">
            {/* Action Bar */}
            <div className="flex items-center justify-between">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                    {t(
                        'config.validations.desc',
                        'Configure conditional property override rules for this keyword.'
                    )}
                </p>
                {readOnly ? null : (
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Plus className="w-4 h-4" />}
                        onClick={() => logic.openModal(null)}
                    >
                        {t('config.validations.addRule', 'Add Rule')}
                    </Button>
                )}
            </div>

            {/* Loading state */}
            {logic.isLoading ? (
                <div className="flex items-center justify-center py-10">
                    <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
                </div>
            ) : logic.keywordGroups.length === 0 ? (
                /* Empty state */
                <div className="text-center py-10 text-sm text-gray-500 dark:text-slate-400">
                    {t(
                        'config.validations.empty',
                        'No override rules configured yet. Click "Add Rule" to start.'
                    )}
                </div>
            ) : (
                /* Rules list grouped by keyword > property */
                <div className="space-y-3">
                    {logic.keywordGroups.map((kwGroup) => (
                        <div key={kwGroup.keyword} className="space-y-2">
                            <div className="flex items-center gap-2 px-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                                <span className="uppercase tracking-wider">
                                    {kwGroup.keyword}
                                </span>
                                <span>
                                    {kwGroup.ruleCount}{' '}
                                    {kwGroup.ruleCount === 1
                                        ? t('config.validations.rule', 'rule')
                                        : t(
                                              'config.validations.rules',
                                              'rules'
                                          )}
                                </span>
                            </div>

                            {kwGroup.propertyGroups.map((propGroup) => (
                                <div
                                    key={propGroup.propertyname}
                                    className="space-y-1.5"
                                >
                                    <div className="flex items-center gap-2 pl-3">
                                        <Badge variant="outline" size="sm">
                                            {propGroup.propertyname?.toUpperCase()}
                                        </Badge>
                                        <span className="text-xs text-slate-400">
                                            {propGroup.rules.length}{' '}
                                            {propGroup.rules.length === 1
                                                ? t(
                                                      'config.validations.rule',
                                                      'rule'
                                                  )
                                                : t(
                                                      'config.validations.rules',
                                                      'rules'
                                                  )}
                                        </span>
                                    </div>
                                    {propGroup.rules.map(
                                        ({ override, originalIdx }) => (
                                            <RuleCard
                                                key={override.keywordoverrideid}
                                                override={override}
                                                filterGroup={
                                                    logic.filterMap[
                                                        override
                                                            .keywordoverrideid
                                                    ]
                                                }
                                                opSymbols={logic.OP_SYMBOLS}
                                                onEdit={() =>
                                                    logic.openModal(originalIdx)
                                                }
                                                onDelete={() =>
                                                    logic.handleDelete(
                                                        originalIdx
                                                    )
                                                }
                                                readOnly={readOnly}
                                            />
                                        )
                                    )}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
