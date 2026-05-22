import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { API_ENDPOINTS } from '@/constants/api'
import { CACHE_TIMES } from '@/lib/queryClient'
import { apiClient } from '@/utils'
import { toast } from '@/utils/toast'

import type {
    IDeleteSourceMasterPayload,
    IDeleteTemplateAssignmentPayload,
    IFieldValueCodeMastersPayload,
    IGetTemplateAssignmentsPayload,
    IGetTemplateMasterPayload,
    ISaveSourceMasterPayload,
    ISaveSubsourceDependencyPayload,
    ISaveSubsourceMasterPayload,
    ISaveUpdateTemplateAssignmentPayload,
    IUseSaveSubsourceDependencyOptions,
    ISourceDynamicColumnPayload,
    ISourceMasterPayload,
} from '../../types/Source/source.types'

const SOURCE_CONFIG_MASTER_DATA = import.meta.env.VITE_SOURCE_MASTER_API_URL

export const useGetSourceMasterData = (
    sourceMasterPayload: ISourceMasterPayload
) => {
    const { data, isFetching, isLoading, isError } = useQuery({
        queryKey: ['source-master-data', sourceMasterPayload],
        queryFn: () =>
            apiClient.post(
                API_ENDPOINTS?.SOURCECONFIG?.GETMASTERSOURCEDATA,
                sourceMasterPayload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA }
            ),
    })

    return { data, isFetching, isLoading, isError }
}

export const useGetTemplateMaster = (
    payload: IGetTemplateMasterPayload,
    enabled: boolean = true
) => {
    const { data, isLoading, isError } = useQuery({
        queryKey: [
            'template-master',
            payload.fk_templategroupcode,
            payload.fk_templatetypecode,
        ],
        queryFn: () =>
            apiClient.post(
                API_ENDPOINTS?.SOURCECONFIG?.GETTEMPLATEMASTER,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled,
    })

    return { data, isLoading, isError }
}

/** Fetch template assignments for a given source + group code */
export const fetchTemplateAssignments = (
    payload: IGetTemplateAssignmentsPayload
) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.GETTEMPLATEASSIGNMENTS,
        payload,
        {
            customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
            skipAppCode: true,
            suppressToast: true,
        }
    )

/** React Query hook for fetching template assignments (cached, 3-min staleTime) */
export const useGetTemplateAssignments = (
    payload: IGetTemplateAssignmentsPayload,
    enabled: boolean = true
) => {
    const { referenceid, templategroupcode, templatetypecode } =
        payload.filterparam
    const { data, isLoading, isError } = useQuery({
        queryKey: [
            'template-assignments',
            payload.companycode,
            referenceid,
            templategroupcode,
            templatetypecode,
        ],
        queryFn: () => fetchTemplateAssignments(payload),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
    })

    return { data, isLoading, isError }
}

export const useGetSourcesDynamicColumn = (
    sourceDynamicColumnData: ISourceDynamicColumnPayload
) => {
    const { data, isFetching, isLoading, isError } = useQuery({
        queryKey: ['source-dynamic-column', sourceDynamicColumnData],
        queryFn: () =>
            apiClient.post(
                API_ENDPOINTS?.SOURCECONFIG?.GETSOURCESDYNAMICCOLUMN,
                sourceDynamicColumnData,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA }
            ),
    })

    return { data, isFetching, isLoading, isError }
}

export const fetchFieldValueCodeMasters = (
    payload: IFieldValueCodeMastersPayload
) =>
    apiClient.post(API_ENDPOINTS?.COMMON?.GET_FIELD_VALUE_CODE_MASTERS, payload)

export const useGetFieldValueCodeMasters = () => {
    const { mutate: getFieldValueCodeMasters, isPending } = useMutation({
        mutationFn: fetchFieldValueCodeMasters,
    })
    return { getFieldValueCodeMasters, isPending }
}

