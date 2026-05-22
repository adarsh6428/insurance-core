/**
 * Validation Service
 * API service for product validation rule CRUD operations
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'

import type {
    ValidationRule,
    ValidationRuleGroup,
    ApiResponse,
    GetValidationRulesParams,
    SaveValidationRuleData,
    ValidationDependency,
    ValidationConfig,
    IValidationRiderGroup,
    IValidationRuleRaw,
    IValidationRuleTypeGroup,
    IRecommendedRuleCategory,
    ISaveTemplateRulesParams,
    IValidationRuleMaster,
    ISaveNewCustomRuleItem,
    IInterimRuleRow,
    ISaveValidationDataItem,
    ISaveValidationRuleTypeParams,
} from '../../types'

const ENDPOINTS = API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION

// ============================================================================
// Validation Rule Masters
// ============================================================================

/**
 * Get validation rule masters (keywords, comparers, rule setting categories)
 * Uses GetFieldValueCodeMasters with RTCD, RTKD, INPUTTYPE, RTDMO, RTNTKEYWORDTYPE codes
 */
export async function getValidationRuleMasters(): Promise<
    IValidationRuleMaster[]
> {
    const config = getSelectedConfig()

    const payload = {
        fieldvaluecode: [
            { fieldvaluecode: 'RTCD' },
            { fieldvaluecode: 'RTKD' },
            { fieldvaluecode: 'INPUTTYPE' },
            { fieldvaluecode: 'RTDMO' },
            { fieldvaluecode: 'RTNTKEYWORDTYPE' },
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
// Validation Rule List & Details
// ============================================================================

/**
 * Get all validation configuration for a product
 */
export async function getAllValidationConfig(
    params: GetValidationRulesParams
): Promise<ValidationConfig> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ValidationConfig>>(
        ENDPOINTS.GET_ALL_CONFIG,
        {
            companycode: config.companycode,
            regcode: config.regcode,
            productid: config.productid ?? null,
            riderid: config.riderid ?? null,
            version: params.version,
            searchtext: params.searchText,
        }
    )

    return response.data.response || { rules: [], groups: [] }
}

/**
 * Get validation rules for a product
 */
export async function getProductValidationRules(
    _productId: number,
    version?: number
): Promise<ValidationRule[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ValidationRule[]>>(
        ENDPOINTS.GET_PRODUCT_RULES,
        {
            companycode: config.companycode,
            regcode: config.regcode,
            productid: config.productid ?? null,
            riderid: config.riderid ?? null,
            version,
        }
    )

    return response.data.response || []
}

/**
 * Get product validation rules directly from GetAllValidationConfig
 * Returns rules in raw API format with full field/dependency details
 */
export async function getProductRulesConfig(
    _productId: number,
    version?: number,
    rulecategory = 'CUSTOM',
    editableby?: string
): Promise<IValidationRuleRaw[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ validationrules: IValidationRuleRaw[] }>
    >(ENDPOINTS.GET_ALL_CONFIG, {
        filterparam: {
            rulecategory,
            validationruletypename: null,
            templateuid: null,
            ...(editableby && { editableby }),
        },
        inforequired: { VALIDATIONRULE: '' },
        companycode: config.companycode,
        productid: config.productid ?? null,
        riderid: config.riderid ?? null,
        lob: config.lob || '',
        sublob: config.sublob || '',
        transactioncode: config.transactioncode,
        calcstep: config.calcstep,
        prodtype: config.prodtype,
        versionid: String(version ?? 1),
        effectivedate: null,
        regcode: config.regcode,
    })

    return response.data.response?.validationrules || []
}

/**
 * Group validation rules by groupname
 */
export function groupValidationRules(
    rules: ValidationRule[]
): ValidationRuleGroup[] {
    const grouped: Record<string, ValidationRule[]> = {}

    rules.forEach((rule) => {
        const group = 'Default' // Rules typically belong to groups via mapping
        if (!grouped[group]) {
            grouped[group] = []
        }
        grouped[group].push(rule)
    })

    return Object.entries(grouped)
        .map(([groupname, groupRules], idx) => ({
            groupid: idx + 1,
            groupname,
            rules: groupRules.sort((a, b) => a.sequence - b.sequence),
        }))
        .sort((a, b) => a.groupname.localeCompare(b.groupname))
}

/**
 * Get individual rider validation rules for a product
 */
export async function getIndividualRiderRules(
    _productId: number,
    version?: number,
    rulecategory = 'CUSTOM',
    editableby?: string
): Promise<IValidationRiderGroup[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ validationrulesbyrider: IValidationRiderGroup[] }>
    >(ENDPOINTS.GET_ALL_CONFIG, {
        filterparam: {
            validationruletypename: 'INDIVIDUALRIDER',
            rulecategory,
            ...(editableby && { editableby }),
        },
        inforequired: { VALIDATIONRIDERRULE: '' },
        companycode: config.companycode,
        regcode: config.regcode || config.companycode,
        productid: config.productid ?? null,
        riderid: config.riderid ?? null,
        lob: config.lob || '',
        sublob: config.sublob || '',
        transactioncode: config.transactioncode,
        prodtype: config.prodtype,
        calcstep: config.calcstep,
        versionid: version ?? 1,
        effectivedate: null,
    })

    return response.data.response?.validationrulesbyrider || []
}

