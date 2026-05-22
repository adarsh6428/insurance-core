import { IValidationRuleRaw } from './ValidationRule.types'

export interface AggregatorRiderRuleTableProps {
    data: IValidationRuleRaw[]
    isLoading: boolean
    onEdit: (rule: IValidationRuleRaw) => void
    onDelete: (rule: IValidationRuleRaw) => void
    onReorder?: (items: IValidationRuleRaw[]) => void
}
