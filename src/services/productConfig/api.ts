/**
 * Product Configuration API
 * Fetches dynamic product configuration from GetProductInitialData API
 * Also handles quotation save/load for wizard state persistence
 *
 * Note: No caching - product config is fetched fresh to ensure latest field definitions
 */
import { AxiosResponse } from 'axios'

import { getClientConfig } from '@/config/client'
import { API_ENDPOINTS, CALC_STEPS } from '@/constants/api'
import {
    transformFormDataWithFundDetail,
    parseResponseWithFundDetail,
} from '@/pages/NewBusiness/Shared/utils/fundTransform'
import demoProductData from '@modules/product/pages/GHI/services/demoData/productInitialDataResponse.json'
import { getUser } from '@/store/authStore'
import { getGHIDemoMode } from '@modules/product/pages/GHI/store/ghiDemoStore'
import { getGTLDemoMode } from '@modules/product/pages/GTL/store/gtlDemoStore'
import { getGTLDemoProductConfig } from '@modules/product/pages/GTL/services/demoData/gtlProductInitialData'
import { validateAPIResponse } from '@/utils'
import { parseWorkflowMetadata } from '@/utils/workflowParser'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { logger } from '@/utils/logger'
import { resolveOutputPremiumData } from '@/services/quoteCalculationService'

import { buildDatasourceIndex } from './datasourceHelpers'
import type {
    ProductConfig,
    ProductConfigAPIResponse,
    APIResponse,
    ProductKeywordValue,
    ProductDependency,
    CoverageSectionConfig,
    IndexedDatasourceMap,
    ParsedQuotationResult,
    QuotationMetadata,
    WorkflowInfoEntry,
    WorkflowRole,
} from './types'

/** Section names that contain coverage _FLAG keywords (COVERAGE_DATA = GHI after uisection mapping) */
const COVERAGE_SECTION_NAMES = ['COVERSECTION', 'COVERAGE_DATA'] as const

/**
 * Fetch product configuration from API
 */
export async function fetchProductConfig(
    productId: number,
    lob: string,
    sublob: string,
    transactionCode: string = 'ISSU',
    calcStep: string = 'NBQUOTE',
    inputparams?: Record<string, string>,
    fkkeywordgroupid?: string
): Promise<ProductConfig> {
    // Demo mode: return hardcoded response for GHI (only if demo data is populated)
    if (
        lob === 'GHI' &&
        getGHIDemoMode() &&
        Object.keys(demoProductData).length > 0
    ) {
        const apiData = validateAPIResponse(
            demoProductData as unknown as APIResponse<ProductConfigAPIResponse>,
            'Demo: product config'
        )
        return mapAPIResponse(apiData, lob)
    }

    // Demo mode: return GTL-specific demo ProductConfig
    if (getGTLDemoMode() && lob === 'LIFE' && sublob === 'GTL') {
        const gtlDemoData = getGTLDemoProductConfig()
        const apiData = validateAPIResponse(
            gtlDemoData as unknown as APIResponse<ProductConfigAPIResponse>,
            'Demo: GTL product config'
        )
        return mapAPIResponse(apiData, 'GTL')
    }

    const selectedConfig = getSelectedConfig()
    const requestBody: Record<string, unknown> = {
        productid: productId,
        prodtype: 'PRODUCT',
        lob,
        sublob,
        transactioncode: transactionCode,
        calcstep: calcStep,
        companycode: selectedConfig.companycode,
        // Include fkkeywordgroupid when provided (proposal flow)
        ...(fkkeywordgroupid && { fkkeywordgroupid }),
        // Request additional coverage/risk data only for quote stage (not needed for proposal)
        ...(calcStep === CALC_STEPS.NBQUOTE && {
            inforequired: {
                PRODUCTCOVERAGEMAP: '',
                PRODUCTCOVERAGERISKMAP: '',
                PRODUCTRISKITEMMAP: '',
            },
        }),
        // rolecode inside inputparams for template filtering, plus caller-provided params
        inputparams: {
            ...(getUser()?.role && { rolecode: getUser()?.role }),
            ...inputparams,
        },
        // templatelist only for GHI products
        ...(lob === 'GHI' && {
            templatelist: {
                PRODINPUT: [],
            },
        }),
    }

    const response: AxiosResponse<APIResponse<ProductConfigAPIResponse>> =
        await apiClient.post(
            API_ENDPOINTS.PRODUCT_CONFIG.GET_PRODUCT_INITIAL_DATA,
            requestBody
        )

    const apiData = validateAPIResponse(
        response.data,
        'Failed to fetch product configuration'
    )

    return mapAPIResponse(apiData, lob)
}