/**
 * Get aggregator rider validation rules for a product
 */
export async function getAggregatorRiderRules(
    _productId: number,
    version?: number,
    rulecategory = 'CUSTOM',
    editableby?: string
): Promise<IValidationRuleRaw[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ validationrules: IValidationRuleRaw[] }>
    >(ENDPOINTS.GET_ALL_CONFIG, {
        filterparam: {
            rulecategory,
            validationruletypename: 'AGGREGATERIDER',
            templateuid: null,
            ...(editableby && { editableby }),
        },
        inforequired: { VALIDATIONRULE: '' },
        companycode: config.companycode,
        productid: config.productid ?? null,
        riderid: config.riderid ?? null,
        lob: config.lob || '',
        sublob: config.sublob || '',
        transactioncode: config.transactioncode || null,
        calcstep: config.calcstep,
        prodtype: config.prodtype,
        versionid: String(version ?? 1),
        effectivedate: null,
        regcode: config.regcode,
    })

    return response.data.response?.validationrules || []
}

/**
 * Get validation rule types (for validation rule group accordion)
 */
export async function getValidationRuleTypes(
    _productId: number,
    version?: number,
    rulecategory = 'CUSTOM',
    editableby?: string
): Promise<IValidationRuleTypeGroup[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ validationruletypewithrules: IValidationRuleTypeGroup[] }>
    >(ENDPOINTS.GET_ALL_CONFIG, {
        filterparam: {
            validationruletypename: '',
            rulecategory,
            ...(editableby && { editableby }),
        },
        inforequired: { VALIDATIONRULETYPE: '' },
        companycode: config.companycode,
        regcode: config.regcode || config.companycode,
        productid: config.productid ?? null,
        riderid: config.riderid ?? null,
        lob: config.lob || '',
        sublob: config.sublob || '',
        transactioncode: config.transactioncode || null,
        calcstep: config.calcstep,
        prodtype: config.prodtype,
        versionid: version ?? 1,
        effectivedate: null,
    })

    return response.data.response?.validationruletypewithrules || []
}

/**
 * Get recommended/standard validation rules grouped by category
 */
export async function getRecommendedRules(
    _productId: number,
    version?: number,
    rulecategory = 'STANDARD'
): Promise<IRecommendedRuleCategory[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ recommendedrules: IRecommendedRuleCategory[] }>
    >(ENDPOINTS.GET_ALL_CONFIG, {
        filterparam: {
            rulecategory,
        },
        inforequired: { RECOMMENDEDRULES: '' },
        companycode: config.companycode,
        productid: config.productid ?? null,
        riderid: config.riderid ?? null,
        lob: config.lob || '',
        sublob: config.sublob || '',
        transactioncode: config.transactioncode,
        calcstep: config.calcstep,
        prodtype: config.prodtype,
        versionid: String(version ?? 1),
        effectivedate: null,
        regcode: config.regcode,
    })

    return response.data.response?.recommendedrules || []
}

