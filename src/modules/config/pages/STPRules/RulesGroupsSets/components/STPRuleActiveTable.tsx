import type { STPRuleActiveTableProps } from '../../../../types/STPRules/stpRuleDetail.types'

import { STPRuleGroupAccordion } from './STPRuleGroupAccordion'
import { STPRuleSetAccordion } from './STPRuleSetAccordion'
import { STPRuleTable } from './STPRuleTable'

export function STPRuleActiveTable({
    activeTab,
    allRules,
    ruleGroups,
    ruleSets,
    isLoadingRules,
    isLoadingGroups,
    isLoadingSets,
    onEdit,
    onDelete,
    onRulesReorder,
    onAddGroupRule,
    onEditGroup,
    onDeleteGroup,
    onAddSetGroup,
    onEditSet,
    onDeleteSet,
}: STPRuleActiveTableProps) {
    switch (activeTab) {
        case 'rule-groups':
            return (
                <STPRuleGroupAccordion
                    data={ruleGroups}
                    isLoading={isLoadingGroups}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onAddGroupRule={onAddGroupRule}
                    onEditGroup={onEditGroup}
                    onDeleteGroup={onDeleteGroup}
                />
            )

        case 'rule-sets':
            return (
                <STPRuleSetAccordion
                    data={ruleSets}
                    isLoading={isLoadingSets}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onAddGroupRule={onAddGroupRule}
                    onEditGroup={onEditGroup}
                    onDeleteGroup={onDeleteGroup}
                    onAddSetGroup={onAddSetGroup}
                    onEditSet={onEditSet}
                    onDeleteSet={onDeleteSet}
                />
            )

        case 'all-rules':
        default:
            return (
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    <STPRuleTable
                        data={allRules}
                        isLoading={isLoadingRules}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onReorder={onRulesReorder}
                        enableSequenceInput={true}
                    />
                </div>
            )
    }
}
