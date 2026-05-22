import { IValidationRuleRaw } from './ValidationRule.types'

export interface ValidationRuleEditorProps {
    productId: number | string | null
    rule: IValidationRuleRaw | null
    onClose: () => void
}

export type TabId = 'basic' | 'expression' | 'dependencies'
