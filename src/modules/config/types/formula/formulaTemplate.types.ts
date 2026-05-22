/**
 * Formula Template Types
 * Types for formula template selection and template-based formula management
 */

/** Simple template type used by keyword lookups */
export interface IFormulaTemplate {
    templateid: number
    templatename: string
    templatecode: string
    formula: string
    datatype: string
    description?: string
}

/** Response item from GetFormulaTemplate API (template selection panel) */
export interface IFormulaTemplateItem {
    formulasgroupid: string
    totalrules: number
    lob: string | null
    sublob: string | null
    productid: number | null
    riderid: number | null
    transactioncode: string | null
    calcstep: string | null
    policystatus: string | null
    statecode: string | null
    countrycode: string | null
    isformuladefined: boolean
    includeformulagroupid: string | null
    referredformulasgroupid: string | null
    addedby: string | null
    updatedby: string | null
    addeddate: string | null
    updateddate: string | null
    companycode: string | null
    fromversionid: number | null
    toversionid: number | null
    isdeleted: boolean
    regcode: string | null
    fromriderversionid: number
    toriderversionid: number | null
    calculationformula: unknown[]
}

/** Response item from GetAllFormula API when fetching by formulasgroupid */
export interface ITemplateFormulaItem {
    calculationformulaid: string
    formulakeyword: string
    formulasetup: string
    formulasdotnet: string | null
    execsequence: number
    datatype: string
    isoutput: boolean
    isdeleted: boolean
    iseditable: boolean
    formulatype: string
    rulesetcode: string | null
    sumoryearned: string | null
    outputloop: number
    dependentarray: string | null
    policystatus: string | null
    statecode: string | null
    countrycode: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    groupseq: number
    lob: string | null
    sublob: string | null
}
