import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'
import { useAuthStore } from '@/store/authStore'

import type { FieldMasterResponseItem } from '../../types/ProductSetup/ProductSetup.types'
import type { StateOption } from '../../types/ProductGenericSetup/geography.types'

export function useStateMaster() {
    const { selectedConfig } = useAuthStore()

    const { data, isLoading } = useQuery({
        queryKey: ['state-master', selectedConfig?.companycode],
        queryFn: async () => {
            const payload = {
                fieldvaluecode: [{ fieldvaluecode: 'STATEMASTER' }],
                param: {
                    companycode: selectedConfig?.companycode ?? null,
                    productid: selectedConfig?.productid ?? null,
                    riderid: selectedConfig?.riderid ?? null,
                    lob: selectedConfig?.lob ?? null,
                    sublob: selectedConfig?.sublob ?? null,
                    transactioncode: selectedConfig?.transactioncode ?? null,
                    calcstep: selectedConfig?.calcstep ?? null,
                    effectivedate: null,
                    prodtype: selectedConfig?.prodtype ?? null,
                    iscombine: true,
                    isskipdefault: true,
                    ratefiltertype: false,
                },
            }
            const response = await apiClient.post(
                API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS,
                payload
            )
            return response?.data?.response?.fieldvaluecoderesponse || []
        },
    })

    const stateOptions = useMemo(() => {
        const stateMaster = data?.find(
            (m: FieldMasterResponseItem) => m.mastertypecode === 'STATEMASTER'
        )
        return (stateMaster?.validoptions || []).map((o: StateOption) => ({
            value: o.statecode,
            label: o.statename,
        }))
    }, [data])

    return { stateOptions, isLoading }
}
