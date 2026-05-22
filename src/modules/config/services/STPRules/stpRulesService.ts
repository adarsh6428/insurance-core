/**
 * STP Rules Service
 * API service for fetching Rules/Groups Sets data
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { getUser } from '@/store/authStore'

import type { ApiResponse } from '../../types'
import type { IValidationRuleRaw } from '../../types/Validations/ValidationRule.types'
import type {
    ISTPRuleGroup,
    ISTPRuleSet,
    ISTPMappingRuleSet,
} from '../../types/STPRules/stpRuleDetail.types'
import type {
    IMedicalDetailsResponse,
    IMedicalParameterSet,
    IMedicalGrid,
    ISaveMedicalSetPayload,
    ISaveMedicalGridPayload,
    IMedicalDependencyParam,
    IMedicalGridHeader,
} from '../../types/STPRules/medicalGrid.types'
import type {
    IValidationRuleMaster,
    ISaveNewCustomRuleItem,
} from '../../types/Validations/ValidationRuleMaster.types'
import type { ITemplateMasterItem } from '../../types/Source/source.types'
import type { IKeywordValueItem } from '../../types/UW/uwRates.types'
import { toast } from '@nvest-solutions/common-react-components'

// ============================================================================
// API Functions
// ============================================================================

export async function fetchRulesGroupsSets(): Promise<IKeywordValueItem[]> {
    const response = await apiClient.post<ApiResponse<IKeywordValueItem[]>>(
        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
        {
            isfilterbybaseinput: false,
            keywordnames: ['LOB'],
            param: {
                keywordname: 'LOB',
            },
        }
    )
    return response.data.response || []
}

export async function getRuleGroupMasters(): Promise<IKeywordValueItem[]> {
    const response = await apiClient.post<ApiResponse<IKeywordValueItem[]>>(
        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
        {
            isfilterbybaseinput: false,
            keywordnames: ['RULEGROUPFAILTYPE', 'RULEVALIDATIONSTATUS'],
            param: {
                keywordnames: ['RULEGROUPFAILTYPE', 'RULEVALIDATIONSTATUS'],
            },
        }
    )
    return response.data.response || []
}

export async function getSTPRules(lob: string): Promise<IValidationRuleRaw[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ validationrules: IValidationRuleRaw[] }>
    >(API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_ALL_CONFIG, {
        filterparam: {
            rulecategory: 'CUSTOM',
            validationruletypename: 'STP',
            templateuid: null,
        },
        inforequired: { VALIDATIONRULE: '' },
        companycode: config.companycode,
        productid: null,
        riderid: null,
        lob: lob || null,
        sublob: null,
        transactioncode: null,
        calcstep: null,
        prodtype: null,
        versionid: null,
        effectivedate: null,
        regcode: config.regcode || config.companycode,
    })

    return response.data.response?.validationrules || []
}

// ============================================================================
// Rule Groups (VALIDATIONGROUPRULE)
// ============================================================================

export async function getSTPRuleGroups(lob: string): Promise<ISTPRuleGroup[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ validationrulesbygroup: ISTPRuleGroup[] }>
    >(API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_ALL_CONFIG, {
        filterparam: {},
        inforequired: { VALIDATIONGROUPRULE: '' },
        companycode: config.companycode,
        lob: lob || null,
    })

    return response.data.response?.validationrulesbygroup || []
}

// ============================================================================
// Rule Sets (VALIDATIONRULESET)
// ============================================================================

export async function getSTPRuleSets(lob: string): Promise<ISTPRuleSet[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ validationgroupbyset: ISTPRuleSet[] }>
    >(API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_ALL_CONFIG, {
        filterparam: {},
        inforequired: { VALIDATIONRULESET: '' },
        companycode: config.companycode,
        lob: lob || null,
    })

    return response.data.response?.validationgroupbyset || []
}

export async function createSTPRuleSet(params: {
    rulesetcode: string
    description: string
    lob: string
    sublob: string | null
    rulesettype: string | null
}): Promise<unknown> {
    const config = getSelectedConfig()
    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
        {
            req: {
                tablename: 'validationruleset',
                columndata: [
                    {
                        rulesetcode: params.rulesetcode,
                        description: params.description,
                        lob: params.lob || null,
                        sublob: params.sublob || null,
                        rulesettype: params.rulesettype || null,
                        companycode: config.companycode,
                    },
                ],
                databasename: 'productconfig',
            },
            methodname: 'AddData',
            param: {
                servicecode: 'PRODUCTCONFIG',
            },
        }
    )

    const data = response.data as unknown as Record<string, unknown>
    const item1 = data?.Item1 as {
        status?: string
        message?: Array<{ key?: string; value?: string; type?: string }>
    } | null

    if (item1?.status === 'Fail') {
        const errorMsg =
            item1.message
                ?.map((m) => m.value)
                .filter(Boolean)
                .join(', ') || 'Failed to create rule set'
        toast.error(errorMsg)
    }

    return data
}

export async function updateSTPRuleSet(params: {
    validationrulesetuid: string
    rulesetcode: string
    description: string
    lob: string
    sublob: string | null
    rulesettype: string | null
}): Promise<unknown> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
        {
            req: {
                records: [
                    {
                        condition: `validationrulesetuid = '${params.validationrulesetuid}'`,
                        columndata: {
                            rulesetcode: params.rulesetcode,
                            description: params.description,
                            lob: params.lob || null,
                            sublob: params.sublob || null,
                            rulesettype: params.rulesettype || null,
                            companycode: config.companycode,
                        },
                    },
                ],
                tablename: 'validationruleset',
                databasename: 'productconfig',
            },
            methodname: 'EditData',
            param: {
                servicecode: 'PRODUCTCONFIG',
            },
        }
    )

    const data = response.data as unknown as Record<string, unknown>
    const item1 = data?.Item1 as {
        status?: string
        message?: Array<{ key?: string; value?: string; type?: string }>
    } | null

    if (item1?.status === 'Fail') {
        const errorMsg =
            item1.message
                ?.map((m) => m.value)
                .filter(Boolean)
                .join(', ') || 'Failed to update rule set'
        toast.error(errorMsg)
    }

    return data
}

export async function deleteSTPRuleSet(
    validationrulesetuid: string
): Promise<unknown> {
    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
        {
            req: {
                tablename: 'validationruleset',
                conditions: `validationrulesetuid = '${validationrulesetuid}'`,
                databasename: 'productconfig',
            },
            methodname: 'DeleteData',
            param: {
                servicecode: 'PRODUCTCONFIG',
            },
        }
    )

    const data = response.data as unknown as Record<string, unknown>
    const item1 = data?.Item1 as {
        status?: string
        message?: Array<{ key?: string; value?: string; type?: string }>
    } | null

    if (item1?.status === 'Fail') {
        const errorMsg =
            item1.message
                ?.map((m) => m.value)
                .filter(Boolean)
                .join(', ') || 'Failed to delete rule set'
        toast.error(errorMsg)
    }

    return data
}

export async function deleteGroupSetMapping(
    validationrulesetuid: string
): Promise<unknown> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
        {
            req: {
                tablename: 'validationgroupsetmapping',
                conditions: `validaitonrulesetuid = '${validationrulesetuid}'`,
                databasename: 'productconfig',
            },
            methodname: 'DeleteData',
            param: {
                servicecode: 'PRODUCTCONFIG',
            },
            companycode,
            appcode: 'INSURANCEAPP',
        }
    )

    return response.data
}

export async function saveRuleSetGroupMapping(
    validationrulesetuid: string | null,
    validationgroupuids: string[]
): Promise<unknown> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.SAVE_SET_MAPPING,
        {
            fkvalidationgroupuids: validationgroupuids,
            companycode,
            validationrulesetuid: validationrulesetuid || null,
        }
    )

    return response.data.response
}

export async function getRuleSetMasters(): Promise<IKeywordValueItem[]> {
    const response = await apiClient.post<ApiResponse<IKeywordValueItem[]>>(
        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
        {
            isfilterbybaseinput: false,
            keywordnames: ['SUBLOB'],
            param: {
                keywordnames: ['SUBLOB'],
            },
        }
    )
    return response.data.response || []
}

// ============================================================================
// Masters (keywords, comparers)
// ============================================================================

export async function getSTPRuleMasters(): Promise<IValidationRuleMaster[]> {
    const config = getSelectedConfig()

    const payload = {
        fieldvaluecode: [
            { fieldvaluecode: 'RTCD' },
            { fieldvaluecode: 'RTKD' },
            { fieldvaluecode: 'INPUTTYPE' },
            { fieldvaluecode: 'RTDMO' },
            { fieldvaluecode: 'RTNTKEYWORDTYPE' },
            { fieldvaluecode: 'RULEGROUPFAILTYPE' },
        ],
        param: {
            companycode: config.companycode,
            productid: config.productid ?? null,
            riderid: config.riderid ?? null,
            lob: config.lob || null,
            sublob: config.sublob || null,
            transactioncode: config.transactioncode || null,
            calcstep: config.calcstep || null,
            effectivedate: null,
            prodtype: config.prodtype || null,
            iscombine: true,
            isskipdefault: true,
            ratefiltertype: false,
        },
    }

    const response = await apiClient.post<
        ApiResponse<{ fieldvaluecoderesponse: IValidationRuleMaster[] }>
    >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, payload)

    return response?.data?.response?.fieldvaluecoderesponse || []
}

// ============================================================================
// CRUD Operations
// ============================================================================

export async function saveNewSTPRule(
    rules: ISaveNewCustomRuleItem[]
): Promise<IValidationRuleRaw[]> {
    const { regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<
            | IValidationRuleRaw[]
            | { rules: IValidationRuleRaw[] }
            | { validationrules: IValidationRuleRaw[] }
        >
    >(API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.SAVE_RULES, {
        regcode,
        validationruletypename: 'STP',
        rules,
    })

    const data = response.data.response
    if (Array.isArray(data)) return data
    if (data && 'validationrules' in data) return data.validationrules
    if (data && 'rules' in data) return data.rules
    return []
}

export async function deleteSTPRule(
    validationruleuid: string,
    rulecategory?: string
): Promise<{ message: string }> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.DELETE_RULE,
        {
            companycode: config.companycode,
            regcode: config.regcode || config.companycode,
            productid: null,
            riderid: null,
            validationruleuid,
            versionid: null,
            rulecategory: rulecategory || 'CUSTOM',
        }
    )

    return response.data.response
}

export async function saveSTPRuleSequence(
    rules: { validationruleuid: string; ruleseq: number }[]
): Promise<boolean> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<boolean>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.SAVE_RULES,
        { rules, companycode }
    )

    return response.data.response
}

// ============================================================================
// Rule Detail (GET full detail for sidebar)
// ============================================================================

export async function getSTPRuleDetail(
    validationruleuid: string
): Promise<IValidationRuleRaw | null> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ validationrules: IValidationRuleRaw[] }>
    >(API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_ALL_CONFIG, {
        filterparam: {
            validationruleuid,
            validationruletypename: 'STP',
        },
        inforequired: { VALIDATIONRULELIST: '' },
        companycode: config.companycode,
        regcode: config.regcode || config.companycode,
        productid: config.productid ?? null,
        riderid: config.riderid ?? null,
        lob: config.lob || null,
        sublob: config.sublob || null,
        transactioncode: null,
        calcstep: null,
        producttype: config.prodtype || 'PRODUCT',
        versionid: 1,
        param: {
            validationruleuid,
            productid: config.productid ?? null,
            lob: config.lob || null,
            sublob: config.sublob || null,
            transactioncode: null,
            calcstep: null,
            companycode: config.companycode,
            regcode: config.regcode || config.companycode,
            prodtype: config.prodtype || 'PRODUCT',
            riderid: config.riderid ?? null,
            versionid: '1',
        },
    })

    const list = response.data.response?.validationrules || []
    return list.length > 0 ? list[0] : null
}

// ============================================================================
// Rule Group CRUD
// ============================================================================

export async function createSTPRuleGroup(params: {
    validationgroupcode: string
    validationgroupdescription: string
    lob: string
    metadata: { scenariofailtype: string; onerror: string }
}): Promise<unknown> {
    const config = getSelectedConfig()
    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
        {
            req: {
                tablename: 'validationrulegroup',
                columndata: [
                    {
                        validationgroupcode: params.validationgroupcode,
                        validationgroupdescription:
                            params.validationgroupdescription,
                        lob: params.lob || null,
                        metadata: JSON.stringify(params.metadata),
                        companycode: config.companycode,
                    },
                ],
                databasename: 'productconfig',
            },
            methodname: 'AddData',
            param: {
                servicecode: 'PRODUCTCONFIG',
            },
        }
    )

    const data = response.data as unknown as Record<string, unknown>
    const item1 = data?.Item1 as {
        status?: string
        message?: Array<{ key?: string; value?: string; type?: string }>
    } | null

    if (item1?.status === 'Fail') {
        const errorMsg =
            item1.message
                ?.map((m) => m.value)
                .filter(Boolean)
                .join(', ') || 'Failed to create rule group'
        throw new Error(errorMsg)
    }

    return data
}

export async function saveRuleGroupMapping(
    validationgroupuid: string | null,
    fkvalidationruleuids: string[]
): Promise<unknown> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.SAVE_GROUP_MAPPING,
        {
            fkvalidationruleuids,
            companycode,
            validationgroupuid: validationgroupuid || null,
        }
    )

    return response.data.response
}

export async function updateSTPRuleGroup(params: {
    validationgroupuid: string
    validationgroupcode: string
    validationgroupdescription: string
    lob: string
    metadata: { scenariofailtype: string; onerror: string }
}): Promise<unknown> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
        {
            req: {
                records: [
                    {
                        condition: `validationgroupuid = '${params.validationgroupuid}'`,
                        columndata: {
                            validationgroupcode: params.validationgroupcode,
                            validationgroupdescription:
                                params.validationgroupdescription,
                            metadata: params.metadata,
                            lob: params.lob || null,
                            companycode: config.companycode,
                        },
                    },
                ],
                tablename: 'validationrulegroup',
                databasename: 'productconfig',
            },
            methodname: 'EditData',
            param: {
                servicecode: 'PRODUCTCONFIG',
            },
        }
    )

    const data = response.data as unknown as Record<string, unknown>
    const item1 = data?.Item1 as {
        status?: string
        message?: Array<{ key?: string; value?: string; type?: string }>
    } | null

    if (item1?.status === 'Fail') {
        const errorMsg =
            item1.message
                ?.map((m) => m.value)
                .filter(Boolean)
                .join(', ') || 'Failed to update rule group'
        throw new Error(errorMsg)
    }

    return data
}

export async function deleteSTPRuleGroup(
    validationgroupuid: string
): Promise<unknown> {
    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
        {
            req: {
                tablename: 'validationrulegroup',
                conditions: `validationgroupuid = '${validationgroupuid}'`,
                databasename: 'productconfig',
            },
            methodname: 'DeleteData',
            param: {
                servicecode: 'PRODUCTCONFIG',
            },
        }
    )

    const data = response.data as unknown as Record<string, unknown>
    const item1 = data?.Item1 as {
        status?: string
        message?: Array<{ key?: string; value?: string; type?: string }>
    } | null

    if (item1?.status === 'Fail') {
        const errorMsg =
            item1.message
                ?.map((m) => m.value)
                .filter(Boolean)
                .join(', ') || 'Failed to delete rule group'
        throw new Error(errorMsg)
    }

    return data
}

// ============================================================================
// Medical Grid
// ============================================================================

export async function getMedicalParameterSets(
    lob: string
): Promise<IMedicalParameterSet[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IMedicalDetailsResponse>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_ALL_MEDICAL_DETAILS,
        {
            lob: lob || null,
            ...(config.sublob ? { sublob: config.sublob } : {}),
            filterparam: {},
            inforequired: { MEDICALPARAMETERDETAILS: '' },
            companycode: config.companycode,
        }
    )

    return response.data.response?.medicalparameter || []
}

export async function getMedicalGridLists(
    lob: string
): Promise<IMedicalGrid[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IMedicalDetailsResponse>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_ALL_MEDICAL_DETAILS,
        {
            lob: lob || null,
            ...(config.sublob ? { sublob: config.sublob } : {}),
            filterparam: {},
            inforequired: { MEDICALGRIDDETAILS: '' },
            companycode: config.companycode,
        }
    )

    return response.data.response?.medicalgrid || []
}

export async function deleteMedicalParameterSet(
    medicalparametersetuid: string
): Promise<unknown> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.DELETE_MEDICAL_PARAMETER,
        {
            medicalparametersetuid,
            companycode: config.companycode,
            param: {
                companycode: config.companycode,
                deleteid: medicalparametersetuid,
            },
        }
    )

    return response.data.response
}

export async function deleteMedicalGrid(
    medicalgriduid: string
): Promise<unknown> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.DELETE_MEDICAL_GRID,
        {
            medicalgriduid,
            companycode: config.companycode,
            param: {
                companycode: config.companycode,
                deleteid: medicalgriduid,
            },
        }
    )

    return response.data.response
}

export async function saveMedicalSetAndParameters(
    payload: ISaveMedicalSetPayload
): Promise<string> {
    const response = await apiClient.post<ApiResponse<string>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.SAVE_MEDICAL_SET_AND_PARAMETERS,
        payload
    )

    return response.data.response || ''
}

export async function getMedicalDependencyParameterData(
    medicalparametersetuid: string,
    lob: string | null
): Promise<IMedicalDependencyParam[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<IMedicalDependencyParam[]>
    >(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION
            .GET_MEDICAL_DEPENDENCY_PARAMETER_DATA,
        {
            medicalparametersetuid,
            lob: lob || null,
            companycode: null,
            param: {
                SETUID: medicalparametersetuid,
                companycode: config.companycode,
            },
        }
    )

    return response.data.response || []
}

export async function saveMedicalParameterData(
    medicalparametersetuid: string,
    metadata: Record<string, unknown>[]
): Promise<string[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<string[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.SAVE_MEDICAL_PARAMETER_DATA,
        [
            {
                medicalparametersetuid,
                metadata: JSON.stringify(metadata),
                companycode: config.companycode,
            },
        ]
    )

    return response.data.response || []
}

// ============================================================================
// Medical Grid Save
// ============================================================================

export async function saveMedicalGridAndDependencies(
    payload: ISaveMedicalGridPayload
): Promise<string> {
    const response = await apiClient.post<ApiResponse<string>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION
            .SAVE_MEDICAL_GRID_AND_DEPENDENCIES,
        payload
    )

    return response.data.response || ''
}

// ============================================================================
// Medical Grid Download
// ============================================================================

export async function downloadMedicalGridTemplate(params: {
    lob: string
    typeuid: string
}): Promise<string> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<string>>(
        API_ENDPOINTS.BULK_UPLOAD.CREATE_TEMPLATE,
        {
            lob: params.lob,
            companycode: config.companycode,
            uploadtypecode: 'medicalgrid',
            uploadtemplatecode: 'tm_medicalgrid',
            typeuid: params.typeuid,
            param: {
                uploadtypecode: 'medicalgrid',
                uploadtemplatecode: 'tm_medicalgrid',
            },
        }
    )

    if (response.data.messages?.length) {
        response.data.messages.forEach((msg) => {
            const type = msg.messageType?.toLowerCase() as
                | 'success'
                | 'error'
                | 'warning'
                | 'info'
                | undefined
            toast[type || 'info'](msg.message)
        })
    }

    return response?.data?.response
}

// ============================================================================
// Medical Grid Upload Flow (Validate → Check Status → Save)
// ============================================================================

export async function validateMedicalGridFile(params: {
    typeuid: string
    fileBase64: string
    fileName: string
}): Promise<string> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<string>>(
        API_ENDPOINTS.BULK_UPLOAD.VALIDATE_FILE,
        {
            lob: config.lob || null,
            companycode: config.companycode,
            filebase64: params.fileBase64,
            uploadtypecode: 'medicalgrid',
            uploadtemplateid: 17,
            typeuid: params.typeuid,
            fileextension: params.fileName.toLowerCase().endsWith('.xlsx')
                ? '.xlsx'
                : '.xls',
            addedby: getUser()?.email ?? 'System',
            istargettable: false,
            param: {
                uploadtypecode: 'medicalgrid',
                uploadtemplateid: 17,
            },
        },
        { timeout: 300000 } // 5 min timeout for large file uploads
    )

    return response?.data?.response
}

export async function checkMedicalGridUploadStatus(batchId: string): Promise<{
    status: string
    totalrecorduploaded?: number
    totalrecords?: number
    successfulrecorduploaded?: number
    successrecords?: number
    failedrecorduploaded?: number
    failedrecords?: number
}> {
    const response = await apiClient.get<
        ApiResponse<{
            status: string
            totalrecorduploaded?: number
            totalrecords?: number
            successfulrecorduploaded?: number
            successrecords?: number
            failedrecorduploaded?: number
            failedrecords?: number
        }>
    >(`${API_ENDPOINTS.BULK_UPLOAD.CHECK_STATUS}/${batchId}`)

    return response?.data?.response
}

export async function saveMedicalGridFile(params: {
    typeuid: string
    fileBase64: string
    fileName: string
}): Promise<Record<string, unknown>> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<Record<string, unknown>>>(
        API_ENDPOINTS.BULK_UPLOAD.UPLOAD_FILE,
        {
            companycode: config.companycode,
            filebase64: params.fileBase64,
            uploadtypecode: 'medicalgrid',
            uploadtemplateid: 17,
            typeuid: params.typeuid,
            fileextension: params.fileName.toLowerCase().endsWith('.xlsx')
                ? '.xlsx'
                : '.xls',
            addedby: getUser()?.email ?? 'System',
        },
        { timeout: 300000 } // 5 min timeout for large file uploads
    )

    return response?.data?.response || {}
}

// ============================================================================
// Medical Grid Masters
// ============================================================================

export async function getMedicalGridKeywords(
    lob: string
): Promise<{ keyword: string; keywordcaption: string }[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ keyword: string; keywordcaption: string }[]>
    >(API_ENDPOINTS.COMMON.GET_MASTER_KEYWORDS, {
        keywordname: null,
        isfilterbybaseinput: true,
        keywordnames: [],
        isformatedres: false,
        keywordgroupid: [],
        keywordsection: null,
        filterdataquery: '{"medicalgrid": true}',
        companycode: config.companycode,
        lob: lob || null,
        sublob: null,
    })
    return response.data.response || []
}

export async function getMedicalGridComparerOptions(): Promise<
    IKeywordValueItem[]
> {
    const response = await apiClient.post<ApiResponse<IKeywordValueItem[]>>(
        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
        {
            isfilterbybaseinput: false,
            keywordnames: ['MEDICALGRIDCOMPARER'],
            param: {
                keywordname: 'MEDICALGRIDCOMPARER',
            },
        }
    )
    return response.data.response || []
}

export async function getMedicalTestOptions(): Promise<
    IValidationRuleMaster[]
> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ fieldvaluecoderesponse: IValidationRuleMaster[] }>
    >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, {
        fieldvaluecode: [{ fieldvaluecode: 'MEDICALTEST' }],
        param: {
            companycode: config.companycode,
            productid: config.productid ?? null,
            riderid: config.riderid ?? null,
            lob: config.lob || null,
            sublob: config.sublob || null,
            transactioncode: config.transactioncode || null,
            calcstep: config.calcstep || null,
            effectivedate: null,
            prodtype: config.prodtype || null,
            iscombine: true,
            isskipdefault: true,
            ratefiltertype: false,
        },
    })

    return response?.data?.response?.fieldvaluecoderesponse || []
}

// ============================================================================
// Medical Grid Preview Headers
// ============================================================================

export async function getMedicalGridHeaders(
    medicalgriduid: string
): Promise<IMedicalGridHeader[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IMedicalGridHeader[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_MEDICAL_GRID_HEADERS,
        {
            medicalgriduid,
            companycode: config.companycode,
            appcode: 'INSURANCEAPP',
        }
    )

    return response.data.response || []
}

export async function getMedicalGridMatrix(
    medicalgriduid: string
): Promise<Record<string, unknown>[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<Record<string, unknown>[]>
    >(API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_MEDICAL_GRID_MATRIX, {
        medicalgriduid,
        companycode: config.companycode,
    })

    return response.data.response || []
}

// ============================================================================
// Medical Test Masters (from GetMasterKeywordValues)
// ============================================================================

export async function getMedicalTestMasters(
    lob: string
): Promise<IKeywordValueItem[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IKeywordValueItem[]>>(
        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
        {
            keywordnames: ['MEDICALTEST'],
            lob: lob || config.lob || null,
            ...(config.sublob ? { sublob: config.sublob } : {}),
            companycode: config.companycode,
            param: { keywordname: 'MEDICALTEST' },
        }
    )

    return response.data.response || []
}

export async function saveMedicalTest(params: {
    testCode: string
    testName: string
    lob: string
}): Promise<{ statusCode: number; statusMsg: string }> {
    const config = getSelectedConfig()

    const response = await apiClient.post<{
        statusCode: number
        statusMsg: string
    }>(API_ENDPOINTS.COMMON.UPSERT_MASTER_KEYWORD_VALUE, {
        productid: null,
        riderid: null,
        lob: params.lob || config.lob || null,
        sublob: config.sublob || null,
        transactioncode: null,
        calcstep: null,
        versionid: null,
        fieldsToMatch: [''],
        prodtype: null,
        companycode: config.companycode,
        masterkeywordvaluedtoList: [
            {
                id: 0,
                keyword: 'MEDICALTEST',
                keyworddisplay: params.testName,
                keywordvalue: params.testCode,
                companycode: null,
                lob: null,
            },
        ],
    })

    return response?.data
}

// ============================================================================
// Rule Set Product Mapping (VALIDATIONRULESETMAPPING)
// ============================================================================

export async function getSTPRuleSetMappings(
    lob: string,
    templateuid?: string | null
): Promise<ISTPMappingRuleSet[]> {
    const config = getSelectedConfig()

    const filterparam: Record<string, unknown> = {}
    if (templateuid) {
        filterparam.templateuid = templateuid
    }

    const response = await apiClient.post<
        ApiResponse<{
            rulesetproductmappingbyset: ISTPMappingRuleSet[]
        }>
    >(API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_ALL_CONFIG, {
        filterparam,
        inforequired: { VALIDATIONRULESETMAPPING: '' },
        companycode: config.companycode,
        lob: lob || null,
        param: {
            lob: lob || null,
        },
    })

    return response.data.response?.rulesetproductmappingbyset || []
}

// ============================================================================
// Rule Set Product Mapping CRUD
// ============================================================================

export async function addRuleSetProductMapping(
    columndata: Record<string, unknown>[]
): Promise<unknown> {
    const config = getSelectedConfig()
    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS,
        {
            req: {
                tablename: 'validationrulesetproductmapping',
                columndata,
                databasename: 'productconfig',
                companycode: config.companycode,
            },
            methodname: 'AddData',
        }
    )
    return response.data.response
}

export async function editRuleSetProductMapping(
    records: { columndata: Record<string, unknown>; condition: string }[]
): Promise<unknown> {
    const config = getSelectedConfig()
    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS,
        {
            req: {
                tablename: 'validationrulesetproductmapping',
                records,
                databasename: 'productconfig',
                companycode: config.companycode,
            },
            methodname: 'EditData',
            companycode: config.companycode,
        }
    )
    return response.data.response
}

export async function deleteRuleSetProductMapping(
    conditions: string
): Promise<unknown> {
    const config = getSelectedConfig()
    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS,
        {
            req: {
                tablename: 'validationrulesetproductmapping',
                conditions,
                databasename: 'productconfig',
                companycode: config.companycode,
            },
            methodname: 'DeleteData',
            companycode: config.companycode,
        }
    )
    return response.data.response
}

// ============================================================================
// ============================================================================
// STP Template Master (GetTemplateMaster API)
// ============================================================================

const SOURCE_CONFIG_MASTER_DATA = import.meta.env.VITE_SOURCE_MASTER_API_URL

export async function getSTPTemplateMaster(
    templatetypecode: 'STPRULE' | 'MEDICALGRID'
): Promise<ITemplateMasterItem[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ITemplateMasterItem[]>>(
        API_ENDPOINTS.SOURCECONFIG.GETTEMPLATEMASTER,
        {
            companycode: config.companycode,
            fk_templategroupcode: 'STP_MEDICAL',
            fk_templatetypecode: templatetypecode,
        },
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

    return response.data.response || []
}

export async function deleteSTPTemplateMaster(
    templateuid: string,
    deletedby: string
): Promise<unknown> {
    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.SOURCECONFIG.DELETETEMPLATEMASTER,
        {
            templateuid,
            deletedby,
            param: { templateuid },
        },
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

    return response.data.response
}

export async function saveSTPTemplateMaster(
    templatename: string,
    templatetypecode: 'STPRULE' | 'MEDICALGRID'
): Promise<unknown> {
    const config = getSelectedConfig()
    const user = getUser()

    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.SOURCECONFIG.SAVETEMPLATEMASTER,
        {
            fktemplatecombinationuid: null,
            templatename,
            appcode: '',
            parentproductid: null,
            metadata: null,
            appliedregcode: config.regcode ?? 'DEFAULT',
            fk_templategroupcode: 'STP_MEDICAL',
            fk_templatetypecode: templatetypecode,
            templatevariationlevel: null,
            addedby: user?.email ?? 'SYSTEM',
            companycode: config.companycode,
        },
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

    return response.data.response
}

// ============================================================================
// Service Export
// ============================================================================

// Template-specific: deletes existing template mapping row
export async function deleteTemplateMedicalGridMapping(
    templateuid: string
): Promise<unknown> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS,
        {
            req: {
                tablename: 'medicalparametersetgridmapping',
                conditions: `templateuid = '${templateuid}' AND companycode = '${config.companycode}'`,
                databasename: 'productconfig',
            },
            methodname: 'DeleteData',
            param: {
                servicecode: 'PRODUCTCONFIG',
            },
        }
    )

    return response.data
}

// Template-specific: saves parameter set + medical grid mapping
export async function saveTemplateMedicalGridMapping(
    medicalparametersetuid: string,
    medicalgriduid: string,
    lob: string,
    templateuid: string | null,
    isEdit = false
): Promise<unknown> {
    const config = getSelectedConfig()

    const req: Record<string, unknown> = isEdit
        ? {
              tablename: 'medicalparametersetgridmapping',
              records: [
                  {
                      columndata: {
                          medicalparametersetuid,
                          medicalgriduid,
                      },
                      condition: `templateuid = '${templateuid}'`,
                  },
              ],
              databasename: 'productconfig',
              companycode: config.companycode,
          }
        : {
              tablename: 'medicalparametersetgridmapping',
              columndata: [
                  {
                      medicalparametersetuid,
                      medicalgriduid,
                      templateuid: templateuid || null,
                      lob: lob || null,
                      companycode: config.companycode,
                  },
              ],
              databasename: 'productconfig',
              lob: lob || null,
              companycode: config.companycode,
          }

    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS,
        {
            req,
            methodname: isEdit ? 'EditData' : 'AddData',
            param: {
                servicecode: 'PRODUCTCONFIG',
            },
            companycode: config.companycode,
            appcode: 'INSURANCEAPP',
        }
    )

    const data = response.data as unknown as Record<string, unknown>
    const item1 = data?.Item1 as {
        status?: string
        message?: Array<{ key?: string; value?: string; type?: string }>
    } | null

    if (item1?.status === 'Fail') {
        const errorMsg =
            item1.message
                ?.map((m) => m.value)
                .filter(Boolean)
                .join(', ') || 'Failed to save mapping'
        throw new Error(errorMsg)
    }

    return data
}

// Template-specific: fetches parameter sets with companycode from config
export async function getTemplateParameterSets(
    lob: string
): Promise<IMedicalParameterSet[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IMedicalDetailsResponse>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_ALL_MEDICAL_DETAILS,
        {
            lob: lob || null,
            filterparam: {},
            inforequired: { MEDICALPARAMETERDETAILS: '' },
            companycode: config.companycode,
        }
    )

    return response.data.response?.medicalparameter || []
}

// Template-specific: fetches medical grids with companycode null
export async function getTemplateMedicalGridLists(
    lob: string
): Promise<IMedicalGrid[]> {
    const response = await apiClient.post<ApiResponse<IMedicalDetailsResponse>>(
        API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_ALL_MEDICAL_DETAILS,
        {
            lob: lob || null,
            filterparam: {},
            inforequired: { MEDICALGRIDDETAILS: '' },
            companycode: null,
        }
    )

    return response.data.response?.medicalgrid || []
}

// Fetches template mapping data (parameter set + medical grid) for edit mode
export interface ITemplateMappingRow {
    medicalparametersetgridmappinguid: string
    medicalparametersetuid: string
    medicalgriduid: string
    templateuid: string
    lob: string | null
    companycode: string | null
    [key: string]: unknown
}

export async function getTemplateMappingData(
    templateuid: string
): Promise<ITemplateMappingRow[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<Record<string, unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS,
        {
            req: {
                tablename: 'medicalparametersetgridmapping',
                conditions: `templateuid = '${templateuid}' AND isdeleted = false`,
                databasename: 'productconfig',
                companycode: config.companycode,
            },
            methodname: 'GetData',
            companycode: config.companycode,
            appcode: 'INSURANCEAPP',
        }
    )

    // CommonCRUDOperation response: data is at Item1.datatableresponse or response
    const data = response.data as Record<string, unknown>
    const item1 = data?.Item1 as {
        datatableresponse?: ITemplateMappingRow[]
    } | null
    return (
        item1?.datatableresponse ||
        (data?.response as ITemplateMappingRow[]) ||
        []
    )
}

export const stpRulesService = {
    fetchRulesGroupsSets,
    getRuleGroupMasters,
    getRuleSetMasters,
    getSTPRules,
    getSTPRuleGroups,
    getSTPRuleSets,
    getSTPRuleMasters,
    createSTPRuleSet,
    updateSTPRuleSet,
    deleteSTPRuleSet,
    deleteGroupSetMapping,
    saveRuleSetGroupMapping,
    saveNewSTPRule,
    deleteSTPRule,
    saveSTPRuleSequence,
    getSTPRuleDetail,
    createSTPRuleGroup,
    updateSTPRuleGroup,
    deleteSTPRuleGroup,
    saveRuleGroupMapping,
    getMedicalParameterSets,
    getMedicalGridLists,
    deleteMedicalParameterSet,
    deleteMedicalGrid,
    saveMedicalSetAndParameters,
    getMedicalDependencyParameterData,
    saveMedicalParameterData,
    saveMedicalGridAndDependencies,
    downloadMedicalGridTemplate,
    validateMedicalGridFile,
    checkMedicalGridUploadStatus,
    saveMedicalGridFile,
    getMedicalGridKeywords,
    getMedicalGridComparerOptions,
    getMedicalTestOptions,
    getMedicalGridHeaders,
    getMedicalGridMatrix,
    getMedicalTestMasters,
    saveMedicalTest,
    getSTPRuleSetMappings,
    addRuleSetProductMapping,
    editRuleSetProductMapping,
    deleteRuleSetProductMapping,
    getSTPTemplateMaster,
    deleteSTPTemplateMaster,
    saveSTPTemplateMaster,
    getTemplateParameterSets,
    getTemplateMedicalGridLists,
    saveTemplateMedicalGridMapping,
    deleteTemplateMedicalGridMapping,
    getTemplateMappingData,
}