/**
 * Get a single validation rule's full detail by its UID
 * Uses GetAllValidationConfig with VALIDATIONRULELIST + filterparam.validationruleuid
 */
export async function getValidationRuleDetail(
    validationruleuid: string,
    _productId: number,
    version?: number,
    rulecategory = 'CUSTOM'
): Promise<IValidationRuleRaw | null> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ validationrules: IValidationRuleRaw[] }>
    >(ENDPOINTS.GET_ALL_CONFIG, {
        filterparam: {
            validationruleuid,
            rulecategory,
        },
        inforequired: { VALIDATIONRULELIST: '' },
        companycode: config.companycode,
        regcode: config.regcode || config.companycode,
        productid: config.productid ?? null,
        riderid: config.riderid ?? null,
        lob: config.lob || '',
        sublob: config.sublob || '',
        transactioncode: config.transactioncode || null,
        calcstep: config.calcstep || null,
        producttype: config.prodtype || null,
        versionid: version ?? 1,
        param: {
            validationruleuid,
            productid: config.productid ?? null,
            lob: config.lob || '',
            sublob: config.sublob || '',
            transactioncode: config.transactioncode,
            calcstep: config.calcstep,
            companycode: config.companycode,
            regcode: config.regcode,
            prodtype: config.prodtype || 'PRODUCT',
            riderid: config.riderid ?? null,
            versionid: String(version ?? 1),
        },
    })

    const list = response.data.response?.validationrules || []
    return list.length > 0 ? list[0] : null
}

/**
 * Get validation dependency data (column headers for rate table)
 */
export async function getValidationDependencyData(
    validationruleuid: string,
    _productId: number,
    version?: number
): Promise<Record<string, unknown>[]> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<
            | Record<string, unknown>[]
            | { POLICYKEYWORDVALUE: Record<string, unknown>[] }
        >
    >(ENDPOINTS.GET_DEPENDENCY_DATA, {
        productid: config.productid ?? null,
        companycode: config.companycode,
        riderid: config.riderid ?? null,
        lob: config.lob || '',
        sublob: config.sublob || '',
        calcstep: config.calcstep || 'NBQUOTE',
        transactioncode: config.transactioncode,
        effectivedate: '',
        versionid: String(version ?? 1),
        validationruleuid,
        inforequired: { POLICYKEYWORDVALUE: '' },
        param: {
            validationruleuid,
            companycode: config.companycode,
        },
    })

    const data = response.data.response
    if (Array.isArray(data)) return data
    if (data && typeof data === 'object' && 'POLICYKEYWORDVALUE' in data) {
        return (
            (data as { POLICYKEYWORDVALUE: Record<string, unknown>[] })
                .POLICYKEYWORDVALUE || []
        )
    }
    return []
}

// ============================================================================
// Validation Rule CRUD Operations
// ============================================================================

/**
 * Save or update validation rules
 */
export async function saveValidationRules(
    _productId: number,
    rules: SaveValidationRuleData[],
    version?: number
): Promise<{ message: string; ruleIds: number[] }> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ message: string; ruleIds: number[] }>
    >(ENDPOINTS.SAVE_RULES, {
        inforequired: { VALIDATIONRULELIST: '' },
        companycode: config.companycode,
        regcode: config.regcode,
        productid: config.productid ?? null,
        riderid: config.riderid ?? null,
        version,
        validationrules: rules,
    })

    return response.data.response
}

export async function saveRuleSequence(
    rules: { validationruleuid: string; ruleseq: number }[]
): Promise<boolean> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<boolean>>(
        ENDPOINTS.SAVE_RULES,
        { rules, companycode }
    )

    return response.data.response
}

