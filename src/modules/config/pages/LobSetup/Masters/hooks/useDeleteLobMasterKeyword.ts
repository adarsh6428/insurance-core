import { useMutation, useQueryClient } from '@tanstack/react-query'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'

export function useDeleteLobMasterKeyword() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (id: number) => {
            const config = getSelectedConfig()

            const response = await apiClient.post<{
                statusCode: number
                statusMsg: string
            }>(API_ENDPOINTS.PRODUCT_CONFIG.FUNCTIONS.DELETE_FUNCTION, {
                req: {
                    tablename: 'masterkeywordvalue',
                    conditions: `id IN ('${id}')`,
                    databasename: 'commonconfig',
                },
                methodname: 'DeleteData',
                param: {
                    servicecode: 'commonconfig',
                    wherecondition: `id IN ('${id}')`,
                },
                companycode: config.companycode,
                appcode: config.appcode,
            })

            return response.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({
                predicate: (query) => query.queryKey[0] === 'lobMasterKeywords',
            })
        },
    })
}
