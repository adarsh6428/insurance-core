import { ValidationRule } from './ValidationRule.types'

export interface ValidationRuleGroup {
    groupid: number
    groupname: string
    rules: ValidationRule[]
}
