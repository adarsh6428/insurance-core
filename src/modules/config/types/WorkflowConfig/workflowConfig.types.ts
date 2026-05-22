// ==========================================
// Workflow Config Types
// ==========================================

// --- Response DTOs (what APIs return) ---

export interface WFProcessTypeMaster {
    id: number
    processtypecode: string
    processtypedescription: string
    regcode: string
    companycode?: string | null
}

export interface WFActionMaster {
    id: number
    lob?: string | null
    sublob?: string | null
    productid?: number | null
    calcstep?: string | null
    transactioncode?: string | null
    processtypecode: string
    actionname: string
    actioncode: string
    actiontype: string
    systemmanual: string
    linkedtoactivity?: string | null
    actioncategory?: string | null
}

export interface WFStateMaster {
    wfstateid: string
    lob?: string | null
    sublob?: string | null
    productid?: number | null
    processtypecode: string
    calcstep?: string | null
    transactioncode?: string | null
    statecode: string
}

export interface WFTransitionMaster {
    transitionid: string
    lob?: string | null
    sublob?: string | null
    productid?: number | null
    calcstep?: string | null
    transactioncode?: string | null
    actioncode: string
    actiontype?: string | null
    actioncategory?: string | null
    fromstate?: string | null
    tostate: string
    additionalconditions?: string | null
    prerules?: Record<string, unknown> | string | null
    postrules?: Record<string, unknown> | string | null
    processtypecode: string
    fromversionid?: number | null
    toversionid?: number | null
    fromeffectivedate?: string | null
    toeffectivedate?: string | null
}

export interface WFTransitionAllowedAction {
    id: number
    transitionid: string
    actioncode: string
    additionalconditions?: string | null
}

export interface WFStateRoleMapping {
    wfstateroleid: number
    wfstateid?: string | null
    rolecode: string
    owner?: string | null
}

export interface WFStateActionMap {
    stateactionid: number
    lob?: string | null
    sublob?: string | null
    productid?: number | null
    calcstep?: string | null
    transactioncode?: string | null
    statecode: string
    actioncode: string
    processtypecode: string
    fromeffectivedate?: string | null
    toeffectivedate?: string | null
}

export interface WFActivityMaster {
    id: number
    lob?: string | null
    sublob?: string | null
    productid?: number | null
    calcstep?: string | null
    transactioncode?: string | null
    activityname: string
    activitycode: string
}

export interface WFTransitionActionActivity {
    id: number
    lob?: string | null
    sublob?: string | null
    productid?: number | null
    calcstep?: string | null
    transactioncode: string
    triggertype: string
    triggervalue: string
    activitycode?: string | null
}

// --- Request DTOs ---

export interface WFBaseRequestParams {
    productid?: number | null
    lob?: string | null
    sublob?: string | null
    transactioncode?: string | null
    calcstep?: string | null
    effectivedate?: string | null
    versionid?: number | null
    companycode?: string | null
}

export interface WFProcessTypeRequest {
    processtypecode?: string | null
    companycode?: string | null
}

export interface WFActionRequest extends WFBaseRequestParams {
    processtypecode?: string | null
    actioncode?: string | null
}

export interface WFStateRequest extends WFBaseRequestParams {
    processtypecode?: string | null
    statecode?: string | null
}

export interface WFTransitionRequest extends WFBaseRequestParams {
    transitionid?: string | null
    actioncode?: string | null
    fromstate?: string | null
    tostate?: string | null
    processtypecode?: string | null
}

export interface WFAllowedActionsRequest {
    transitionid?: string | null
    companycode?: string | null
}

export interface WFRoleMappingRequest {
    wfstateid?: string | null
    companycode?: string | null
}

export interface WFStateActionMapRequest extends WFBaseRequestParams {
    processtypecode?: string | null
    statecode?: string | null
}

export interface WFActivityRequest extends WFBaseRequestParams {
    activitycode?: string | null
}

export interface WFTransitionActivityRequest extends WFBaseRequestParams {
    triggertype?: string | null
    triggervalue?: string | null
}

// --- CRUD Operation ---

export interface WFCrudRequest {
    methodname: string
    req?: unknown
    isreplaceparam?: boolean
    updatedfilterparamsstring?: string
    reqparams?: Record<string, unknown>
}

// --- Generic API Response ---

export interface WFApiResponse<T> {
    statusCode: number
    statusMsg?: string
    response: T
    message: Array<{ key: string; value: string; type?: string }>
}
