import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/utils/toast'
import { API_ENDPOINTS } from '@/constants/api'
import { CACHE_TIMES } from '@/lib/queryClient'
import apiClient from '@/utils/apiClient'
import type {
    ICountryMasterRecord,
    ICountryMasterApiResponse,
    ICountryMasterSavePayload,
} from '../../types/LobSetup'

// ============ API CALLS ============

export async function fetchCountryMasterData(): Promise<
    ICountryMasterRecord[]
> {
    const response = await apiClient.post<ICountryMasterApiResponse>(
        API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
        {
            req: {
                tablename: 'countrymaster',
                conditions: '',
                filterparam: {
                    includeDefaultRegCode: true,
                    StartFrom: '0',
                    NoOfRecord: '200',
                },
                databasename: 'commonconfig',
            },
            methodname: 'GetData',
            param: {
                servicecode: 'COMMONCONFIG',
            },
        }
    )

    const data = response?.data
    return (
        data?.Item1?.datatableresponse ??
        data?.response?.Item1?.datatableresponse ??
        []
    )
}

export async function saveCountryMasterData(
    payload: ICountryMasterSavePayload
): Promise<void> {
    const isEdit = !!payload.id
    const columndata = {
        countrycode: payload.countrycode,
        countryname: payload.countryname,
    }

    let response
    if (isEdit) {
        response = await apiClient.post(
            API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
            {
                req: {
                    records: [
                        {
                            condition: `id=${payload.id}`,
                            columndata,
                        },
                    ],
                    tablename: 'countrymaster',
                    databasename: 'commonconfig',
                },
                methodname: 'EditData',
                param: {
                    sourcemoduleformcode: 'CTME',
                    servicecode: 'COMMONCONFIG',
                },
            }
        )
    } else {
        response = await apiClient.post(
            API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
            {
                req: {
                    tablename: 'countrymaster',
                    columndata: [columndata],
                    databasename: 'commonconfig',
                },
                methodname: 'AddData',
                param: {
                    servicecode: 'COMMONCONFIG',
                },
            }
        )
    }

    // Check API response for failure (API returns 200 even on logical failures)
    const data = response?.data as Record<string, unknown> | undefined
    const item1 =
        data?.Item1 ?? (data?.response as Record<string, unknown>)?.Item1

    if (typeof item1 === 'string') {
        throw new Error(item1)
    }

    const item1Obj = item1 as {
        status?: string
        message?: Array<{ key?: string; value?: string }>
    } | null
    if (item1Obj?.status === 'Fail') {
        const errorMsg =
            item1Obj.message
                ?.map((m) => m.value)
                .filter(Boolean)
                .join(', ') || 'Failed to save country'
        throw new Error(errorMsg)
    }
}

export async function deleteCountryMasterData(id: number): Promise<void> {
    const condition = `id='${id}'`
    await apiClient.post(API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION, {
        req: {
            tablename: 'countrymaster',
            conditions: condition,
            databasename: 'commonconfig',
        },
        methodname: 'DeleteData',
        param: {
            servicecode: 'COMMONCONFIG',
            wherecondition: ` ${condition}`,
        },
    })
}

// ============ REACT QUERY HOOKS ============

export function useCountryMasterData() {
    return useQuery({
        queryKey: ['country-master-data'],
        queryFn: fetchCountryMasterData,
        select: (data) => data.filter((item) => !item.isdeleted),
        ...CACHE_TIMES.STANDARD,
    })
}

export function useSaveCountryMaster({
    onSuccess,
}: { onSuccess?: () => void } = {}) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: saveCountryMasterData,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['country-master-data'],
            })
            toast.success('Country saved successfully')
            onSuccess?.()
        },
        onError: (error: Error) => {
            toast.error(error.message || 'Failed to save country')
        },
    })
}

export function useDeleteCountryMaster({
    onSuccess,
}: { onSuccess?: () => void } = {}) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: deleteCountryMasterData,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['country-master-data'],
            })
            toast.success('Country deleted successfully')
            onSuccess?.()
        },
        onError: () => {
            toast.error('Failed to delete country')
        },
    })
}