/**
 * Map API response to our ProductConfig structure
 */
function mapAPIResponse(
    apiResponse: ProductConfigAPIResponse,
    _lob: string
): ProductConfig {
    const productId = apiResponse.productid
    const productName = apiResponse.productname
    let keywords = apiResponse.productkeyword || []

    // UI Section Mapping: use uisection from metadata instead of keywordsection (all LOBs)
    // apiKeywordsection preserves original for API saves (SaveQuotationAttribute)
    keywords = keywords.map((kw) => {
        if (kw.metadata) {
            try {
                const meta =
                    typeof kw.metadata === 'string'
                        ? JSON.parse(kw.metadata)
                        : kw.metadata
                if (meta.uisection) {
                    return {
                        ...kw,
                        apiKeywordsection: kw.keywordsection,
                        keywordsection: meta.uisection,
                    }
                }
            } catch {
                // Invalid JSON metadata, keep original
            }
        }
        return kw
    })

    // Group keyword values by keyword
    const keywordValues: Record<string, ProductKeywordValue[]> = {}
    ;(apiResponse.productkeywordvalue || []).forEach((kv) => {
        if (!keywordValues[kv.keyword]) {
            keywordValues[kv.keyword] = []
        }
        keywordValues[kv.keyword].push(kv)
    })

    // Sort each group by displaysequence (null values at end), fallback to keyvalsequence
    Object.keys(keywordValues).forEach((key) => {
        keywordValues[key].sort((a, b) => {
            // Use displaysequence if available, putting null values at end
            const aSeq = a.displaysequence
            const bSeq = b.displaysequence

            // Both have displaysequence - compare them
            if (aSeq != null && bSeq != null) {
                return aSeq - bSeq
            }
            // Only a has displaysequence - a comes first
            if (aSeq != null && bSeq == null) {
                return -1
            }
            // Only b has displaysequence - b comes first
            if (aSeq == null && bSeq != null) {
                return 1
            }
            // Neither has displaysequence - fall back to keyvalsequence
            return a.keyvalsequence - b.keyvalsequence
        })
    })

    // Store dependencies separately for proper handling
    const fieldDependencies = apiResponse.productkeyworddependency || []
    const valueDependencies = apiResponse.productkeyworddependencyvalue || []

    // Keep combined for backward compatibility (deprecated)
    const dependencies: ProductDependency[] = [
        ...fieldDependencies,
        ...valueDependencies,
    ]

    // Build coverage sections from COVERSECTION keywords (or COVERAGE_DATA for GHI after uisection mapping)
    const coverageSections: Record<string, CoverageSectionConfig> = {}

    // Strategy 1: Keywords with metadata
    keywords
        .filter(
            (k) =>
                COVERAGE_SECTION_NAMES.includes(
                    k.keywordsection as (typeof COVERAGE_SECTION_NAMES)[number]
                ) &&
                k.metadata &&
                (k.keywordsection === 'COVERSECTION' ||
                    k.keyword.endsWith('_FLAG'))
        )
        .forEach((kw) => {
            try {
                const meta =
                    typeof kw.metadata === 'string'
                        ? JSON.parse(kw.metadata)
                        : kw.metadata
                coverageSections[kw.keyword] = {
                    keyword: kw.keyword,
                    code: kw.coveragecode || kw.keyword.replace('_FLAG', ''),
                    name: meta.sectionname || kw.keywordcaption,
                    shortName: meta.shortname || kw.keywordcaption,
                    icon: meta.icon || 'shield',
                    color: meta.sectioncolor || '#6b7280',
                    order: meta.sectionorder || 999,
                    group: meta.uisubsection,
                    bothLocations:
                        meta.bothlocations === true ||
                        meta.bothlocations === 'true',
                    isMandatory:
                        meta.ismandatory === true ||
                        meta.ismandatory === 'true',
                    defaultSelected:
                        meta.defaultselected === true ||
                        meta.defaultselected === 'true',
                }
            } catch {
                // Invalid metadata - skip silently
            }
        })

    // Strategy 2: _FLAG keywords without metadata — derive config from keyword columns
    keywords
        .filter(
            (k) =>
                COVERAGE_SECTION_NAMES.includes(
                    k.keywordsection as (typeof COVERAGE_SECTION_NAMES)[number]
                ) &&
                !k.metadata &&
                k.keyword.endsWith('_FLAG') &&
                k.coveragecode
        )
        .forEach((kw) => {
            if (!coverageSections[kw.keyword]) {
                coverageSections[kw.keyword] = {
                    keyword: kw.keyword,
                    code: kw.coveragecode || kw.keyword.replace('_FLAG', ''),
                    name: kw.keywordcaption || kw.keyword.replace('_FLAG', ''),
                    shortName:
                        kw.keywordcaption || kw.keyword.replace('_FLAG', ''),
                    icon: 'shield',
                    color: '#6b7280',
                    order: kw.keysequence || 999,
                    group: undefined,
                    bothLocations: false,
                    isMandatory: kw.ismandatory === true,
                    defaultSelected: false,
                }
            }
        })

    // Sort coverage sections by order
    const sortedSections: Record<string, CoverageSectionConfig> = {}
    Object.keys(coverageSections)
        .sort((a, b) => coverageSections[a].order - coverageSections[b].order)
        .forEach((k) => {
            sortedSections[k] = coverageSections[k]
        })

    // Store coverage maps for premium breakdown and coverage sections
    const coverageMap = apiResponse.productcoveragemap || []
    const coverageRiskMap = apiResponse.productcoverageriskmap || []
    const riskItemMap = apiResponse.productriskitemmap || []
    // Riders from API (optional, for LIFE products)
    const riders = apiResponse.riders || []
    // Funds from API (optional, for ULIP products)
    const funds = apiResponse.funds || []
    // Datasource for dynamic dropdown binding (e.g., PTPPTMASTER lookup tables)
    const datasource = apiResponse.productkeyworddatasource || {}

    // Build indexed datasource for O(1) lookups (performance optimization for lakhs of data)
    let indexedDatasource: IndexedDatasourceMap | undefined
    if (Object.keys(datasource).length > 0) {
        indexedDatasource = buildDatasourceIndex(datasource)
    }

    return {
        productId,
        productName,
        keywords,
        keywordValues,
        dependencies,
        fieldDependencies,
        valueDependencies,
        coverageSections: sortedSections,
        coverageMap,
        coverageRiskMap,
        riskItemMap,
        riders,
        funds,
        datasource,
        indexedDatasource,
        insuredCategories: apiResponse.insuredcategory || [],
    }
}