/**
 * Save validation rule with dependencies
 */
export async function saveValidationRuleWithDependencies(
    _productId: number,
    rule: SaveValidationRuleData,
    dependencies: ValidationDependency[],
    version?: number
): Promise<{ ruleid: number; message: string }> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ ruleid: number; message: string }>
    >(ENDPOINTS.SAVE_RULES_WITH_DEPS, {
        companycode: config.companycode,
        regcode: config.regcode,
        productid: config.productid ?? null,
        riderid: config.riderid ?? null,
        version,
        validationrule: rule,
        dependencies,
    })

    return response.data.response
}

/**
 * Save variance data (rule + dependencies) via SaveValidationRulesWithDependencies
 * Used when multipleParameters === 'yes'
 */
export async function saveVarianceWithDependencies(params: {
    validationruleuid: string
    rulecategory?: string
    rule: {
        dependency: boolean
        isrefferedfrommaster: boolean
        referredruleuid: string | null
        referreddependencydataruleuid: string | null
        hasadditionalconditions: boolean
        hasintervalcondition: boolean | null
        dependentarray: string | null
    }
    dependencies: {
        dependencykeyword: string
        filterorfetch: 'filter' | 'fetch'
        datatype: string
        comparer?: string
        datasource: string
        inputoroutput: string
        ismandatory: boolean
        keywordtype: string
        validationdependencyuid: string | null
        isnullable?: boolean | null
        prioritysequence?: number
        priorityscore?: number
    }[]
}): Promise<boolean> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<boolean>>(
        ENDPOINTS.SAVE_RULES_WITH_DEPS,
        {
            validationruleuid: params.validationruleuid,
            companycode,
            rule: {
                ...params.rule,
                ...(params.rulecategory
                    ? { rulecategory: params.rulecategory }
                    : {}),
            },
            dependencies: params.dependencies,
        }
    )

    return response.data.response
}

/**
 * Save template validation rules (bulk add from recommended rules)
 */
export async function saveTemplateValidationRule(
    params: ISaveTemplateRulesParams
): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
        ENDPOINTS.SAVE_TEMPLATE_RULE,
        params
    )

    return response.data.response
}

/**
 * Save a new custom validation rule (Initiate Setup flow)
 * Payload shape: { rules: [{ ...flatFields }] }
 * Returns the created rule(s) from the API
 */
export async function saveNewCustomRule(
    rules: ISaveNewCustomRuleItem[]
): Promise<IValidationRuleRaw[]> {
    const { regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<IValidationRuleRaw[] | { rules: IValidationRuleRaw[] }>
    >(ENDPOINTS.SAVE_RULES, { regcode, rules })

    const data = response.data.response
    if (Array.isArray(data)) return data
    if (data && 'rules' in data) return data.rules
    return []
}

/**
 * Delete validation rule and its dependencies
 */
export async function deleteValidationRule(
    _productId: number,
    validationruleuid: string,
    version?: number,
    rulecategory?: string
): Promise<{ message: string }> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.DELETE_RULE,
        {
            companycode: config.companycode,
            regcode: config.regcode || config.companycode,
            productid: config.productid ?? null,
            riderid: config.riderid ?? null,
            validationruleuid,
            versionid: String(version ?? 1),
            rulecategory: rulecategory || 'CUSTOM',
        }
    )

    return response.data.response
}

/**
 * Save rule setup details (validvalue, additional conditions, interval, etc.)
 * Payload matches SaveUpdateValidationRules with param.skipparamreplace = true
 */
export async function saveRuleSetupDetails(
    validationruleuid: string,
    details: {
        dependency: boolean
        hasadditionalconditions: boolean
        additionalcondition: string | null
        validvalue: string | null
        maxvalidvalue: string | null
        hasintervalcondition: boolean
        intervalvalue: string | null
    },
    rulecategory: string = 'CUSTOM'
): Promise<unknown> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_RULES,
        {
            rules: [
                {
                    validationruleuid,
                    rulecategory,
                    ...details,
                },
            ],
            companycode,
            param: {
                validationruleuid,
                skipparamreplace: true,
            },
        }
    )

    return response.data.response
}

