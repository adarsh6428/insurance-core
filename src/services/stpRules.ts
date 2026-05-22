import type { APIResponse } from "@/types";
import type { StpRulesRequest, StpRulesResponse } from "@/types/stpRules.types";
import apiClient from "@/utils/apiClient";
import { API_ENDPOINTS, API_HEADERS } from '@/constants/api';
import type { AxiosResponse } from "axios";
import { validateAPIResponse } from '@/utils';

/**
 * Fetch STP rules/proposal details from API
 */
export async function getAllProposal(
    payload: StpRulesRequest
): Promise<StpRulesResponse[]> {
    const response: AxiosResponse<APIResponse<StpRulesResponse[]>> =
        await apiClient.post(API_ENDPOINTS.APPLICATIONS.GET_ALL_PROPOSALS, payload, {
            headers: API_HEADERS.JSON,
        });

    return validateAPIResponse(response.data, "Failed to fetch STP rules");
}