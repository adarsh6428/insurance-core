import { IValidationRuleRaw } from './ValidationRule.types'

export interface ValidationRuleTableProps {
    data: IValidationRuleRaw[]
    isLoading: boolean
    onEdit: (rule: IValidationRuleRaw) => void
    onDelete: (rule: IValidationRuleRaw) => void
    onReorder?: (items: IValidationRuleRaw[]) => void
}
