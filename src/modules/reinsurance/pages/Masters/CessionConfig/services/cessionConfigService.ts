/**
 * Cession Config Service
 * API operations for RI Cession Group
 */
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type { PaginatedResponse } from '@/types/reinsurance'
import type {
    IRICessionGroup,
    IRICessionGroupRaw,
    IGetRICessionGroupRequest,
} from '../types'

// ============================================================================
// Normalizer
// ============================================================================

function normalizeRICessionGroup(raw: IRICessionGroupRaw): IRICessionGroup {
    return {
        id: String(raw.ricessiongroupid),
        ricessiongroupid: raw.ricessiongroupid,
        cessiongroupcode: raw.cessiongroupcode,
        cessionname: raw.cessionname,
        cessionbasis: raw.cessionbasis,
        riproductgroupcode: raw.riproductgroupcode,
        riprogramgroupcode: raw.riprogramgroupcode,
        ricessiongrouprule: raw.ricessiongrouprule,
        cessionvariation: raw.cessionvariation,
        fromeffectivedate: raw.fromeffectivedate,
        toeffectivedate: raw.toeffectivedate,
        fromuwdate: raw.fromuwdate,
        touwdate: raw.touwdate,
        hasadditionalprogramvariation:
            raw.hasadditionalprogramvariation ?? false,
        sitype: raw.sitype,
        siattribute: raw.siattribute,
        premiumtype: raw.premiumtype,
        premiumattribute: raw.premiumattribute,
        metadata: raw.metadata,
        regcode: raw.regcode,
        companycode: raw.companycode,
    }
}

// ============================================================================
// Service
// ============================================================================

export const cessionConfigService = {
    list: async (params: {
        page: number
        pageSize: number
        searchTerm?: string
    }): Promise<PaginatedResponse<IRICessionGroup>> => {
        const { companycode, regcode } = getSelectedConfig()
        const { page, pageSize, searchTerm } = params

        const requestBody: IGetRICessionGroupRequest = {
            companycode,
            regcode,
            riproductgroupcode: searchTerm || null,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_RI_CESSION_GROUP,
            requestBody
        )

        const raw: IRICessionGroupRaw[] = Array.isArray(response.data?.response)
            ? response.data.response
            : []

        const normalized = raw.map(normalizeRICessionGroup)

        // Client-side pagination
        const startIndex = (page - 1) * pageSize
        const paged = normalized.slice(startIndex, startIndex + pageSize)

        return {
            data: paged,
            total: normalized.length,
            page,
            pageSize,
            totalPages: Math.ceil(normalized.length / pageSize),
        }
    },

    delete: async (id: number): Promise<boolean> => {
        const { companycode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_RI_CESSION_GROUP,
            { ricessiongroupid: id, companycode }
        )

        return (
            response.data?.statusCode === 200 &&
            response.data?.response === true
        )
    },
}
