import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/utils/toast'
import { API_ENDPOINTS } from '@/constants/api'
import { CACHE_TIMES } from '@/lib/queryClient'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type {
    IStateMasterRecord,
    IStateMasterApiResponse,
    IStateMasterSavePayload,
    ICountryOption,
} from '../../types/LobSetup'

// ============ API CALLS ============

export async function fetchStateMasterData(): Promise<IStateMasterRecord[]> {
    const response = await apiClient.post<IStateMasterApiResponse>(
        API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
        {
            req: {
                tablename: 'statemaster',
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

export async function fetchCountryOptions(): Promise<ICountryOption[]> {
    const { companycode } = getSelectedConfig()
    const response = await apiClient.post(
        API_ENDPOINTS.COMMON.GET_COUNTRY_MASTER_LIST,
        { companycode }
    )

    if (response.data?.statusCode === 200 && response.data?.response) {
        return response.data.response.map(
            (country: { countrycode: string; countryname: string }) => ({
                value: country.countrycode,
                label: country.countryname,
            })
        )
    }
    return []
}

export async function saveStateMasterData(
    payload: IStateMasterSavePayload
): Promise<void> {
    const isEdit = !!payload.id
    const columndata = {
        statecode: payload.statecode,
        statename: payload.statename,
        countrycode: payload.countrycode,
    }

    if (isEdit) {
        // EditData uses records array with condition per record
        await apiClient.post(API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION, {
            req: {
                records: [
                    {
                        condition: `id=${payload.id}`,
                        columndata,
                    },
                ],
                tablename: 'statemaster',
                databasename: 'commonconfig',
            },
            methodname: 'EditData',
            param: {
                sourcemoduleformcode: 'STME',
                servicecode: 'COMMONCONFIG',
            },
        })
    } else {
        // AddData uses columndata array
        await apiClient.post(API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION, {
            req: {
                tablename: 'statemaster',
                columndata: [columndata],
                databasename: 'commonconfig',
            },
            methodname: 'AddData',
            param: {
                servicecode: 'COMMONCONFIG',
            },
        })
    }
}

export async function deleteStateMasterData(id: number): Promise<void> {
    const condition = `id='${id}'`
    await apiClient.post(API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION, {
        req: {
            tablename: 'statemaster',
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

export function useStateMasterData() {
    return useQuery({
        queryKey: ['state-master-data'],
        queryFn: fetchStateMasterData,
        select: (data) => data.filter((item) => !item.isdeleted),
        ...CACHE_TIMES.STANDARD,
    })
}

export function useCountryOptions() {
    return useQuery({
        queryKey: ['country-options'],
        queryFn: fetchCountryOptions,
        ...CACHE_TIMES.STATIC,
    })
}

export function useSaveStateMaster({
    onSuccess,
}: { onSuccess?: () => void } = {}) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: saveStateMasterData,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['state-master-data'] })
            toast.success('State saved successfully')
            onSuccess?.()
        },
        onError: () => {
            toast.error('Failed to save state')
        },
    })
}

export function useDeleteStateMaster({
    onSuccess,
}: { onSuccess?: () => void } = {}) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: deleteStateMasterData,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['state-master-data'] })
            toast.success('State deleted successfully')
            onSuccess?.()
        },
        onError: () => {
            toast.error('Failed to delete state')
        },
    })
}
