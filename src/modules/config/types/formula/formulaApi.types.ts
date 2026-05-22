/**
 * Formula API Types
 * Request/response types for formula API operations
 */

import type { IFormulaGroupItem } from './calculationFormula.types'

// ============================================================================
// GetAllFormula API
// ============================================================================

export interface IGetAllFormulaResponse {
    isformuladefined: boolean
    formulasgroupid: string
    generic: IFormulaGroupItem[]
    loop: IFormulaGroupItem[]
    individual: IFormulaGroupItem[]
    aggregate: IFormulaGroupItem[]
}

export interface IGetAllFormulaParams {
    productid: number | string | null
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    prodtype: string
    riderid: number | string | null
    versionid: string
    fieldsToMatch: string[]
    ignoreNullKeys: string[]
    withrefformula: boolean
    isformuladata: boolean
    formulasgroupid: string | null
}

// ============================================================================
// GetFormulas (legacy list endpoint)
// ============================================================================

export interface IGetFormulasParams {
    productId: number
    version?: number
    groupName?: string
    searchText?: string
}

// ============================================================================
// SaveFormula API
// ============================================================================

/** Single formula item in the formulalist array sent to SaveFormula API */
export interface ISaveFormulaItem {
    calculationformulaid?: string
    iseditable?: boolean
    regcode: string
    productid: number
    riderid: number | string | null
    calcstep: string
    transactioncode: string
    policystatus: string | null
    statecode: string | null
    countrycode: string | null
    formulatype: string
    rulesetcode: string | null
    rulesetycategory: string | null
    formulakeyword: string
    referredruleset: string | null
    formulasetup: string
    formulasdotnet: string | null
    formulasjs: string | null
    execsequence: number
    outputloop: number
    sumoryearned: string | null
    unitornav: string | null
    definedtransactioncode: string | null
    payouttype: string | null
    dependentkeywordids: string | null
    calccategory: string | null
    fromeffectivedate: string
    toeffectivedate: string | null
    addeddate: string
    updateddate: string | null
    addedby: string | null
    updatedby: string | null
    datatype: string
    dependentarray: string | null
    isoutput: boolean
    isdeleted: boolean
    status: string | null
    isindividual: boolean
    ruleapplicability: string | null
    metadata: string | null
    companycode: string
    groupname?: string | number | null
}

/** Top-level payload for SaveFormula API */
export interface ISaveFormulaPayload {
    productid: string
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    companycode: string
    regcode: string
    prodtype: string
    riderid: number | string | null
    versionid: string
    formulasgroupid?: string | null
    fieldsToMatch?: string[]
    ignoreNullKeys?: string[]
    formulalist: ISaveFormulaItem[] | IDeleteFormulaItem[]
    param?: {
        saveRequest: IDeleteFormulaItem[]
        isDeleted: boolean
    }
}

/** Params for saveformulagroup API */
export interface ISaveFormulaGroupParams {
    companycode: string
    productid: number | string | null
    lob: string
    sublob: string
    prodtype: string
    calcstep: string
    transactioncode: string
    formulagroup: Record<string, unknown>
}

/** Response from getformulatemplate with fieldsToMatch */
export interface IFormulaTemplateResponse {
    formulagroupid?: string
    formulasgroupid?: string
    [key: string]: unknown
}

/** Minimal formula item for delete operations */
export interface IDeleteFormulaItem {
    calculationformulaid: string
    isdeleted: boolean
    iseditable: string
}

/** @deprecated Use ISaveFormulaItem instead */
export interface ISaveFormulaData {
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

// ============================================================================
// Formula Keywords (simple lookup)
// ============================================================================

export interface IFormulaKeyword {
    keyword: string
    keywordcaption: string
    datatype: string
    keywordsection?: string
}
