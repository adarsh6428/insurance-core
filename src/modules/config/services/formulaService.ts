/**
 * Formula Service
 * API service for product formula CRUD operations
 */

import { API_ENDPOINTS } from '@/constants/api'
import { useAuthStore } from '@/store/authStore'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'

import { buildFieldsToMatch } from '../utils/buildFieldsToMatch'
import type {
    Formula,
    FormulaGroup,
    ApiResponse,
    IGetAllFormulaParams,
    IGetAllFormulaResponse,
    ICategorizedKeywords,
    IGetFormulasParams,
    ISaveFormulaPayload,
    ISaveFormulaData,
    IFormulaTemplate,
    IFormulaTemplateItem,
    ITemplateFormulaItem,
    IFormulaKeyword,
    ISaveFormulaGroupParams,
    IFormulaTemplateResponse,
} from '../types'

const ENDPOINTS = API_ENDPOINTS.PRODUCT_CONFIG.FORMULA

// ============================================================================
// Re-export types for backward compatibility
// ============================================================================

/** @deprecated Import from '@/modules/config/types' instead */
export type GetFormulasParams = IGetFormulasParams
/** @deprecated Import from '@/modules/config/types' instead */
export type SaveFormulaData = ISaveFormulaData
/** @deprecated Import from '@/modules/config/types' instead */
export type FormulaTemplate = IFormulaTemplate
/** @deprecated Import from '@/modules/config/types' instead */
export type FormulaKeyword = IFormulaKeyword

export type {
    ISaveFormulaItem,
    ISaveFormulaPayload,
    IFormulaTemplateItem,
    ITemplateFormulaItem,
} from '../types'

// ============================================================================
// Formula List & Details
// ============================================================================

/**
 * Get all formulas for a product
 */
export async function getAllFormulas(
    params: IGetFormulasParams
): Promise<Formula[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<Formula[]>>(
        ENDPOINTS.GET_ALL,
        {
            companycode,
            regcode,
            productid: params.productId,
            version: params.version,
            groupname: params.groupName,
            searchtext: params.searchText,
        }
    )

    return response.data.response || []
}

/**
 * Get a specific formula by ID
 */
export async function getFormulaById(
    productId: number,
    formulaId: number,
    version?: number
): Promise<Formula | null> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<Formula>>(
        ENDPOINTS.GET_BY_ID,
        {
            companycode,
            regcode,
            productid: productId,
            formulaid: formulaId,
            version,
        }
    )

    return response.data.response
}

/**
 * Get formula templates (old signature, used by keyword lookups)
 */
export async function getFormulaTemplates(
    productId: number
): Promise<IFormulaTemplate[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IFormulaTemplate[]>>(
        ENDPOINTS.GET_TEMPLATE,
        {
            companycode,
            regcode,
            productid: productId,
        }
    )

    return response.data.response || []
}

/**
 * Get formula templates with full config params (for template selection panel)
 */
export async function fetchFormulaTemplates(params: {
    productid: number | string
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    prodtype: string
    riderid: number | string | null
    versionid: number | string
}): Promise<IFormulaTemplateItem[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IFormulaTemplateItem[]>>(
        ENDPOINTS.GET_TEMPLATE,
        {
            productid: Number(params.productid),
            lob: params.lob,
            sublob: params.sublob,
            transactioncode: params.transactioncode,
            calcstep: params.calcstep,
            companycode,
            regcode,
            prodtype: params.prodtype,
            riderid: params.riderid ?? null,
            versionid: Number(params.versionid) || 1,
        }
    )

    return response.data.response || []
}

/**
 * Get all formula templates filtered only by LOB.
 * No productid, sublob, calcstep, etc.
 */
export async function fetchAllFormulaTemplates(
    lob: string
): Promise<IFormulaTemplateItem[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IFormulaTemplateItem[]>>(
        ENDPOINTS.GET_TEMPLATE,
        {
            companycode,
            regcode,
            lob,
        }
    )

    return response.data.response || []
}

/**
 * Fetch formulas belonging to a specific formula group (template)
 */
export async function fetchFormulasByGroup(params: {
    productid: number | string | null
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    prodtype: string
    riderid: number | string | null
    versionid: string
    formulasgroupid: string
}): Promise<ITemplateFormulaItem[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ITemplateFormulaItem[]>>(
        ENDPOINTS.GET_ALL,
        {
            productid: params.productid,
            lob: params.lob,
            sublob: params.sublob,
            transactioncode: params.transactioncode,
            calcstep: params.calcstep,
            companycode,
            regcode,
            prodtype: params.prodtype,
            riderid: params.riderid,
            versionid: params.versionid,
            withrefformula: true,
            isformuladata: 'false',
            formulasgroupid: params.formulasgroupid,
            param: {
                isformuladata: 'true',
                formulasgroupid: '',
            },
        }
    )

    return response.data.response || []
}

