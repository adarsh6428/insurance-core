import { useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store'
import { CACHE_TIMES } from '@/lib/queryClient'
import { GeographyService } from '@/modules/config/services/ProductGenericSetup/geographyService'
import {
    IGeography,
    CityMasterResponse,
    CityOption,
    StateMasterResponse,
    StateOption,
} from '@/modules/config/types/ProductGenericSetup/geography.types'
import toast from '@/utils/toast'
import { useTranslation } from '@/context/LanguageContext'

export const cityMasterKeys = {
    all: () => ['cityMaster'] as const,
}

export const stateMasterKeys = {
    all: () => ['stateMaster'] as const,
}

// Hook for fetching city master data
export const useCityMasterData = (enabled: boolean = true) => {
    return useQuery({
        queryKey: cityMasterKeys.all(),
        queryFn: () => GeographyService.getCityMasterData(),
        select: (response: CityMasterResponse) => {
            if (!response?.data || response?.data?.length === 0) return []

            const cityMasterData = response?.data[0]
            if (!cityMasterData || !Array.isArray(cityMasterData?.validoptions))
                return []

            return (
                cityMasterData?.validoptions?.map((city: CityOption) => ({
                    value: city?.citycode,
                    label: city?.cityname,
                })) || []
            )
        },
        enabled,
        ...CACHE_TIMES.STANDARD,
    })
}

// Hook for fetching state master data
export const useStateMasterData = (enabled: boolean = true) => {
    return useQuery({
        queryKey: stateMasterKeys.all(),
        queryFn: () => GeographyService.getStateMasterData(),
        select: (response: StateMasterResponse) => {
            if (!response?.data || response?.data?.length === 0) return []

            const stateMasterData = response?.data[0]
            if (
                !stateMasterData ||
                !Array.isArray(stateMasterData?.validoptions)
            )
                return []

            return (
                stateMasterData?.validoptions?.map((state: StateOption) => ({
                    value: state?.statecode,
                    label: state?.statename,
                })) || []
            )
        },
        enabled,
        ...CACHE_TIMES.STANDARD,
    })
}

const INITIAL_GEOGRAPHY_DATA: IGeography[] = [
    {
        id: '1',
        name: '',
        code: '',
        type: '',
        isActive: false,
        loadingFactor: 0,
        serviceTax: 0,
    },
]

export const useGeographyData = () => {
    const { t } = useTranslation()
    const [geographyData, setGeographyData] = useState<IGeography[]>(
        INITIAL_GEOGRAPHY_DATA
    )
    const [loading, setLoading] = useState(false)
    const authData = useAuthStore()

    const loadGeographyData = useCallback(async () => {
        try {
            setLoading(true)
            const response = await GeographyService.getGeographyData()

            if (
                response?.transformedData &&
                response?.transformedData?.length > 0
            ) {
                setGeographyData(response?.transformedData)
            }
        } catch (error) {
            console.error('Error loading geography data:', error)
        } finally {
            setLoading(false)
        }
    }, [])

    const saveGeographyData = useCallback(async () => {
        setLoading(true)
        try {
            const response = await GeographyService.saveGeographyData(
                geographyData,
                authData?.user?.email || ''
            )

            if (
                response?.status === 'Success' ||
                response?.Item1?.status === 'Success'
            ) {
                toast.success(
                    t(
                        'config.geography.saveSuccess',
                        'Geography data saved successfully'
                    )
                )
                return true
            } else {
                toast.success(
                    t(
                        'config.geography.saveSuccess',
                        'Geography data saved successfully'
                    )
                )
                return false
            }
        } catch {
            toast.error(
                t('config.geography.saveError', 'Failed to save geography data')
            )
            return false
        } finally {
            setLoading(false)
        }
    }, [geographyData, authData?.user?.email, t])

    const updateGeographyItem = useCallback(
        (id: string | null, updates: Partial<IGeography>) => {
            if (!id) return

            setGeographyData((prevData) =>
                prevData?.map((item) =>
                    item?.id === id ? { ...item, ...updates } : item
                )
            )
        },
        []
    )

    const addGeographyItem = useCallback(() => {
        const newEntry: IGeography = {
            id: '',
            name: '',
            code: '',
            type: '',
            isActive: false,
            loadingFactor: 0,
            serviceTax: 0,
        }
        setGeographyData((prevData) => [...(prevData || []), newEntry])
    }, [])

    const removeGeographyItem = useCallback((id: string | null) => {
        if (!id) return
        setGeographyData((prevData) =>
            prevData?.map((item) =>
                item?.id === id ? { ...item, isDeleted: true } : item
            )
        )
    }, [])

    return {
        geographyData,
        setGeographyData,
        loading,
        loadGeographyData,
        saveGeographyData,
        updateGeographyItem,
        addGeographyItem,
        removeGeographyItem,
    }
}

// Hook for downloading geography data template
export const useDownloadGeographyTemplate = () => {
    const { t } = useTranslation()
    const [isDownloading, setIsDownloading] = useState(false)

    const downloadTemplate = useCallback(async () => {
        setIsDownloading(true)
        try {
            const base64 = await GeographyService.downloadGeographyTemplate()
            if (base64) {
                const { downloadBase64File } =
                    await import('@/services/bulkUploadService')
                downloadBase64File(base64, 'geography_template.xlsx')
                toast.success(
                    t(
                        'config.geography.downloadSuccess',
                        'Template downloaded successfully'
                    )
                )
            } else {
                toast.error(
                    t(
                        'config.geography.downloadFailed',
                        'Failed to download template'
                    )
                )
            }
        } catch (error) {
            console.error('Download error:', error)
            toast.error(
                t(
                    'config.geography.downloadError',
                    'An error occurred while downloading the template'
                )
            )
        } finally {
            setIsDownloading(false)
        }
    }, [t])

    return {
        downloadTemplate,
        isDownloading,
    }
}

// Hook for uploading geography data file
export const useUploadGeographyFile = () => {
    const { t } = useTranslation()
    const [isUploading, setIsUploading] = useState(false)
    const authData = useAuthStore()

    const uploadFile = useCallback(
        async (file: File) => {
            setIsUploading(true)
            try {
                const { fileToBase64 } =
                    await import('@/services/bulkUploadService')
                const base64 = await fileToBase64(file)

                const response = await GeographyService.uploadGeographyFile({
                    fileBase64: base64,
                    fileName: file?.name,
                    userId: authData?.user?.email || 'SYSTEM',
                })

                if (response?.statusCode === 200) {
                    toast.success(
                        t(
                            'config.geography.uploadSuccess',
                            'File uploaded successfully'
                        )
                    )
                    return response?.response // Batch ID
                } else {
                    toast.error(
                        t(
                            'config.geography.uploadFailed',
                            'Failed to upload file'
                        )
                    )
                    return null
                }
            } catch (error) {
                console.error('Upload error:', error)
                toast.error(
                    t(
                        'config.geography.uploadError',
                        'An error occurred while uploading the file'
                    )
                )
                return null
            } finally {
                setIsUploading(false)
            }
        },
        [authData?.user?.email, t]
    )

    return {
        uploadFile,
        isUploading,
    }
}
