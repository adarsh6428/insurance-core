import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { useAuthStore } from '@/store'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import { stpRulesService } from '../../services/STPRules/stpRulesService'
import type {
    ISaveMedicalSetPayload,
    ISaveMedicalGridPayload,
} from '../../types/STPRules/medicalGrid.types'

export const medicalGridQueryKeys = {
    all: ['config', 'medicalGrid'] as const,
    parameterSets: (lob: string, sublob?: string | null) =>
        [...medicalGridQueryKeys.all, 'parameterSets', lob, sublob] as const,
    gridLists: (lob: string, sublob?: string | null) =>
        [...medicalGridQueryKeys.all, 'gridLists', lob, sublob] as const,
    dependencyParams: (setUid: string) =>
        [...medicalGridQueryKeys.all, 'dependencyParams', setUid] as const,
    comparerOptions: [...['config', 'medicalGrid'], 'comparerOptions'] as const,
    medicalTestOptions: [
        ...['config', 'medicalGrid'],
        'medicalTestOptions',
    ] as const,
    medicalTestMasters: (lob: string, sublob?: string | null) =>
        [
            ...['config', 'medicalGrid'],
            'medicalTestMasters',
            lob,
            sublob,
        ] as const,
}

export function useMedicalGridKeywords(lob: string, enabled = true) {
    return useQuery({
        queryKey: [...medicalGridQueryKeys.all, 'keywords', lob] as const,
        queryFn: () => stpRulesService.getMedicalGridKeywords(lob),
        enabled: enabled && !!lob,
        staleTime: 60 * 60 * 1000,
    })
}

export function useMedicalGridComparerOptions(enabled = true) {
    return useQuery({
        queryKey: medicalGridQueryKeys.comparerOptions,
        queryFn: () => stpRulesService.getMedicalGridComparerOptions(),
        enabled,
        staleTime: 60 * 60 * 1000,
    })
}

export function useValidateMedicalGridFile() {
    return useMutation({
        mutationFn: (params: {
            typeuid: string
            fileBase64: string
            fileName: string
        }) => stpRulesService.validateMedicalGridFile(params),
        retry: false, // No retries - large file payloads exhaust memory on retry
    })
}

export function useMedicalGridHeaders(
    medicalgriduid: string | null,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...medicalGridQueryKeys.all,
            'headers',
            medicalgriduid,
        ] as const,
        queryFn: () => stpRulesService.getMedicalGridHeaders(medicalgriduid!),
        enabled: enabled && !!medicalgriduid,
        staleTime: 0,
    })
}

export function useMedicalGridMatrix(
    medicalgriduid: string | null,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...medicalGridQueryKeys.all,
            'matrix',
            medicalgriduid,
        ] as const,
        queryFn: () => stpRulesService.getMedicalGridMatrix(medicalgriduid!),
        enabled: enabled && !!medicalgriduid,
        staleTime: 0,
    })
}

export function useCheckMedicalGridUploadStatus() {
    return useMutation({
        mutationFn: (batchId: string) =>
            stpRulesService.checkMedicalGridUploadStatus(batchId),
        retry: false, // No retries for upload status checks
    })
}

export function useSaveMedicalGridFile() {
    return useMutation({
        mutationFn: (params: {
            typeuid: string
            fileBase64: string
            fileName: string
        }) => stpRulesService.saveMedicalGridFile(params),
        retry: false, // No retries - large file payloads exhaust memory on retry
    })
}

export function useMedicalTestOptions(enabled = true) {
    return useQuery({
        queryKey: medicalGridQueryKeys.medicalTestOptions,
        queryFn: () => stpRulesService.getMedicalTestOptions(),
        enabled,
        staleTime: 60 * 60 * 1000,
    })
}

export function useMedicalParameterSets(lob: string, enabled = true) {
    const { selectedConfig } = useAuthStore()
    return useQuery({
        queryKey: medicalGridQueryKeys.parameterSets(
            lob,
            selectedConfig?.sublob
        ),
        queryFn: () => stpRulesService.getMedicalParameterSets(lob),
        enabled: enabled && !!lob,
        staleTime: 5 * 60 * 1000,
    })
}

export function useMedicalGridLists(lob: string, enabled = true) {
    const { selectedConfig } = useAuthStore()
    return useQuery({
        queryKey: medicalGridQueryKeys.gridLists(lob, selectedConfig?.sublob),
        queryFn: () => stpRulesService.getMedicalGridLists(lob),
        enabled: enabled && !!lob,
        staleTime: 5 * 60 * 1000,
    })
}