/**
 * Save error tab details (applicability, dates, versions, error fields, etc.)
 * Payload matches SaveUpdateValidationRules with param.skipparamreplace = true
 */
export async function saveRuleErrorDetails(
    validationruleuid: string,
    details: {
        fromversionid: string | null
        toversionid: string | null
        fromeffectivedate: string | null
        toeffectivedate: string | null
        ruleapplicabilitycheck: string | null
        customerrormessage: string | null
        countrycode: string | null
        statecode: string | null
        customerrorcode: string | null
        addlresponsekeys: string | null
        onerror: string | null
        fkvalidationruletypeuid: string | null
    },
    rulecategory: string = 'CUSTOM'
): Promise<unknown> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_RULES,
        {
            rules: [
                {
                    validationruleuid,
                    rulecategory,
                    ...details,
                },
            ],
            companycode,
            param: {
                validationruleuid: validationruleuid,
                skipparamreplace: true,
                metadata: null,
            },
        }
    )

    return response.data.response
}

/**
 * Save refer rate from existing rule
 * Calls SaveUpdateValidationRules with referreddependencydataruleuid
 */
export async function saveReferRateFromRule(
    validationruleuid: string,
    referreddependencydataruleuid: string | null,
    rulecategory: string = 'CUSTOM'
): Promise<unknown> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_RULES,
        {
            rules: [
                {
                    validationruleuid,
                    referreddependencydataruleuid,
                    dependency: true,
                    metadata: true,
                    rulecategory,
                },
            ],
            companycode,
        }
    )

    return response.data.response
}

/**
 * Save custom rule with interim rules (Custom Expressions section)
 * Uses SaveValidationRuleWithCustomInterimRules endpoint
 */
export async function saveCustomInterimRules(
    validationruleuid: string,
    customrule: string,
    interimRules: IInterimRuleRow[]
): Promise<unknown> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_CUSTOM_INTERIM_RULES,
        {
            validationruleuid,
            companycode: config.companycode,
            rule: {
                customrule,
                hasinterimkeys: true,
            },
            interimrules: interimRules.map((r) => ({
                custominterimruleuid: r.custominterimruleuid,
                fkvalidationruleuid: validationruleuid,
                interimkeyword: r.interimkeyword,
                interimrule: r.interimrule,
                datatype: r.datatype,
                sequence: r.sequence,
                productid: config.productid ?? null,
                riderid: config.riderid ?? null,
            })),
            param: {
                validationruleuid: validationruleuid,
                skipparamreplace: true,
            },
        }
    )

    return response.data.response
}

// ============================================================================
// Validation Dependencies
// ============================================================================

/**
 * Save validation dependencies for a rule
 */
export async function saveValidationDependencies(
    _productId: number,
    ruleId: number,
    dependencies: ValidationDependency[],
    version?: number
): Promise<{ message: string }> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.SAVE_DEPENDENCIES,
        {
            companycode: config.companycode,
            regcode: config.regcode,
            productid: config.productid ?? null,
            riderid: config.riderid ?? null,
            ruleid: ruleId,
            version,
            dependencies,
        }
    )

    return response.data.response
}

// ============================================================================
// Rule Group Management
// ============================================================================

/**
 * Save rule-to-group mapping
 */
export async function saveRuleGroupMapping(
    _productId: number,
    groupId: number,
    ruleIds: number[],
    version?: number
): Promise<{ message: string }> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.SAVE_GROUP_MAPPING,
        {
            companycode: config.companycode,
            regcode: config.regcode,
            productid: config.productid ?? null,
            riderid: config.riderid ?? null,
            version,
            groupid: groupId,
            ruleids: ruleIds,
        }
    )

    return response.data.response
}

/**
 * Save group-to-set mapping
 */
