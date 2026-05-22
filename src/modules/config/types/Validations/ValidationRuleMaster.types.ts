// ============================================================================
// Validation Rule Masters (from GetFieldValueCodeMasters)
// ============================================================================

export interface IValidationRuleMasterOption {
    [key: string]: unknown
}

export interface IValidationRuleMaster {
    mastertypecode: string
    mastertypedescription: string | null
    validoptions: IValidationRuleMasterOption[]
    finalpropertyvalue: string | null
    module: string
    moduleformcode: string
}

export interface IAddNewRuleFormData {
    ruleCode: string
    ruleSettingType: string
    keyword: string
    keywordCaption: string
    comparer: string
    version: string
    saveAsTemplate: boolean
    isEditableByUW?: boolean
}

export interface ISaveNewCustomRuleItem {
    lob: string
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    prodtype: string
    rulecategory: string
    validationruletypename: string
    validationkeywordtype: string
    ruleseq: number
    validationcode: string
    validationkeyword: string
    comparer: string
    productid: number | string | null
    riderid: number | string | null
    companycode: string
    fromversionid: string | null
    toversionid: string | null
    validationkeywordinputoutputtype: string
    isrefferedfrommaster: boolean
    onerror: string
    validationkeywordcaption: string
    templateuid: string | null
    validationruleuid?: string
    isuweditable?: boolean
    metadata?: string
}

export interface IAddNewRulePopupProps {
    isOpen: boolean
    onClose: () => void
    form: import('react-hook-form').UseFormReturn<IAddNewRuleFormData>
    onSubmit: () => void
    isSaving?: boolean
    ruleSetupLabel?: string
    settingTypeOptions: { value: string; label: string }[]
    keywordSelectOptions: { value: string; label: string }[]
    comparerOptions: { value: string; label: string }[]
    versionOptions?: { value: string; label: string }[]
    showSaveAsTemplate?: boolean
}