/**
 * Fetch mapping keyword group ID for proposal flow
 * Called before GetProductInitialData when calcStep is 'PROP'
 */
export interface FetchMappingKeywordGroupIdParams {
    productId: number
    lob: string
    sublob?: string
    transactionCode?: string
    calcStep?: string
}

export async function fetchMappingKeywordGroupId(
    params: FetchMappingKeywordGroupIdParams
): Promise<string | null> {
    const selectedConfig = getSelectedConfig()
    const response = await apiClient.post<APIResponse<string[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.GET_MAPPING_KEYWORD_GROUP_ID,
        {
            productid: String(params.productId),
            prodtype: 'PRODUCT',
            lob: params.lob,
            sublob: params.sublob || null,
            transactioncode: params.transactionCode || 'ISSU',
            calcstep: params.calcStep || 'PROP',
            companycode: selectedConfig.companycode,
        }
    )

    const data = response.data?.response
    if (Array.isArray(data) && data.length > 0) {
        // Response is a flat array of strings (e.g., ['353e182e-...'])
        const groupId = data[0]
        if (groupId !== null && groupId !== undefined && groupId !== '') {
            return String(groupId)
        }
    }
    return null
}

/** Formula metadata item from getallformula API */
export interface FormulaMetadataItem {
    formulakeyword: string
    metadata?: string
}

