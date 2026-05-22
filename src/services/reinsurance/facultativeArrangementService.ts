import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type {
    IFacCaseItem,
    IGetFacArrangementListRequest,
    IProcessFacPlacementRequest,
    IGetFacArrangementDetailRequest,
    IFacArrangementDetail,
} from '@/types/reinsurance'

export const facultativeArrangementService = {
    list: async (
        params: IGetFacArrangementListRequest = {}
    ): Promise<IFacCaseItem[]> => {
        const response = await apiClient.post<{
            statusCode: number
            response: { faccases: IFacCaseItem[] } | null
        }>(API_ENDPOINTS.REINSURANCE.GET_FAC_ARRANGEMENT_LIST, params)

        if (response.data.statusCode === 200) {
            return response.data.response?.faccases ?? []
        }
        return []
    },

    detail: async (
        params: IGetFacArrangementDetailRequest
    ): Promise<IFacArrangementDetail | null> => {
        const response = await apiClient.post<{
            statusCode: number
            response: IFacArrangementDetail | null
        }>(API_ENDPOINTS.REINSURANCE.GET_FAC_ARRANGEMENT_DETAIL, params)
        if (response.data.statusCode === 200) return response.data.response
        return null
    },

    processFacPlacement: async (
        payload: IProcessFacPlacementRequest
    ): Promise<boolean> => {
        const response = await apiClient.post<{ statusCode: number }>(
            API_ENDPOINTS.REINSURANCE.PROCESS_FAC_PLACEMENT,
            payload
        )
        return response.data.statusCode === 200
    },
}