/** Fetch source temp combination ID for a given source and companycode */
export const fetchSourceTemp = (
    referenceid: string,
    companycode: string | null
) =>
    apiClient.get(
        `${API_ENDPOINTS?.SOURCECONFIG?.GETSOURCETEMP}/${referenceid}/${companycode || 'DEFAULT'}/`,
        {
            customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
            headers: {
                APIKey: import.meta.env.VITE_API_KEY || '',
            },
        }
    )

/** React Query hook for fetching source temp combination ID */
export const useGetSourceTemp = (
    referenceid: string,
    companycode: string | null,
    enabled: boolean = true
) => {
    const { data, isLoading, isError } = useQuery({
        queryKey: ['source-temp', referenceid, companycode],
        queryFn: () => fetchSourceTemp(referenceid, companycode),
        enabled: enabled && !!referenceid,
    })

    return { data, isLoading, isError }
}

/** Fetch saved subsource dependencies using sourcetempcombinationid and companycode */
export const fetchSubsourceDependency = (
    sourcetempcombinationid: string,
    companycode: string | null
) =>
    apiClient.get(
        `${API_ENDPOINTS?.SOURCECONFIG?.GETSUBSOURCEDEPENDENCY}/${sourcetempcombinationid}/${companycode || 'DEFAULT'}`,
        {
            customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
            headers: {
                APIKey: import.meta.env.VITE_API_KEY || '',
            },
        }
    )

/** React Query hook for fetching saved subsource dependencies */
export const useGetSubsourceDependency = (
    sourcetempcombinationid: string | null,
    companycode: string | null,
    enabled: boolean = true
) => {
    const { data, isLoading, isError } = useQuery({
        queryKey: [
            'subsource-dependency',
            sourcetempcombinationid,
            companycode,
        ],
        queryFn: () =>
            fetchSubsourceDependency(sourcetempcombinationid!, companycode),
        enabled: enabled && !!sourcetempcombinationid,
    })

    return { data, isLoading, isError }
}

/** Fetch comparor type options from GetFieldValueCodeMasters */
export const useGetComparorOptions = (enabled: boolean = true) => {
    const { data, isLoading, isError } = useQuery({
        queryKey: ['comparor-options'],
        queryFn: () =>
            fetchFieldValueCodeMasters({
                fieldvaluecode: [{ fieldvaluecode: 'COMPARERTYPE' }],
            }),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
    })

    return { data, isLoading, isError }
}

interface UseSaveSourceMasterOptions {
    /** Called after a successful save — use to close the modal */
    onSuccess?: () => void
}

export const useSaveSourceMaster = ({
    onSuccess: onSuccessCallback,
}: UseSaveSourceMasterOptions = {}) => {
    const queryClient = useQueryClient()

    const { mutate: saveSourceMaster, isPending } = useMutation({
        mutationFn: (payload: ISaveSourceMasterPayload) =>
            apiClient.post(
                API_ENDPOINTS?.SOURCECONFIG?.SAVESOURCEMASTER,
                payload,
                {
                    customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
                    skipAppCode: true, // SaveSourceMaster does not require appcode in the body
                }
            ),
        onSuccess: () => {
            // Invalidate the source list so the table refreshes with the new entry
            queryClient.invalidateQueries({ queryKey: ['source-master-data'] })
            toast.success('Data added successfully')
            // Close the modal via the callback passed from useSource
            onSuccessCallback?.()
        },
        onError: (error: unknown) => {
            const err = error as {
                response?: { data?: { statusMsg?: string; message?: string } }
                message?: string
            }
            const msg =
                err?.response?.data?.statusMsg ||
                err?.response?.data?.message ||
                err?.message ||
                'An error occurred. Please try again.'
            toast.error(msg)
        },
    })

    return { saveSourceMaster, isPending }
}

interface UseDeleteSourceMasterOptions {
    onSuccess?: () => void
}