/**
 * Fetch formula metadata for a product (keyword + metadata pairs for UW pricing)
 */
export async function fetchFormulaMetadata(
    productId: number,
    lob: string,
    sublob: string
): Promise<FormulaMetadataItem[]> {
    // Demo mode: return empty — demo calcoutput includes FORMULADETAIL
    if (
        (lob === 'GHI' && getGHIDemoMode()) ||
        (getGTLDemoMode() && sublob === 'GTL')
    ) {
        return []
    }

    const selectedConfig = getSelectedConfig()
    const response = await apiClient.post<APIResponse<FormulaMetadataItem[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.FORMULA.GET_ALL,
        {
            productid: productId,
            lob,
            sublob,
            transactioncode: 'ISSU',
            calcstep: 'NBQUOTE',
            prodtype: 'PRODUCT',
            companycode: selectedConfig.companycode,
            regcode: selectedConfig.regcode,
        }
    )

    return response.data?.response || []
}

/**
 * Parse AddDefaultValues API response into keyword→value map.
 * Handles scalars, objects/arrays, and JSON-encoded strings (e.g. INSUREDDETAILS).
 */
function parseDefaultValuesResponse(
    apiResponse: unknown
): Record<string, unknown> {
    const resp = (apiResponse as Record<string, unknown>)?.response
    if (!resp || typeof resp !== 'object') return {}
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(
        resp as Record<string, unknown>
    )) {
        if (value === null || value === undefined) continue

        // Objects/arrays — pass through as-is (e.g. repeaters: { INSUREDDETAILS: [...] })
        if (typeof value === 'object') {
            result[key] = value
            continue
        }

        // Try to parse JSON-encoded strings (e.g. INSUREDDETAILS: "[{...}]")
        if (typeof value === 'string') {
            const trimmed = value.trim()
            if (
                (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
                (trimmed.startsWith('{') && trimmed.endsWith('}'))
            ) {
                try {
                    result[key] = JSON.parse(trimmed)
                    continue
                } catch {
                    // Not valid JSON — keep as string
                }
            }
        }

        result[key] = String(value)
    }
    return result
}

/**
 * Fetch policy-based default values for form fields
 * Calls AddDefaultValues API to get computed/stored defaults for a transaction
 */
export async function fetchDefaultValues(params: {
    productId: number
    lob: string
    sublob: string
    transactionCode: string
    calcStep: string
    prodType?: string
    sourceType?: string[]
    inputparams: Record<string, string>
}): Promise<Record<string, unknown>> {
    const selectedConfig = getSelectedConfig()
    const response = await apiClient.post(
        API_ENDPOINTS.PRODUCT_CONFIG.RULES.ADD_DEFAULTS,
        {
            productid: params.productId,
            prodtype: params.prodType || 'PRODUCT',
            lob: params.lob,
            sublob: params.sublob,
            transactioncode: params.transactionCode,
            calcstep: params.calcStep,
            companycode: selectedConfig.companycode,
            sourcetype: params.sourceType || ['STORE', 'CALC'],
            inputparams: params.inputparams,
        },
        { suppressToast: true }
    )
    return parseDefaultValuesResponse(response.data)
}

// ============================================
// QUOTATION SAVE/LOAD API
// ============================================

export interface QuotationIds {
    proposalid?: string
    quotationid?: string
    prospectid?: string
}

export interface SaveQuotationResponse {
    statusCode: number
    statusMsg: string
    response?: {
        quotationid?: string
        proposalid?: string
    }
}

export interface GetQuotationResponse {
    statusCode: number
    statusMsg: string
    response?: {
        quotationid?: string
        proposalid?: string
        prospectid?: string
        inputjson?: string
        inputstring?: string
        /** Output values from premium calculation (when OUTPUTDETAILS requested) */
        outputjson?: string
        outputstring?: string
    }
}

export type QuotationStatus = 'DRAFT' | 'ACTV' | 'INACTV'

export interface SaveQuotationOptions {
    status?: QuotationStatus
    /** If true, merges only provided keys into existing inputstring. Arrays are replaced, not merged. */
    mergeinput?: boolean
}

/**
 * Save quotation data to server
 * Called on every step navigation and save draft
 */