/**
 * Get standard formulas (reusable templates)
 * When formulakeyword is provided, filters by that keyword.
 */
export async function getStandardFormulas(
    formulakeyword?: string
): Promise<Formula[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<Formula[]>>(
        ENDPOINTS.GET_STANDARD,
        {
            companycode,
            ...(formulakeyword ? { formulakeyword } : {}),
        }
    )

    return response.data.response || []
}

/**
 * Get available keywords for formulas
 */
export async function getFormulaKeywords(
    productId: number
): Promise<IFormulaKeyword[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IFormulaKeyword[]>>(
        ENDPOINTS.GET_KEYWORDS,
        {
            companycode,
            regcode,
            productid: productId,
            fieldsToMatch: buildFieldsToMatch(),
        }
    )

    return response.data.response || []
}

/**
 * Get categorized keywords (function, system, input) for formula validation
 */
export async function getCategorizedKeywords(
    params: IGetAllFormulaParams
): Promise<ICategorizedKeywords> {
    const response = await apiClient.post<ApiResponse<ICategorizedKeywords>>(
        ENDPOINTS.GET_KEYWORDS,
        params
    )

    return response.data.response
}

/**
 * Fetch all formulas grouped by tab type (generic, loop, individual, aggregate)
 */
export async function fetchTabbedFormulas(
    params: IGetAllFormulaParams
): Promise<IGetAllFormulaResponse> {
    const response = await apiClient.post<ApiResponse<IGetAllFormulaResponse>>(
        ENDPOINTS.GET_ALL,
        params
    )

    return response.data.response
}

/**
 * Fetch all formulas for AddGroupPanel.
 * Builds params from selectedConfig.
 */
export async function fetchFormulasForGroupPanel(options?: {
    withrefformula?: boolean
    isformuladata?: boolean
}): Promise<IGetAllFormulaResponse> {
    const config = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<IGetAllFormulaResponse>>(
        ENDPOINTS.GET_ALL,
        {
            productid: String(config.productid ?? ''),
            lob: config.lob ?? '',
            sublob: config.sublob ?? '',
            transactioncode: config.transactioncode ?? '',
            calcstep: config.calcstep ?? '',
            companycode: config.companycode,
            regcode: config.regcode,
            prodtype: config.prodtype ?? 'PRODUCT',
            riderid: config.riderid ?? null,
            versionid: config.versionid ?? '1',
            fieldsToMatch: buildFieldsToMatch(),
            withrefformula: options?.withrefformula ?? true,
            isformuladata: options?.isformuladata ?? true,
            formulasgroupid: null,
        }
    )

    return response.data.response
}

/**
 * Get formula template for the current level (checks if formulasgroupid exists).
 * fieldsToMatch is built dynamically from non-empty config values.
 */
export async function getFormulaTemplateForLevel(params: {
    productid: number | string
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    prodtype: string
    fieldsToMatch: string[]
}): Promise<IFormulaTemplateResponse | null> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<IFormulaTemplateResponse>
    >(ENDPOINTS.GET_TEMPLATE, {
        companycode,
        productid: Number(params.productid),
        appcode: 'INSURANCEAPP',
        lob: params.lob,
        sublob: params.sublob,
        prodtype: params.prodtype,
        calcstep: params.calcstep,
        transactioncode: params.transactioncode,
        fieldsToMatch: params.fieldsToMatch,
    })

    return response.data.response ?? null
}

/**
 * Save/create a formula group (when no formula template exists at current level)
 */
export async function saveFormulaGroup(
    params: ISaveFormulaGroupParams
): Promise<IFormulaTemplateResponse> {
    const response = await apiClient.post<
        ApiResponse<IFormulaTemplateResponse>
    >(ENDPOINTS.SAVE_GROUP, params)

    return response.data.response
}

/**
 * Group formulas by groupname
 */
export function groupFormulas(formulas: Formula[]): FormulaGroup[] {
    const grouped: Record<string, Formula[]> = {}

    formulas.forEach((formula) => {
        const group = formula.groupname || 'Ungrouped'
        if (!grouped[group]) {
            grouped[group] = []
        }
        grouped[group].push(formula)
    })

    return Object.entries(grouped)
        .map(([groupname, groupFormulas]) => ({
            groupname,
            formulas: groupFormulas.sort(
                (a, b) => a.execsequence - b.execsequence
            ),
        }))
        .sort((a, b) => a.groupname.localeCompare(b.groupname))
}

// ============================================================================
// Formula CRUD Operations
// ============================================================================

/**
 * Save formula(s) using the actual API payload structure
 */
