/**
 * Formula Entity Types
 * Core formula and formula group definitions
 */

export interface Formula {
    formulaid: number
    productid: number
    formulakeyword: string
    formulasetup: string
    datatype: 'String' | 'Integer' | 'Decimal' | 'Boolean'
    isoutput: boolean
    sumoryearned: 'Sum' | 'Year-End' | 'Single'
    outputloop: boolean
    dependentarray?: string
    direction: 'Straight' | 'Reverse'
    zeroise: boolean
    groupname: string
    execsequence: number
    fromeffectivedate?: string
    toeffectivedate?: string
    fromversionid?: number
    toversionid?: number
    policystatus?: string
    countrycode?: string
    statecode?: string
    formulatype: boolean
    description?: string
    ruleapplicability?: string
    rulesetcode?: string
    isindividual?: boolean
    metadata?: string
}

export interface FormulaGroup {
    groupname: string
    formulas: Formula[]
}
