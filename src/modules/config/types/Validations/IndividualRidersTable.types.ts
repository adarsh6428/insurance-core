import {
    IValidationRiderGroup,
    IValidationRuleRaw,
} from './ValidationRule.types'

export interface IndividualRidersTableProps {
    data: IValidationRiderGroup[]
    isLoading: boolean
    searchTerm?: string
    onEdit: (rule: IValidationRuleRaw) => void
    onDelete: (rule: IValidationRuleRaw) => void
    onReorder?: (riderId: number, items: IValidationRuleRaw[]) => void
    onAddRule?: (riderId: number) => void
}

export interface IRiderAccordionHeaderProps {
    rider: { riderid: number; ridername: string; rules: IValidationRuleRaw[] }
    onAddRule?: (riderId: number) => void
}
