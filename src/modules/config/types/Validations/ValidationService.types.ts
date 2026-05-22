import { ValidationRuleGroup } from './ValidationGroup.types'
import { ValidationRule } from './ValidationRule.types'

export interface GetValidationRulesParams {
    productId: number | string | null
    version?: number
    searchText?: string
}

export interface ValidationConfig {
    rules: ValidationRule[]
    groups: ValidationRuleGroup[]
}

export interface ISaveValidationRuleTypeParams {
    validationruletypename: string
    description: string
    checkforruleset: boolean
}

export interface ISaveValidationDataItem {
    productid: number | string | null
    riderid: number | string | null
    transactioncode: string | null
    jsonsizeinkb: number
    fkvalidationruleuid: string
    metadata: string
}
