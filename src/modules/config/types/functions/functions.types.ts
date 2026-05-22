/**
 * Functions Types
 * TypeScript interfaces for function configuration
 */

// LOB Data Types - only what we need
export interface LobOption {
    keyworddisplay: string
    keywordvalue: string
    metadata?: string
}

export interface DropdownOption {
    label: string
    value: string
}

export interface LobApiResponse {
    response: {
        fieldvaluecoderesponse: Array<{
            validoptions: LobOption[]
        }>
    }
}

export interface IFunctionItem {
    rownum: number
    id: number
    servicecode: string
    regcode: string
    lob: string
    sublob: string
    transactioncode: string
    productid: number
    riderid: unknown
    filterdataquery: unknown
    functionclasscode: unknown
    companycode: string
    functionname: string
}

export interface IFunctionsApiResponse {
    Item1: {
        datatableresponse: IFunctionItem[]
        status: string
        message: unknown[]
    }
    Item2: unknown[]
    Item3: number
}

export interface IFunctionsRequest {
    req: {
        tablename: string
        conditions: string
        filterparam: Record<string, unknown>
        databasename: string
    }
    methodname: string
    param: {
        servicecode: string
        conditions: string
    }
    skipCompanyCode?: boolean
    skipAppCode?: boolean
}

// Function Settings Panel Types
export interface FunctionSettingsPanelProps {
    isOpen: boolean
    onClose: () => void
    functionData: IFunctionItem | null
}

export interface SettingsFormData {
    dataformat: string
    code: string
}

// Function Settings Request Data Type
export interface FunctionSettingsRequestData {
    servicecode?: string
    functionclasscode?: string | null
    functionname?: string
    id?: number
    lob?: string | null
    sublob?: string | null
    transactioncode?: string | null
    productid?: number | null
}

// Functions Edit Modal Types
export interface IFunctionsEditModalProps {
    isOpen: boolean
    onClose: () => void
    functionData?: IFunctionItem | null
    mode: 'create' | 'edit'
}
