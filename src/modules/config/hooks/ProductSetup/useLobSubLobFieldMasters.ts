import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'
import type {
    UseLobSubLobFieldMastersProps,
    UseLobSubLobFieldMastersReturn,
    FieldMasterResponseItem,
    FieldMasterOption,
} from '../../types/ProductSetup/ProductSetup.types'

export function useLobSubLobFieldMasters({
    selectedConfig,
    selectedLob,
}: UseLobSubLobFieldMastersProps): UseLobSubLobFieldMastersReturn {
    const {
        data: fieldMastersData,
        isLoading: lobsLoading,
        isError,
    } = useQuery({
        queryKey: [
            'lob-sublob-field-masters',
            selectedConfig.companycode,
            selectedLob,
        ],
        queryFn: async () => {
            const payload = {
                fieldvaluecode: [
                    { fieldvaluecode: 'LOB' },
                    { fieldvaluecode: 'SUBLOB' },
                ],
                param: {
                    companycode: selectedConfig?.companycode ?? null,
                    productid: selectedConfig?.productid ?? null,
                    riderid: selectedConfig?.riderid ?? null,
                    lob: selectedLob || null,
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

    const lobOptions = useMemo(() => {
        const lobMaster = fieldMastersData?.find(
            (m: FieldMasterResponseItem) => m.mastertypecode === 'LOB'
        )
        return (lobMaster?.validoptions || []).map((o: FieldMasterOption) => ({
            value: o.code,
            label: o.display,
        }))
    }, [fieldMastersData])

    const sublobOptions = useMemo(() => {
        const sublobMaster = fieldMastersData?.find(
            (m: FieldMasterResponseItem) => m.mastertypecode === 'SUBLOB'
        )
        return (sublobMaster?.validoptions || []).map(
            (o: FieldMasterOption) => ({
                value: o.code,
                label: o.display,
            })
        )
    }, [fieldMastersData])

    return {
        fieldMastersData,
        lobOptions,
        sublobOptions,
        lobsLoading,
        isError,
    }
}
