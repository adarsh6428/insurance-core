export interface EngagementFilterParams {
    regcode: string | null
}

export interface EngagementInfoRequired {
    ENGAGEMENTDETAILS: string
}

export interface EngagementRequestPayload {
    filterparam: EngagementFilterParams
    inforequired: EngagementInfoRequired
    companycode: string
}

export interface Insurer extends Record<string, unknown> {
    companyId: number
    insurerName: string
    insurerCode: string
}

export interface EngagementResponse {
    success: boolean
    data?: {
        insurers?: Insurer[]
        // Add other engagement details as needed
    }
    message?: string
}

export interface CompanyMasterRequestPayload {
    appliedbyregcode: string
    templatelist: {
        LICENSECOMPANYLOB: string
    }
    skipCompanyCode?: boolean
    skipAppCode?: boolean
}

export interface CompanyMasterResponse {
    statusCode: number
    statusMsg: string
    response: Array<{
        templatecompanyaccessuuid: string
        templateuid: string
        companycode: string
        metadata: Record<string, string>
        addedby: string
        updatedby: string | null
        addeddate: string
        updateddate: string | null
        appcode: string
        isdeleted: boolean
        regcode: string
        templatelobmoduleaccess: Record<string, string>
        templateu: Record<string, string>
    }>
    message: string[]
}

export interface GetCompanyMasterRequestPayload {
    filterparam: Record<string, string>
    inforequired: {
        INSURERDETAILS: string
    }
    companycode: string
}

export interface GetCompanyMasterResponse {
    statusCode: number
    statusMsg: string
    response?: Record<string, string>[]
    message?: string[]
}

export interface UserTemplateDetailsRequest {
    appcode: string
    regcode: string
    sourcefilter: string
}

export interface ThemeDetails {
    color: {
        body: string
        info: string
        text: string
        error: string
        common: Record<string, string>
        primary: string
        success: string
        warning: string
        secondary: string
    }
    fontsizes?: Record<string, string>
    fontfamily?: Record<string, string>
}

export interface UserTemplateDetailsData {
    regcode: string
    registeredusername: string
    appcode: string
    applicationname: string
    layoutconfig: {
        layoutcode: string
        layoutfilepath: string
        layoutdetails: Record<string, unknown>
    }
    themeconfig: {
        themecode: string | null
        themedetails: ThemeDetails | null
    }
    otherdetails: Record<string, unknown>
    loader: Record<string, unknown>
    moduleformfieldapiactionmasterlist: unknown[]
    status: string | null
    message: string[]
}

export interface UserTemplateDetailsResponse {
    statusCode: number
    statusMsg: string
    response: UserTemplateDetailsData
    message?: string[]
}
