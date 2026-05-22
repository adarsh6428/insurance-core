import {
    IValidationRuleTypeGroup,
    IValidationRuleRaw,
} from './ValidationRule.types'

export interface ValidationRuleGroupTableProps {
    data: IValidationRuleTypeGroup[]
    isLoading: boolean
    searchTerm?: string
    onEdit: (rule: IValidationRuleRaw) => void
    onDelete: (rule: IValidationRuleRaw) => void
    onReorder?: (ruleTypeUid: string, items: IValidationRuleRaw[]) => void
    onAddRule?: (groupName: string) => void
}

export interface IGroupAccordionHeaderProps {
    group: IValidationRuleTypeGroup
    onAddRule?: (groupName: string) => void
}

export interface IAddRuleGroupPopupProps {
    isOpen: boolean
    onClose: () => void
}
