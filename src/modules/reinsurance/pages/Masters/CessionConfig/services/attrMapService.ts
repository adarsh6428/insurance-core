/**
 * Attr Map Service
 * API operations for RI Cession Group Attribute Mapping
 */
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type {
    IRICessionGroupAttrMap,
    IRICessionGroupAttrMapRaw,
    IGetRICessionGroupAttrMapRequest,
    ISaveRICessionGroupAttrMapRequest,
    IDeleteRICessionGroupAttrMapRequest,
} from '../types'

// ============================================================================
// Normalizer
// ============================================================================

function normalizeAttrMap(
    raw: IRICessionGroupAttrMapRaw
): IRICessionGroupAttrMap {
    return {
        id: String(raw.ricessiongroupattrmapid),
        ricessiongroupattrmapid: raw.ricessiongroupattrmapid,
        ricessiongroupid: raw.ricessiongroupid,
        productid: raw.productid,
        attributetype: raw.attributetype,
        sourcetype: raw.sourcetype,
        logicalcondition: raw.logicalcondition,
        attributekey: raw.attributekey,
        aggregationoperation: raw.aggregationoperation,
        transactioncode: raw.transactioncode,
        frompolicyyear: raw.frompolicyyear,
        topolicyyear: raw.topolicyyear,
        constantvalue: raw.constantvalue,
        isrequired: raw.isrequired ?? false,
        fromeffectivedate: raw.fromeffectivedate,
        toeffectivedate: raw.toeffectivedate,
        remarks: raw.remarks,
        companycode: raw.companycode,
        regcode: raw.regcode,
        addedby: raw.addedby,
        addeddate: raw.addeddate,
    }
}

// ============================================================================
// Service
// ============================================================================

export const attrMapService = {
    /**
     * Get all attr map rows for a given cession group
     */
    list: async (
        ricessiongroupid: number
    ): Promise<IRICessionGroupAttrMap[]> => {
        const { companycode } = getSelectedConfig()

        const requestBody: IGetRICessionGroupAttrMapRequest = {
            ricessiongroupid,
            companycode,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_RI_CESSION_GROUP_ATTR_MAP,
            requestBody
        )

        const raw: IRICessionGroupAttrMapRaw[] = Array.isArray(
            response.data?.response
        )
            ? response.data.response
            : []

        return raw.map(normalizeAttrMap)
    },

    /**
     * Save (insert or update) an attr map row
     * id = 0 -> insert, id > 0 -> update
     */
    save: async (data: ISaveRICessionGroupAttrMapRequest): Promise<number> => {
        const { companycode, regcode } = getSelectedConfig()

        const requestBody = {
            ...data,
            companycode: data.companycode || companycode,
            regcode: data.regcode || regcode,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_RI_CESSION_GROUP_ATTR_MAP,
            requestBody
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            return (
                response.data.response.ricessiongroupattrmapid ??
                response.data.response
            )
        }

        // Extract error message from API response
        const messages = response.data?.message
        if (Array.isArray(messages) && messages.length > 0) {
            throw new Error(
                messages.map((m: { value: string }) => m.value).join(', ')
            )
        }
        throw new Error('Failed to save attribute mapping')
    },

    /**
     * Soft-delete an attr map row
     */
    delete: async (ricessiongroupattrmapid: number): Promise<boolean> => {
        const { companycode } = getSelectedConfig()

        const requestBody: IDeleteRICessionGroupAttrMapRequest = {
            ricessiongroupattrmapid,
            companycode,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_RI_CESSION_GROUP_ATTR_MAP,
            requestBody
        )

        return (
            response.data?.statusCode === 200 &&
            response.data?.response === true
        )
    },
}
