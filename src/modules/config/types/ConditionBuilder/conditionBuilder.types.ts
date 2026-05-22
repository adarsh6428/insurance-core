/**
 * Condition Builder Types (shared across UIN, Product Code Map, etc.)
 */

export interface ICondition {
    attribute: string
    comparer: string
    values: string
}

export interface IFilterGroup {
    logicalOperator: 'AND' | 'OR'
    conditions: (ICondition | IFilterGroup)[]
}

export interface ISelectOption {
    value: string
    label: string
}