export const useDeleteSourceMaster = ({
    onSuccess: onSuccessCallback,
}: UseDeleteSourceMasterOptions = {}) => {
    const queryClient = useQueryClient()

    const { mutate: deleteSourceMaster, isPending } = useMutation({
        mutationFn: (payload: IDeleteSourceMasterPayload) =>
            apiClient.post(
                API_ENDPOINTS?.SOURCECONFIG?.DELETESOURCEMASTER,
                payload,
                {
                    customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
                    skipAppCode: true,
                }
            ),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['source-master-data'] })
            toast.success('Source deleted successfully')
            onSuccessCallback?.()
        },
        onError: (error: unknown) => {
            const err = error as {
                response?: { data?: { statusMsg?: string; message?: string } }
                message?: string
            }
            const msg =
                err?.response?.data?.statusMsg ||
                err?.response?.data?.message ||
                err?.message ||
                'An error occurred. Please try again.'
            toast.error(msg)
        },
    })

    return { deleteSourceMaster, isPending }
}

/** Save/update a single template assignment for a source */
export const saveTemplateAssignment = (
    payload: ISaveUpdateTemplateAssignmentPayload
) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVEUPDATETEMPLATEASSIGNMENT,
        payload,
        {
            customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
            skipAppCode: true,
        }
    )

interface UseSaveUpdateTemplateAssignmentOptions {
    onSuccess?: () => void
}

export const useSaveUpdateTemplateAssignment = ({
    onSuccess: onSuccessCallback,
}: UseSaveUpdateTemplateAssignmentOptions = {}) => {
    const queryClient = useQueryClient()

    const { mutate: saveUpdateTemplateAssignment, isPending } = useMutation({
        mutationFn: (payloads: ISaveUpdateTemplateAssignmentPayload[]) =>
            Promise.all(payloads.map(saveTemplateAssignment)),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['template-assignments'],
            })
            queryClient.invalidateQueries({
                queryKey: ['source-master-data'],
            })
            toast.success('Template assignment saved successfully')
            onSuccessCallback?.()
        },
        onError: (error: unknown) => {
            const err = error as {
                response?: { data?: { statusMsg?: string; message?: string } }
                message?: string
            }
            const msg =
                err?.response?.data?.statusMsg ||
                err?.response?.data?.message ||
                err?.message ||
                'An error occurred. Please try again.'
            toast.error(msg)
        },
    })

    return { saveUpdateTemplateAssignment, isPending }
}

/** Delete a template assignment via CommonCRUDOperation */
export const deleteTemplateAssignment = (
    payload: IDeleteTemplateAssignmentPayload
) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.DELETETEMPLATEASSIGNMENT,
        payload,
        {
            customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
            skipAppCode: true,
            suppressToast: true,
        }
    )

export const useSaveSubsourceDependency = ({
    onSuccess: onSuccessCallback,
}: IUseSaveSubsourceDependencyOptions = {}) => {
    const { mutate: saveSubsourceDependency, isPending } = useMutation({
        mutationFn: (payload: ISaveSubsourceDependencyPayload) =>
            apiClient.post(
                API_ENDPOINTS?.SOURCECONFIG?.SAVESUBSOURCEDEPENDENCY,
                payload,
                {
                    customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
                    skipAppCode: true,
                }
            ),
        onSuccess: () => {
            toast.success('Keys saved successfully')
            onSuccessCallback?.()
        },
        onError: (error: unknown) => {
            const err = error as {
                response?: { data?: { statusMsg?: string; message?: string } }
                message?: string
            }
            const msg =
                err?.response?.data?.statusMsg ||
                err?.response?.data?.message ||
                err?.message ||
                'An error occurred. Please try again.'
            toast.error(msg)
        },
    })

    return { saveSubsourceDependency, isPending }
}

/** Save a new sub-source master record */
export const saveSubsourceMaster = (payload: ISaveSubsourceMasterPayload) =>
    apiClient.post(API_ENDPOINTS?.SOURCECONFIG?.SAVESUBSOURCEMASTER, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
        skipCompanyCode: true,
    })