export async function saveFormula(
    payload: ISaveFormulaPayload
): Promise<unknown> {
    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE,
        payload
    )

    return response.data.response
}

/**
 * Save and validate formula(s) using SaveAndValidateFormula endpoint.
 * Used for sequence reorder and other operations that need validation.
 */
export async function saveAndValidateFormulaPayload(
    payload: ISaveFormulaPayload
): Promise<unknown> {
    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_VALIDATE,
        payload
    )

    return response.data.response
}

/**
 * @deprecated Use saveFormula with ISaveFormulaPayload instead
 */
export async function saveAndValidateFormula(
    productId: number,
    data: ISaveFormulaData,
    version?: number
): Promise<{
    formulaid: number
    message: string
    isvalid: boolean
    errors?: string[]
}> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{
            formulaid: number
            message: string
            isvalid: boolean
            errors?: string[]
        }>
    >(ENDPOINTS.SAVE_VALIDATE, {
        companycode,
        regcode,
        productid: productId,
        version,
        formula: data,
    })

    return response.data.response
}

/**
 * Save formula by template
 */
export async function saveFormulaByTemplate(
    productId: number,
    templateId: number,
    keyword: string,
    groupName: string,
    sequence: number,
    version?: number
): Promise<{ formulaid: number; message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ formulaid: number; message: string }>
    >(ENDPOINTS.SAVE_BY_TEMPLATE, {
        companycode,
        regcode,
        productid: productId,
        version,
        templateid: templateId,
        keyword,
        groupname: groupName,
        sequence,
    })

    return response.data.response
}

/**
 * Apply a formula template (SaveFormulaByTemplate).
 * isformuladefined: true = "Make Changes", false = "Same Changes"
 */
export async function applyFormulaTemplate(
    templateId: string,
    isformuladefined: boolean,
    formulagroupid?: string | null
): Promise<unknown> {
    const config = getSelectedConfig()
    const user = useAuthStore.getState().user

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_BY_TEMPLATE,
        {
            productid: String(config.productid ?? ''),
            lob: config.lob ?? '',
            sublob: config.sublob ?? '',
            transactioncode: config.transactioncode ?? '',
            calcstep: config.calcstep ?? '',
            companycode: config.companycode,
            regcode: config.regcode,
            prodtype: config.prodtype ?? 'PRODUCT',
            riderid: config.riderid != null ? String(config.riderid) : null,
            versionid: config.versionid ?? '1',
            isformuladefined,
            templateid: templateId,
            addedby: user?.email ?? '',
            fieldsToMatch: buildFieldsToMatch(),
            withrefformula: true,
            isformuladata: true,
            formulagroupid: formulagroupid ?? null,
        }
    )

    return response.data.response
}

/**
 * Create formula file (generates compiled formula output)
 * Returns the full axios response data so caller can extract base64 from any level
 */
export async function createFormulaFile(params: {
    productid: string
    riderid: number | string | null
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    companycode: string
    regcode: string
    prodtype: string
    base64required: boolean
}): Promise<Record<string, unknown>> {
    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.CREATE_FORMULA_FILE,
        params
    )

    return response.data as unknown as Record<string, unknown>
}

/**
 * Delete a formula
 */
export async function deleteFormula(
    productId: number,
    formulaId: number,
    version?: number
): Promise<{ message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    // Use SAVE endpoint with delete flag since there's no dedicated delete endpoint
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.SAVE,
        {
            companycode,
            regcode,
            productid: productId,
            version,
            formulaid: formulaId,
            isdelete: true,
        }
    )

    return response.data.response
}

// ============================================================================
// Export service object for convenience
// ============================================================================

export const formulaService = {
    // List & Details
    getAll: getAllFormulas,
    fetchTabbed: fetchTabbedFormulas,
    fetchForGroupPanel: fetchFormulasForGroupPanel,
    getById: getFormulaById,
    getTemplates: getFormulaTemplates,
    fetchTemplates: fetchFormulaTemplates,
    fetchAllTemplates: fetchAllFormulaTemplates,
    fetchByGroup: fetchFormulasByGroup,
    getStandard: getStandardFormulas,
    getKeywords: getFormulaKeywords,
    getCategorizedKeywords,
    groupFormulas,

    // Formula Group
    getTemplateForLevel: getFormulaTemplateForLevel,
    saveGroup: saveFormulaGroup,

    // CRUD
    createFormulaFile,
    save: saveFormula,
    saveAndValidatePayload: saveAndValidateFormulaPayload,
    /** @deprecated Use save with ISaveFormulaPayload instead */
    saveAndValidate: saveAndValidateFormula,
    saveByTemplate: saveFormulaByTemplate,
    applyTemplate: applyFormulaTemplate,
    delete: deleteFormula,
}

export default formulaService
