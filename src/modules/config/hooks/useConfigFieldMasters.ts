/**
 * Shared hook for fetching GetFieldValueCodeMasters data used across
 * Validation, STP Rules, and Rate Table modules — single API call.
 */
import { useQuery } from '@tanstack/react-query'

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'

import type { ApiResponse } from '../types'
import type { IValidationRuleMaster } from '../types/Validations/ValidationRuleMaster.types'

// Union of all codes needed by Validation, STP Rules, and Rate Table
const ALL_FIELD_VALUE_CODES = [
    { fieldvaluecode: 'RTCD' },
    { fieldvaluecode: 'RTKD' },
    { fieldvaluecode: 'INPUTTYPE' },
    { fieldvaluecode: 'RTDMO' },
    { fieldvaluecode: 'RTNTKEYWORDTYPE' },
    { fieldvaluecode: 'RTDF' },
]

export const configFieldMasterQueryKeys = {
    all: ['config', 'fieldValueCodeMasters'] as const,
}

async function fetchConfigFieldMasters(): Promise<IValidationRuleMaster[]> {
    const config = getSelectedConfig()

    const payload = {
        fieldvaluecode: ALL_FIELD_VALUE_CODES,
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

/**
 * Single shared query for all field value code masters.
 * Used by Validation, STP Rules, and Rate Table hooks.
 */
export function useConfigFieldMasters(enabled = true) {
    return useQuery({
        queryKey: configFieldMasterQueryKeys.all,
        queryFn: fetchConfigFieldMasters,
        enabled,
        staleTime: 60 * 60 * 1000,
    })
}
