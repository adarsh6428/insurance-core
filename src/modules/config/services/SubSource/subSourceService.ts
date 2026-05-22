/**
 * SubSource API service
 */
import { useQuery } from '@tanstack/react-query'

import { API_ENDPOINTS } from '@/constants/api'
import { apiClient } from '@/utils'

const SOURCE_CONFIG_MASTER_DATA = import.meta.env.VITE_SOURCE_MASTER_API_URL

/** Fetch sub-source list for a given source and companycode */
export const fetchSubSourceList = (sourceId: string, companycode: string) =>
    apiClient.get(
        `${API_ENDPOINTS?.SOURCECONFIG?.GETSUBSOURCELIST}/${sourceId}/${companycode}`,
        {
            customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
            headers: {
                APIKey: import.meta.env.VITE_API_KEY || '',
            },
        }
    )

/** React Query hook for fetching sub-source list */
export const useGetSubSourceList = (
    sourceId: string | undefined,
    companycode: string,
    enabled: boolean = true
) => {
    const { data, isLoading, isFetching, isError } = useQuery({
        queryKey: ['sub-source-list', sourceId, companycode],
        queryFn: () => fetchSubSourceList(sourceId!, companycode),
        enabled: enabled && !!sourceId && !!companycode,
    })

    return { data, isLoading, isFetching, isError }
}

/** Delete a sub-source via CommonCRUDOperation (soft-delete) */
export const deleteSubSource = (subsourceuid: string) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.DELETETEMPLATEASSIGNMENT,
        {
            req: {
                tablename: 'subsourcemaster',
                conditions: `subsourceuid = '${subsourceuid}'`,
                databasename: 'buysellconfig',
            },
            methodname: 'DeleteData',
            param: {
                servicecode: 'BUYSELLCONFIG',
                wherecondition: `subsourceuid = '${subsourceuid}'`,
            },
        },
        {
            customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
            skipAppCode: true,
            suppressToast: true,
        }
    )

// TODO: Add useSaveSubSource mutation
// TODO: Add useGetSubSourceKeys hook (fetch keys from Define Keys for this source)
