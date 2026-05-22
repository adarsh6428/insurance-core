import { Layers, Plus } from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DraggableTable } from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'

import { RuleGroupAccordion } from '../../../components/RuleGroupAccordion'
import {
    useValidationRuleColumns,
    useValidationExpandedRow,
    VALIDATION_TABLE_PAGINATION,
} from '../../../hooks/Validation/useValidationRuleColumns'
import type {
    IValidationRuleRaw,
    IValidationRuleTypeGroup,
    ValidationRuleGroupTableProps,
    IGroupAccordionHeaderProps,
} from '../../../types'

export function ValidationRuleGroupTable({
    data,
    isLoading,
    onEdit,
    onDelete,
    onAddRule,
}: ValidationRuleGroupTableProps) {
    const { t } = useTranslation()
    const columns = useValidationRuleColumns(onEdit, onDelete)
    const renderExpandedRow = useValidationExpandedRow()

    return (
        <RuleGroupAccordion<IValidationRuleTypeGroup>
            data={data}
            isLoading={isLoading}
            keyExtractor={(g) => g.validationruletypeuid}
            emptyMessageKey="config.validations.noGroups"
            emptyMessageDefault={t(
                'config.validations.noGroups',
                'No validation rule groups found'
            )}
            renderHeader={(group) => (
                <GroupAccordionHeader group={group} onAddRule={onAddRule} />
            )}
            renderContent={(group) =>
                group.validationrules.length > 0 ? (
                    <div className="p-4">
                        <DraggableTable<IValidationRuleRaw>
                            data={group.validationrules}
                            columns={columns}
                            keyExtractor={(item) =>
                                `${item.validationruleuid}_${item.ruleseq}`
                            }
                            loading={false}
                            emptyMessage=""
                            config={{
                                enablePagination: true,
                                enableSort: true,
                                enableSearch: true,
                                enableExpandableRows: true,
                            }}
                            pagination={VALIDATION_TABLE_PAGINATION}
                            renderExpandedRow={renderExpandedRow}
                            stickyHeader
                        />
                    </div>
                ) : (
                    <div className="flex items-center justify-center py-8 text-slate-400 dark:text-slate-500 text-sm">
                        {t(
                            'config.validations.noRulesForGroup',
                            'No validation rules in this group'
                        )}
                    </div>
                )
            }
        />
    )
}

function GroupAccordionHeader({
    group,
    onAddRule,
}: IGroupAccordionHeaderProps) {
    const { t } = useTranslation()

    return (
        <div className="flex items-center gap-3 w-full">
            <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary-50 dark:bg-slate-800 ring-1 ring-primary-100 dark:ring-slate-700 shrink-0">
                <Layers className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="flex flex-col min-w-0">
                <span className="font-semibold text-sm text-slate-800 dark:text-slate-100 truncate">
                    {group.validationruletypename}
                </span>
                {group?.description ? (
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {group?.description}
                    </span>
                ) : null}
            </div>
            <Badge
                variant={group?.validationrules.length > 0 ? 'info' : 'default'}
                className="ml-auto shrink-0"
            >
                {group?.validationrules.length}{' '}
                {t('config.validations.rulesCount', 'rules')}
            </Badge>
            {onAddRule ? (
                <Button
                    variant="ghost"
                    size="xs"
                    icon={<Plus className="w-3.5 h-3.5" />}
                    className="py-1.5! gap-1.5! rounded-lg! font-medium text-primary-600! dark:text-primary-400! bg-primary-50! dark:bg-primary-900/20! hover:bg-primary-100! dark:hover:bg-primary-900/40! shrink-0"
                    onClick={(e) => {
                        e.stopPropagation()
                        onAddRule(group.validationruletypename)
                    }}
                >
                    {t('config.validations.addNewRule.title', 'Add New Rule')}
                </Button>
            ) : null}
        </div>
    )
}