export async function saveQuotation(
    productId: number,
    lob: string,
    sublob: string,
    quotationData: Record<string, unknown>,
    ids?: QuotationIds,
    options?: SaveQuotationOptions
): Promise<AxiosResponse<SaveQuotationResponse>> {
    // Get user from Zustand auth store (persisted in sessionStorage)
    let userId: string | undefined
    try {
        const authStorage = sessionStorage.getItem('auth-storage')
        if (authStorage) {
            const parsed = JSON.parse(authStorage)
            userId = parsed?.state?.user?.id
        }
    } catch {
        // Ignore parse errors
    }

    // Transform fund allocation keys (FUND_*_ALLOC) to FUNDDETAIL array for LIFE/ULIP
    const transformedData = transformFormDataWithFundDetail(quotationData)
    const inputjsonData = JSON.stringify(transformedData)

    const apiRequest = {
        productid: productId,
        prodtype: 'PRODUCT',
        lob,
        sublob,
        transactioncode: 'ISSU',
        userid: userId,
        calcstep: 'NBQUOTE',
        companycode: getSelectedConfig().companycode,
        proposalid: ids?.proposalid || null,
        quotationid: ids?.quotationid || null,
        prospectid: ids?.prospectid || null,
        inputjson: inputjsonData,
        outputjson: '{}',
        status: options?.status || 'ACTV',
        // mergeinput: true merges only provided keys into existing data (arrays replaced)
        // mergeinput: false/undefined replaces entire inputstring
        ...(options?.mergeinput !== undefined && {
            mergeinput: options.mergeinput,
        }),
    }

    return apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION, apiRequest)
}

/**
 * Get saved quotation data from server
 * Called on wizard init if quotationId exists
 * @param quotationId - The quotation ID to fetch
 * @param includeOutput - Whether to include OUTPUTDETAILS (premium data)
 */
export async function getSavedQuotation(
    quotationId: string,
    includeOutput: boolean = true
): Promise<AxiosResponse<GetQuotationResponse>> {
    const payload = {
        quotationid: quotationId,
        inforequired: {
            INPUTDETAILS: '',
            ...(includeOutput && { OUTPUTDETAILS: '' }),
            WORKFLOWDETAILS: '',
        },
    }

    return apiClient.post(
        API_ENDPOINTS.APPLICATIONS.GET_QUOTATION_INFO,
        payload
    )
}

/**
 * Coverage map item for premium breakdown
 */
export interface CoverageMapItemLite {
    coveragecode: string
    coveragename: string
}

/**
 * Parse saved quotation response into structured result
 * ARCHITECTURAL PRINCIPLE: Separates user-editable form data from system metadata
 * - formData: Only fields that should be saved back to inputjson
 * - metadata: Calculated values, workflow state, IDs (NOT saved back)
 *
 * @param response - API response from getQuotationInfo
 * @param coverageMap - Optional coverage map for parsing addon premiums
 * @returns Structured result with separate formData and metadata
 */
