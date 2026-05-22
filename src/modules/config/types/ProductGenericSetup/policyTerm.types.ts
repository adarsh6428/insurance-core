export interface IUpsertProductKeywordValuePayload {
    lob: string
    sublob: string
    productid: string | number | null
    transactioncode: string
    companycode: string
    productkeywordvalues: {
        keyword: string
        keyworddisplay: string
        keywordvalue: string
        keywordvalueId: string | null
        isdeleted: boolean
        regcode: string
        addedby: string
    }[]
}

export interface IUpsertProductKeywordPayload {
    productid: string | number | null
    riderid: string | null
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    prodtype: string
    companycode: string
    versionid: string
    productkeywords: IUpsertProductKeywordItem[]
}

export interface IUpsertProductKeywordItem {
    keywordid: string | null
    lob: string
    sublob: string
    productid: string | number | null
    riderid: string | null
    transactioncode: string
    calcstep: string
    keyword: string
    keywordcaption: string
    keywordtype: string
    keyworddatatype: string
    parentkeyword: string | null
    keysequence: number | null
    defaultvalue: string
    ismandatory: boolean
    inputoroutput: string
    reversecalctype: string | null
    addonstype: string | null
    controlgivento: string | null
    seporagg: string | null
    defaultuibehavior: string
    maxrepeatercount: string | null
    keyminvalue: string | null
    keymaxvalue: string | null
    minlength: string | null
    maxlength: string | null
    regex: string | null
    lookupccondition: string | null
    addlcondition: string | null
    addedby: string | null
    updatedby: string | null
    isdeleted: boolean
    regcode: string
    defaultadditionstep: string | null
    fromeffectivedate: string
    toeffectivedate: string | null
    companycode: string
    prodtype: string
    versionid: string
    toversionid: string | null
    fkkeywordgroupid: string
}
