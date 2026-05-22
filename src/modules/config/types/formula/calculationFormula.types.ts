/**
 * Calculation Formula Types
 * Types for the tabbed formula list (groups, items, tabs)
 */

export interface ICalculationFormula {
    calculationformulaid: string
    formulakeyword: string
    formulasetup: string
    execsequence: number
    groupseq: number
    datatype: string
    isoutput: boolean
    iseditable: boolean
    isdeleted: boolean
    // Fields needed for edit-mode prefilling
    sumoryearned?: string | null
    outputloop?: number | boolean | null
    dependentarray?: string | null
    groupname?: string | null
    fromeffectivedate?: string | null
    toeffectivedate?: string | null
    fromversionid?: string | null
    toversionid?: string | null
    policystatus?: string | null
    countrycode?: string | null
    statecode?: string | null
    formulatype?: string | null
    rulesetcode?: string | null
    ruleapplicability?: string | null
    metadata?: string | null
    isindividual?: boolean | null
}

export interface IFormulaGroupItem {
    isgroup: boolean
    groupname: number | null
    groupproperties: {
        varieson: unknown[]
        outputloop: number
    }
    formulagroupid: string | null
    calculationformula: ICalculationFormula[]
}

export type FormulaTabKey = 'generic' | 'loop' | 'individual' | 'aggregate'