export async function saveGroupSetMapping(
    _productId: number,
    validationrulesetuid: string,
    validationgroupuids: string[]
): Promise<{ message: string }> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.SAVE_SET_MAPPING,
        {
            companycode: config.companycode,
            validationrulesetuid,
            fkvalidationgroupuids: validationgroupuids,
        }
    )

    return response.data.response
}

// ============================================================================
// Validation Rule Type (Group) Management
// ============================================================================

/**
 * Save a new validation rule type (group)
 * Uses CommonCRUDOperation with AddData method
 */
export async function saveValidationRuleType(
    params: ISaveValidationRuleTypeParams
): Promise<unknown> {
    const { calcstep } = getSelectedConfig()
    const response = await apiClient.post<ApiResponse<unknown>>(
        API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
        {
            req: {
                tablename: 'validationruletype',
                columndata: [
                    {
                        validationruletypename: params.validationruletypename,
                        description: params.description,
                        checkforruleset: params.checkforruleset,
                        metadata: {
                            calcstep: calcstep ?? null,
                        },
                    },
                ],
                databasename: 'productconfig',
            },
            methodname: 'AddData',
            param: {
                servicecode: 'COMMONCONFIG',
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

// ============================================================================
// Save Validation Rate Table Data (metadata)
// ============================================================================

export async function saveValidationData(
    metadataList: ISaveValidationDataItem[]
): Promise<{ message: string }> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.SAVE_DATA,
        {
            metadataList,
            companycode,
        }
    )

    return response.data.response
}

// ============================================================================
// Validation Data Upload
// ============================================================================

/**
 * Upload validation data from Excel
 */
export async function uploadValidationData(
    _productId: number,
    fileBase64: string,
    fileName: string
): Promise<{ message: string; rowsProcessed: number }> {
    const config = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ message: string; rowsProcessed: number }>
    >(ENDPOINTS.UPLOAD_DATA, {
        companycode: config.companycode,
        regcode: config.regcode,
        productid: config.productid ?? null,
        riderid: config.riderid ?? null,
        filebase64: fileBase64,
        filename: fileName,
    })

    return response.data.response
}

// ============================================================================
// Export service object for convenience
// ============================================================================

// ============================================================================
// Update Rule Details (edit rule code, keyword, comparer, etc.)
// ============================================================================

export async function updateValidationRuleDetails(params: {
    validationruleuid: string
    validationcode: string
    validationkeyword: string
    validationkeywordcaption: string
    validationkeywordtype: string
    validationkeywordinputoutputtype: string
    comparer: string
}): Promise<unknown> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_RULES,
        {
            rules: [
                {
                    ...params,
                    companycode,
                },
            ],
        }
    )

    return response.data.response
}

export const validationService = {
    // Masters
    getMasters: getValidationRuleMasters,

    // List & Details
    getAllConfig: getAllValidationConfig,
    getProductRules: getProductValidationRules,
    getProductRulesConfig,
    getRuleDetail: getValidationRuleDetail,
    getDependencyData: getValidationDependencyData,
    getIndividualRiderRules,
    getAggregatorRiderRules,
    getValidationRuleTypes,
    getRecommendedRules,
    groupRules: groupValidationRules,

    // CRUD
    saveRules: saveValidationRules,
    saveRuleSequence,
    saveRuleWithDependencies: saveValidationRuleWithDependencies,
    saveTemplateRule: saveTemplateValidationRule,
    saveNewCustomRule,
    saveVarianceWithDependencies,
    saveRuleSetupDetails,
    saveRuleErrorDetails,
    saveReferRateFromRule,
    saveCustomInterimRules,
    delete: deleteValidationRule,

    // Dependencies
    saveDependencies: saveValidationDependencies,

    // Groups
    saveRuleGroupMapping,
    saveGroupSetMapping,
    saveValidationRuleType,

    // Data
    saveData: saveValidationData,

    // Upload
    uploadData: uploadValidationData,

    // Update rule details
    updateRuleDetails: updateValidationRuleDetails,
}

export default validationService
