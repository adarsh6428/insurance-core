import { useTranslation } from '@/context/LanguageContext'

import type { ValidationActiveTableProps } from '../../../types'

import { IndividualRidersTable } from './IndividualRidersTable'
import { ValidationRuleGroupTable } from './ValidationRuleGroupTable'
import { ValidationRuleTable } from './ValidationRuleTable'

export function ValidationActiveTable({
    activeTab,
    productRules,
    aggregatorRules,
    riderGroups,
    ruleTypeGroups,
    isLoadingProductRules,
    isLoadingRiders,
    isLoadingAggregator,
    isLoadingRuleTypes,
    onEdit,
    onDelete,
    onProductRulesReorder,
    onAggregatorReorder,
    onRiderReorder,
    onGroupReorder,
    onAddRiderRule,
    onAddGroupRule,
}: ValidationActiveTableProps) {
    const { t } = useTranslation()

    switch (activeTab) {
        case 'individual-riders':
            return (
                <IndividualRidersTable
                    data={riderGroups}
                    isLoading={isLoadingRiders}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onReorder={onRiderReorder}
                    onAddRule={onAddRiderRule}
                />
            )
        case 'aggregator-rider-rule':
            return (
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    <ValidationRuleTable
                        data={aggregatorRules}
                        isLoading={isLoadingAggregator}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onReorder={onAggregatorReorder}
                        emptyMessage={t(
                            'config.validations.noAggregatorRules',
                            'No aggregator rider rules found'
                        )}
                    />
                </div>
            )
        case 'validation-rule-group':
            return (
                <ValidationRuleGroupTable
                    data={ruleTypeGroups}
                    isLoading={isLoadingRuleTypes}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onReorder={onGroupReorder}
                    onAddRule={onAddGroupRule}
                />
            )
        case 'product-rules':
        default:
            return (
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    <ValidationRuleTable
                        data={productRules}
                        isLoading={isLoadingProductRules}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onReorder={onProductRulesReorder}
                    />
                </div>
            )
    }
}
