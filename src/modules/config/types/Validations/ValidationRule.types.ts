export type RuleType = 'CUSTOM' | 'SINGLE'

export type BoundaryCondition =
    | 'CUSTOM'
    | 'SINGLE'
    | 'Between Range'
    | 'Greater Than'
    | 'Less Than'
    | 'Equal To'

export interface ValidationRule {
    ruleid: number
    productid: number
    rulename: string
    rulecode: string
    ruletype: RuleType
    keyword: string
    conditiontype: BoundaryCondition
    expression?: string
    errormessage: string
    errorcode?: string
    isactive: boolean
    sequence: number
    dependencies?: string[]
}

export interface SaveValidationRuleData {
    rulename: string
    rulecode: string
    ruletype: RuleType
    keyword: string
    conditiontype: BoundaryCondition
    expression?: string
    errormessage: string
    errorcode?: string
    isactive: boolean
    sequence: number
}

export interface ValidationDependency {
    dependencyid?: number
    ruleid: number
    keyword: string
    operator: 'EQ' | 'NEQ' | 'GT' | 'LT' | 'GTE' | 'LTE' | 'BETWEEN' | 'IN'
    value: string
    value2?: string
    logicoperator?: 'AND' | 'OR'
    sequence: number
}

// ============================================================================
// Raw API Response Types (from GetAllValidationConfig)
// ============================================================================

export interface IValidationRuleDependencyRaw {
    validationdependencyuid: string
    dependencykeyword: string
    filterorfetch: string
    singleorrange: string | null
    datatype: string
    comparer: string
    datasource: string
    inputoroutput: string
    prioritysequence: number
    priorityscore: number
    isnullable: boolean
    ismandatory: boolean
}

export interface ICustomInterimRuleRaw {
    custominterimruleuid: string
    interimkeyword: string
    interimrule: string
    datatype: string
    sequence: number
}

export interface IInterimRuleRow {
    custominterimruleuid: string | null
    interimkeyword: string
    interimrule: string
    datatype: string
    sequence: number
}

export interface IValidationRuleRaw {
    validationruleuid: string
    fkvalidationruletypeuid: string
    validationcode: string
    validationkeyword: string
    validationkeywordtype: string
    validationinputoutputtype: string
    comparer: string
    dependency: boolean
    hasdependencyreference: boolean
    valuetype: string | null
    validvalue: string | null
    maxvalidvalue: string | null
    customrule: string | null
    customerrormessage: string
    validationkeywordcaption: string | null
    hasadditionalconditions: boolean
    fromeffectivedate: string
    toeffectivedate: string
    additionalcondition: string | null
    fromversionid: number
    toversionid: number | null
    ruleseq: number
    productid: number
    riderid: number | null
    productname: string | null
    ridername: string | null
    templateuid: string | null
    dependencykeywords: string | null
    onerror: string | null
    addlresponsekeys: string | null
    customerrorcode: string | null
    calcstep: string | null
    filtercondition: string | null
    ruleapplicabilitycheck: string | null
    countrycode: string | null
    statecode: string | null
    hasintervalcondition: boolean
    hasinterimkeys: boolean
    isrefferedfrommaster: boolean
    referredruleuid: string | null
    referreddependencydataruleuid: string | null
    dependentarray: string | null
    fromriderversionid: number | null
    toriderversionid: number | null
    dependencies: IValidationRuleDependencyRaw[]
    custominterimrules: ICustomInterimRuleRaw[]
    metadata: unknown[]
    rulemetadata: Record<string, unknown>
    intervalvalue: string | null
    rulecategory: string
}

export interface IValidationRiderGroup {
    riderid: number
    ridername: string
    rules: IValidationRuleRaw[]
}

export interface IValidationRuleTypeGroup {
    validationruletypeuid: string
    validationruletypename: string
    description: string
    validationrules: IValidationRuleRaw[]
}

// ============================================================================
// Recommended / Standard Rules (from RECOMMENDEDRULES inforequired)
// ============================================================================

export interface IRecommendedRule {
    validationruleuid: string
    validationcode: string
    validationkeyword: string
    validationkeywordtype: string
    comparer: string
    dependency: boolean
    customerrormessage: string
    ruleseq: number
    templateuid: string | null
}

export interface IRecommendedRuleCategory {
    validationcategoryuid: string
    validationcategorycode: string
    validationcategoryname: string
    validationcategorykeyword: string
    validationcategorycomparer: string
    validationcategoryinputoutputtype: string
    rules: IRecommendedRule[]
}

export interface IFlatRecommendedRule extends IRecommendedRule {
    validationcategoryname: string
}

export interface IRecommendedRulesPanelProps {
    isOpen: boolean
    onClose: () => void
    productId: number | string | null
    version: number
    riderId?: number | null
    groupName?: string | null
    activeTab: string
    ruleSetupLabel: string
    onRuleCreated?: (rule: IValidationRuleRaw) => void
}

export interface ISaveTemplateRulesParams {
    ruleuids: string[]
    rulecategory: string
    productid: number | string | null
    riderid: number | string | null
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    versionid: string
    prodtype: string
    companycode: string
}
