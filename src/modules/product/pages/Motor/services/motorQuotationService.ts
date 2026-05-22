/**
 * Motor Quotation Service
 * Quote CRUD, attributes, clone, deactivate
 */
import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'

import type { StpDetailItem } from '@/types/stpRules.types'
import type {
    IMotorFormData,
    IMotorQuotationRef,
    IMotorPremiumBreakdown,
    IMotorSuggestionPRValues,
    IMotorPlanCalcRequest,
    MotorAttributeType,
} from '../types/motor.types'

export interface IMotorCalcAndSaveResult {
    prValues: IMotorSuggestionPRValues
    validationResult: StpDetailItem[]
    quotationId: string | null
}

export const motorQuotationService = {
    /** Create or update a quotation group */
    saveQuotationGroup: (data: {
        quotationGroupId?: string
        proposerName?: string
        productId: string
        productCode: string
    }) => apiClient.post(API_ENDPOINTS.MOTOR.SAVE_QUOTATION_GROUP, data),

    /** Get quotation group by ID */
    getQuotationGroup: (quotationGroupId: string) =>
        apiClient.post(API_ENDPOINTS.MOTOR.GET_QUOTATION_GROUP, {
            quotationGroupId,
        }),

    /** Save quotation attribute section */
    saveQuotationAttribute: (data: {
        quotationid: string
        attributetype: MotorAttributeType
        attributedata: Record<string, unknown>
        isreplace?: 'Y' | 'N'
    }) => apiClient.post(API_ENDPOINTS.MOTOR.SAVE_QUOTATION_ATTRIBUTE, data),

    /** Get quotation attribute by type */
    getQuotationAttribute: (data: {
        quotationid: string
        attributetype: MotorAttributeType
    }) => apiClient.post(API_ENDPOINTS.MOTOR.GET_QUOTATION_ATTRIBUTE, data),

    /** Run validate-and-calculate to get premium */
    validateAndCalculate: (data: {
        quotationid: string
        formData: Partial<IMotorFormData>
    }): Promise<IMotorPremiumBreakdown> =>
        apiClient.post(API_ENDPOINTS.MOTOR.VALIDATE_AND_CALCULATE, data),

    /** Recalculate premium from a plan's inputparams (e.g. when IDV changes) */
    calculateFromPlan: async (
        req: IMotorPlanCalcRequest
    ): Promise<IMotorSuggestionPRValues> => {
        const res = await apiClient.post(
            API_ENDPOINTS.MOTOR.VALIDATE_AND_CALCULATE,
            req
        )
        return (res.data?.response?.calcoutput?.PR ??
            {}) as IMotorSuggestionPRValues
    },

    /** Save quote + calculate premium (called on Review button click).
     *  Sends savequote: true to trigger STP evaluation and persist the quotation. */
    calculateAndSave: async (
        req: IMotorPlanCalcRequest
    ): Promise<IMotorCalcAndSaveResult> => {
        const res = await apiClient.post(
            API_ENDPOINTS.MOTOR.VALIDATE_AND_CALCULATE,
            { ...req, inputparams: { ...req.inputparams, savequote: true } }
        )
        return {
            prValues: (res.data?.response?.calcoutput?.PR ??
                {}) as IMotorSuggestionPRValues,
            validationResult: res.data?.response?.validationresult ?? [],
            quotationId: res.data?.response?.quotationid ?? null,
        }
    },

    /** Get all quotations (for workspace listing) */
    getAllQuotations: (filters?: {
        segment?: string
        status?: string
        search?: string
        dateFrom?: string
        dateTo?: string
    }): Promise<IMotorQuotationRef[]> =>
        apiClient.post(API_ENDPOINTS.APPLICATIONS.GET_ALL_QUOTATIONS, {
            ...filters,
            lob: 'MOTOR',
        }),

    /** Get quotation info (detail view) */
    getQuotationInfo: (quotationId: string) =>
        apiClient.post(API_ENDPOINTS.APPLICATIONS.GET_QUOTATION_INFO, {
            quotationid: quotationId,
        }),

    /** Clone a quotation */
    cloneQuotation: (quotationId: string) =>
        apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION, {
            quotationid: quotationId,
            action: 'CLONE',
        }),

    /** Deactivate a quotation */
    deactivateQuotation: (quotationId: string) =>
        apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_QUOTATION, {
            quotationid: quotationId,
            action: 'DEACTIVATE',
        }),
}