export function useMedicalDependencyParams(
    setUid: string | null,
    lob: string,
    enabled = true
) {
    return useQuery({
        queryKey: medicalGridQueryKeys.dependencyParams(setUid || ''),
        queryFn: () =>
            stpRulesService.getMedicalDependencyParameterData(setUid!, lob),
        enabled: enabled && !!setUid,
        staleTime: 0,
    })
}

export function useSaveMedicalParameterData() {
    const { t } = useTranslation()

    return useMutation({
        mutationFn: ({
            medicalparametersetuid,
            metadata,
        }: {
            medicalparametersetuid: string
            metadata: Record<string, unknown>[]
        }) =>
            stpRulesService.saveMedicalParameterData(
                medicalparametersetuid,
                metadata
            ),
        onSuccess: () => {
            toast.success(
                t(
                    'config.stp.toast.parameterDataSaved',
                    'Parameter data saved successfully'
                )
            )
        },
        onError: (error: Error) => {
            toast.error(
                error.message ||
                    t(
                        'config.stp.toast.failedSaveParameterData',
                        'Failed to save parameter data'
                    )
            )
        },
    })
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function useDeleteMedicalParameterSet() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (medicalparametersetuid: string) =>
            stpRulesService.deleteMedicalParameterSet(medicalparametersetuid),
        onSuccess: () => {
            toast.success(
                t(
                    'config.stp.toast.parameterSetDeleted',
                    'Parameter set deleted successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: medicalGridQueryKeys.all,
            })
        },
        onError: (error: Error) => {
            toast.error(
                error.message ||
                    t(
                        'config.stp.toast.failedDeleteParameterSet',
                        'Failed to delete parameter set'
                    )
            )
        },
    })
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function useSaveMedicalSetAndParameters() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: ISaveMedicalSetPayload) =>
            stpRulesService.saveMedicalSetAndParameters(payload),
        onSuccess: () => {
            toast.success(
                t(
                    'config.stp.toast.parameterSetSaved',
                    'Parameter set saved successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: medicalGridQueryKeys.all,
            })
        },
        onError: (error: Error) => {
            toast.error(
                error.message ||
                    t(
                        'config.stp.toast.failedSaveParameterSet',
                        'Failed to save parameter set'
                    )
            )
        },
    })
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function useSaveMedicalGridAndDependencies() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: ISaveMedicalGridPayload) =>
            stpRulesService.saveMedicalGridAndDependencies(payload),
        onSuccess: () => {
            toast.success(
                t(
                    'config.stp.toast.medicalGridSaved',
                    'Medical grid saved successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: medicalGridQueryKeys.all,
            })
        },
        onError: (error: Error) => {
            toast.error(
                error.message ||
                    t(
                        'config.stp.toast.failedSaveMedicalGrid',
                        'Failed to save medical grid'
                    )
            )
        },
    })
}

export function useDownloadMedicalGridTemplate() {
    const { t } = useTranslation()

    return useMutation({
        mutationFn: (params: { lob: string; typeuid: string }) =>
            stpRulesService.downloadMedicalGridTemplate(params),
        retry: false, // No retries - large download payloads exhaust memory on retry
        onError: (error: Error) => {
            toast.error(
                error.message ||
                    t(
                        'config.stp.toast.failedDownloadTemplate',
                        'Failed to download medical grid template'
                    )
            )
        },
    })
}

export function useMedicalTestMasters(lob: string, enabled = true) {
    const { selectedConfig } = useAuthStore()
    return useQuery({
        queryKey: medicalGridQueryKeys.medicalTestMasters(
            lob,
            selectedConfig?.sublob
        ),
        queryFn: () => stpRulesService.getMedicalTestMasters(lob),
        enabled: enabled && !!lob,
        staleTime: 60 * 60 * 1000,
    })
}

export function useSaveMedicalTest(lob: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: { testCode: string; testName: string }) =>
            stpRulesService.saveMedicalTest({ ...params, lob }),
        onSuccess: (response) => {
            toast.success(
                response?.statusMsg || 'Medical test saved successfully'
            )
            queryClient.invalidateQueries({
                queryKey: medicalGridQueryKeys.all,
            })
        },
        onError: (error: Error) => {
            toast.error(error.message || 'Failed to save medical test')
        },
    })
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function useDeleteMedicalGrid() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (medicalgriduid: string) =>
            stpRulesService.deleteMedicalGrid(medicalgriduid),
        onSuccess: () => {
            toast.success(
                t(
                    'config.stp.toast.medicalGridDeleted',
                    'Medical grid deleted successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: medicalGridQueryKeys.all,
            })
        },
        onError: (error: Error) => {
            toast.error(
                error.message ||
                    t(
                        'config.stp.toast.failedDeleteMedicalGrid',
                        'Failed to delete medical grid'
                    )
            )
        },
    })
}