export function parseQuotationData(
    response: GetQuotationResponse,
    coverageMap?: CoverageMapItemLite[]
): ParsedQuotationResult | null {
    if (response.statusCode !== 200 || !response.response) {
        return null
    }

    const savedData = response.response
    let formData: Record<string, unknown> = {}
    const metadata: QuotationMetadata = {}

    // ============================================
    // FORM DATA: Parse inputjson (user-editable fields)
    // ============================================
    try {
        const rawInput = savedData.inputjson || savedData.inputstring
        if (typeof rawInput === 'string') {
            formData = JSON.parse(rawInput)
        } else if (rawInput) {
            formData = rawInput as Record<string, unknown>
        }
    } catch (e) {
        logger.error(
            'ProductConfigAPI',
            'Failed to parse quotation input data',
            e
        )
        return null
    }

    // Parse FUNDDETAIL array into fund allocation keys (LIFE/ULIP products)
    // This converts { FUNDDETAIL: [{ fundcode: 'X', fundper: 50 }] } → { FUND_X_ALLOC: '50' }
    formData = parseResponseWithFundDetail(formData)

    // ============================================
    // METADATA: Premium data from output (NOT saved back)
    // ============================================
    try {
        const savedDataAny = savedData as Record<string, unknown>
        const rawOutput =
            savedData.outputjson ||
            savedData.outputstring ||
            savedDataAny.output ||
            savedDataAny.outputdata ||
            savedDataAny.calcoutput ||
            savedDataAny.outputvalues ||
            savedDataAny.OUTPUTDETAILS

        if (rawOutput) {
            let outputData: Record<string, unknown> = {}
            if (typeof rawOutput === 'string') {
                outputData = JSON.parse(rawOutput)
            } else {
                outputData = rawOutput as Record<string, unknown>
            }

            // Parse output into premium data format -> metadata (NOT formData)
            const premiumData = parseOutputDataToPremium(
                outputData,
                coverageMap
            )
            if (premiumData) {
                metadata.premiumData = premiumData
                const totalPremium = premiumData.totalPremium as number
                if (totalPremium) {
                    metadata.premiumAmount = Math.ceil(totalPremium)
                }
            }
        }
    } catch (e) {
        logger.warn(
            'ProductConfigAPI',
            'Failed to parse quotation output data',
            e
        )
        // Continue without premium data - form data is still valid
    }

    // ============================================
    // METADATA: Workflow state (NOT saved back)
    // Uses shared parseWorkflowMetadata utility
    // ============================================
    try {
        const savedDataAny = savedData as Record<string, unknown>
        const workflowFields = parseWorkflowMetadata({
            workflowinfo: savedDataAny.workflowinfo as
                | WorkflowInfoEntry[]
                | undefined,
            wfstatus: savedDataAny.wfstatus as string | undefined,
            journeystatus: savedDataAny.journeystatus as string | undefined,
        })
        Object.assign(metadata, workflowFields)
    } catch (e) {
        logger.warn('ProductConfigAPI', 'Failed to parse workflow data', e)
    }

    // ============================================
    // METADATA: IDs (passed via separate params, NOT in inputjson)
    // ============================================
    const savedDataAny = savedData as unknown as Record<string, unknown>
    const responseAny = response as unknown as Record<string, unknown>
    const prospectid = savedDataAny.prospectid || responseAny.prospectid
    if (prospectid) {
        metadata.prospectid = String(prospectid)
    }

    return { formData, metadata }
}

/**
 * Parse output data from getQuotationInfo into premium data format
 * Extracts premium breakdown values from calc output
 */
export function parseOutputDataToPremium(
    outputData: Record<string, unknown>,
    coverageMap?: CoverageMapItemLite[]
): Record<string, unknown> | null {
    // Delegates to the shared resolver (single source of truth for PR / TOTAL.TOTAL resolution)
    return resolveOutputPremiumData(outputData, coverageMap) as Record<
        string,
        unknown
    > | null
}

// ============================================
// QUOTATION LIST API
// ============================================

export interface QuotationListItem {
    quotationid: string
    proposalid?: string
    productid: number
    productname?: string
    lob: string
    sublob: string
    proposername?: string
    suminsured?: number
    premium?: number
    status?: string
    createddate?: string
    modifieddate?: string
    createdby?: string
    [key: string]: unknown // Index signature for Table compatibility
}

export interface GetAllQuotationsResponse {
    statusCode: number
    statusMsg: string
    response?: QuotationListItem[]
}

/**
 * Get all quotations for the current user
 * Used in Applications page and Dashboard
 */
export async function getAllQuotations(
    filters?: Record<string, unknown>
): Promise<AxiosResponse<GetAllQuotationsResponse>> {
    const payload = {
        companycode: getSelectedConfig().companycode,
        source: getClientConfig().appCode,
        ...filters,
    }

    return apiClient.post(
        API_ENDPOINTS.APPLICATIONS.GET_ALL_QUOTATIONS,
        payload
    )
}

/**
 * Get all proposals for the current user
 * Proposals are submitted quotations being processed
 */
export async function getAllProposals(
    filters?: Record<string, unknown>
): Promise<AxiosResponse<GetAllQuotationsResponse>> {
    const payload = {
        companycode: getSelectedConfig().companycode,
        ...filters,
    }

    return apiClient.post(API_ENDPOINTS.APPLICATIONS.GET_ALL_PROPOSALS, payload)
}
