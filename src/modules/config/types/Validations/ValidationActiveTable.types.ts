import type {
    IValidationRuleRaw,
    IValidationRiderGroup,
    IValidationRuleTypeGroup,
} from './ValidationRule.types'

export interface ValidationActiveTableProps {
    activeTab: string
    productRules: IValidationRuleRaw[]
    aggregatorRules: IValidationRuleRaw[]
    riderGroups: IValidationRiderGroup[]
    ruleTypeGroups: IValidationRuleTypeGroup[]
    isLoadingProductRules: boolean
    isLoadingRiders: boolean
    isLoadingAggregator: boolean
    isLoadingRuleTypes: boolean
    onEdit: (rule: IValidationRuleRaw) => void
    onDelete: (rule: IValidationRuleRaw) => void
    onProductRulesReorder?: (items: IValidationRuleRaw[]) => void
    onAggregatorReorder?: (items: IValidationRuleRaw[]) => void
    onRiderReorder?: (riderId: number, items: IValidationRuleRaw[]) => void
    onGroupReorder?: (ruleTypeUid: string, items: IValidationRuleRaw[]) => void
    onAddRiderRule?: (riderId: number) => void
    onAddGroupRule?: (groupName: string) => void
}
