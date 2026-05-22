import { Download, Upload } from 'lucide-react'
import { useState, useEffect, useCallback } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import type {
    UploadValidationPhase,
    SplitRow,
    RateTableValidationStatus,
    SplitSaveResult,
} from '@/modules/config/types/RateTable/RateTableServices.types'
import type { RawRateTableDependency } from '@/modules/config/types/RateTable/SelectTemplateStep.types'
import type { UseUploadDataFlowParams } from '@/modules/config/types/RateTable/UseUploadDataFlow.types'
import { fileToBase64 } from '@/services/bulkUploadService'
import { getSelectedConfig } from '@/utils/apiClient'
import { exportFile } from '@/utils/exportUtils'
import { toast } from '@/utils/toast'

import type { SubStepDef } from '../../types/RateTable/UploadDataStep.types'

import {
    useCheckRateTableUploadStatus,
    useCreateUploadTemplate,
    useDownloadExcelStatusBased,
    useRateTableDependencyData,
    useSaveRateTableFile,
    useSaveSplitData,
    useValidateRateTableFile,
} from './useRateTables'

export function useUploadDataFlow({
    ratetablename,
    savedRateTableId,
    editingRateTable,
    panelMode,
    editableby,
}: UseUploadDataFlowParams) {
    const { t } = useTranslation()

    // Sub-step navigation state
    const [activeSubStep, setActiveSubStep] = useState(0)
    const [isDragging, setIsDragging] = useState(false)
    const [visitedSteps, setVisitedSteps] = useState<string[]>(['download'])

    // File state
    const [selectedFile, setSelectedFile] = useState<File | null>(null)

    // Validation flow state
    const [validationPhase, setValidationPhase] =
        useState<UploadValidationPhase>('idle')
    const [batchId, setBatchId] = useState<string | null>(null)
    const [validationStats, setValidationStats] =
        useState<RateTableValidationStatus | null>(null)
    const [fileBase64, setFileBase64] = useState<string | null>(null)

    // IDs returned from upload file API (used by split & view)
    const [savedTypeUid, setSavedTypeUid] = useState<string | null>(null)
    const [savedDetailUid, setSavedDetailUid] = useState<string | null>(null)

    // Whether the save API returned 200 (data persisted) or 400 (not persisted)
    const [isSaveSuccessful, setIsSaveSuccessful] = useState(false)

    // Split configuration state
    const [splitRows, setSplitRows] = useState<SplitRow[]>([
        { id: crypto.randomUUID(), parameter: '', condition: '' },
    ])
    const [splitSaveResult, setSplitSaveResult] =
        useState<SplitSaveResult | null>(null)
    const [isEditingSplit, setIsEditingSplit] = useState(false)

    // Mutations
    const createTemplateMutation = useCreateUploadTemplate()
    const validateFileMutation = useValidateRateTableFile()
    const checkStatusMutation = useCheckRateTableUploadStatus()
    const downloadExcelMutation = useDownloadExcelStatusBased()
    const saveFileMutation = useSaveRateTableFile()
    const saveSplitMutation = useSaveSplitData()

    const rateTableId = savedRateTableId ?? editingRateTable?.ratetableid

    // Fetch dependency data from server (parameters configured in Step 1)
    const { data: dependencyData } = useRateTableDependencyData(
        rateTableId,
        !!rateTableId
    )

    // Build parameter options from dependency data (FILTER fields only)
    const parameterOptions = (dependencyData || []).map(
        (dep: { keyword: string }) => ({
            value: dep?.keyword,
            label: dep?.keyword,
        })
    )

    // Sub-steps definition
    const subSteps: SubStepDef[] = [
        {
            id: 'download',
            label: t('config.rateTables.downloadFormat', 'Download Format'),
            description: t(
                'config.rateTables.getTemplate',
                'Get the template with your fields'
            ),
            icon: Download,
        },
        {
            id: 'upload',
            label: t('config.rateTables.uploadData', 'Upload Data'),
            description: t(
                'config.rateTables.processFile',
                'Process and validate your file'
            ),
            icon: Upload,
        },
    ]

    // Track visited steps for navigation control
    useEffect(() => {
        const currentStepId = subSteps[activeSubStep].id
        setVisitedSteps((prev) => {
            if (!prev.includes(currentStepId)) return [...prev, currentStepId]
            return prev
        })
    }, [activeSubStep])

    // Drag and drop handlers
    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(true)
    }, [])

    const handleDragLeave = () => {
        setIsDragging(false)
    }

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
        const file = e.dataTransfer?.files[0]
        if (
            file &&
            (file.name.endsWith('.xlsx') ||
                file.name.endsWith('.csv') ||
                file.name.endsWith('.xls'))
        ) {
            setSelectedFile(file)
        }
    }, [])

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            setSelectedFile(file)
        }
    }

    const handleDownload = async () => {
        if (!rateTableId) {
            toast.error(
                t(
                    'config.rateTables.toast.rateTableIdMissing',
                    'Rate table ID not available. Please complete previous steps first.'
                )
            )
            return
        }

        const {
            companycode,
            productid,
            riderid,
            lob,
            sublob,
            transactioncode,
            calcstep,
            prodtype,
            versionid,
        } = getSelectedConfig()

        try {
            const base64Data = await createTemplateMutation.mutateAsync({
                productid: Number(productid) || null,
                riderid: Number(riderid) || null,
                lob: lob || null,
                sublob: sublob || null,
                transactioncode: transactioncode || null,
                calcstep: calcstep || null,
                effectivedate: null,
                prodtype: prodtype || null,
                companycode,
                versionid: versionid || null,
                uploadtypecode: 'ratetable',
                uploadtemplatecode: 'tm_premiumrate',
                typeuid: String(rateTableId),
            })

            exportFile(
                base64Data,
                `${ratetablename || 'rate_table'}_template.xlsx`
            )
            toast.success(
                t(
                    'config.rateTables.toast.templateDownloaded',
                    'Template downloaded successfully.'
                )
            )
        } catch (error) {
            console.error('Download failed:', error)
            toast.error(
                t(
                    'config.rateTables.toast.templateDownloadFailed',
                    'Template download failed. Please try again.'
                )
            )
        }
    }

    /** Upload file for validation */
    const handleUploadAndValidate = async () => {
        if (!selectedFile || !rateTableId) return

        try {
            setValidationPhase('uploading')
            const base64 = await fileToBase64(selectedFile)
            setFileBase64(base64)

            const returnedBatchId = await validateFileMutation.mutateAsync({
                ratetabletypeuid: String(rateTableId),
                fileBase64: base64,
                fileName: selectedFile.name,
            })

            setBatchId(returnedBatchId)
            setValidationPhase('validating')
            toast.success(
                t(
                    'config.rateTables.toast.fileUploaded',
                    'File uploaded. Click Validate to check results.'
                )
            )
        } catch (error) {
            console.error('Validation upload failed:', error)
            setValidationPhase('error')
            toast.error(
                t(
                    'config.rateTables.toast.fileUploadFailed',
                    'File upload failed. Please try again.'
                )
            )
        }
    }

    /** Check validation status */
    const handleCheckStatus = async () => {
        if (!batchId) return

        try {
            setValidationPhase('checking')
            const statusResponse =
                await checkStatusMutation.mutateAsync(batchId)

            const statusLower = (statusResponse.status || '')
                .toLowerCase()
                .replace(/\s+/g, '')
            const isProcessing =
                statusLower === 'processing' ||
                statusLower === 'inprocess' ||
                statusLower === 'inprogress' ||
                statusLower.includes('inprocess') ||
                statusLower.includes('inprogress') ||
                statusLower.includes('processing')
            const isFailed =
                statusLower.includes('failed') ||
                statusLower.includes('uploadfailed')

            if (isProcessing) {
                setValidationPhase('validating')
                toast.info(
                    t(
                        'config.rateTables.toast.fileProcessing',
                        'File upload is in process. Click Validate again in a moment.'
                    )
                )
            } else if (isFailed) {
                setValidationPhase('validating')
                toast.error(
                    statusResponse.status ||
                        t(
                            'config.rateTables.toast.uploadFailed',
                            'Upload Failed, please re-upload!'
                        )
                )
            } else {
                const totalRecords =
                    statusResponse.totalrecorduploaded ??
                    statusResponse.totalrecords ??
                    0
                const successRecords =
                    statusResponse.successfulrecorduploaded ??
                    statusResponse.successrecords ??
                    0
                const failedRecords =
                    statusResponse.failedrecorduploaded ??
                    statusResponse.failedrecords ??
                    0

                setValidationStats({
                    totalRecords,
                    successRecords,
                    failedRecords,
                    batchId,
                    status: statusResponse.status,
                })
                setValidationPhase('stats')

                if (failedRecords === 0 && successRecords > 0) {
                    toast.success(statusResponse.status)
                } else if (failedRecords > 0 && successRecords > 0) {
                    toast.warning(statusResponse.status)
                } else {
                    toast.error(statusResponse.status)
                }
            }
        } catch (error: unknown) {
            console.error('Status check failed:', error)

            // Check if the error response indicates file is still processing
            const axiosError = error as {
                response?: { data?: { response?: { status?: string } } }
            }
            const errorStatus = (
                axiosError?.response?.data?.response?.status || ''
            )
                .toLowerCase()
                .replace(/\s+/g, '')
            const isStillProcessing =
                errorStatus.includes('inprocess') ||
                errorStatus.includes('inprogress') ||
                errorStatus.includes('processing') ||
                errorStatus.includes('fileuploadinprocess')

            if (isStillProcessing) {
                setValidationPhase('validating')
                toast.info(
                    t(
                        'config.rateTables.toast.fileProcessing',
                        'File upload is in process. Click Validate again in a moment.'
                    )
                )
            } else {
                setValidationPhase('error')
                toast.error(
                    t(
                        'config.rateTables.toast.statusCheckFailed',
                        'Status check failed. Please try again.'
                    )
                )
            }
        }
    }

    /** Re-upload: reset state for a fresh upload */
    const handleReupload = () => {
        setSelectedFile(null)
        setBatchId(null)
        setValidationStats(null)
        setFileBase64(null)
        setValidationPhase('idle')
        setIsSaveSuccessful(false)
    }

    /** Extract save result fields from API response data (works for both success and error responses) */
    const extractSaveResult = (responseData: Record<string, unknown>) => {
        // Try nested response.response first, then response directly
        const inner = (responseData?.response as Record<string, unknown>)
            ?.response as Record<string, unknown> | undefined
        const outer = responseData?.response as
            | Record<string, unknown>
            | undefined
        const data = (inner?.ratetabletypeuid ? inner : outer) ?? {}

        return {
            ratetabletypeuid: data.ratetabletypeuid as string | undefined,
            ratetabledetailuid: (data.ratetabledetailsuid ??
                data.ratetabledetailuid) as string | undefined,
            totalrowsuploaded: (data.totalrowsuploaded as number) ?? 0,
            duplicaterowscount: (data.duplicaterowscount as number) ?? 0,
            duplicateentries: (data.duplicateentries as string[]) ?? [],
            rowsadded: (data.rowsadded as number) ?? 0,
            rowsskipped: (data.rowsskipped as number) ?? 0,
        }
    }

    /** Update validation stats with save result data */
    const applySaveResult = (result: ReturnType<typeof extractSaveResult>) => {
        if (result.ratetabletypeuid) setSavedTypeUid(result.ratetabletypeuid)
        if (result.ratetabledetailuid)
            setSavedDetailUid(result.ratetabledetailuid)

        setValidationStats((prev) => ({
            totalRecords: prev?.totalRecords ?? 0,
            successRecords: prev?.successRecords ?? 0,
            failedRecords: prev?.failedRecords ?? 0,
            batchId: prev?.batchId ?? '',
            status: prev?.status ?? 'completed',
            totalrowsuploaded: result.totalrowsuploaded,
            duplicaterowscount: result.duplicaterowscount,
            duplicateentries: result.duplicateentries,
            rowsadded: result.rowsadded,
            rowsskipped: result.rowsskipped,
        }))
    }

    /** Save Table: commit validated data via Uploadfile endpoint */
    const handleSaveTable = async () => {
        if (!fileBase64 || !selectedFile || !rateTableId) return

        try {
            const response = await saveFileMutation.mutateAsync({
                ratetabletypeuid: String(rateTableId),
                fileBase64: fileBase64,
                fileName: selectedFile.name,
                editableby: editableby || undefined,
                isReplaceMode: editableby ? panelMode === 'bulkReplace' : true,
            })

            applySaveResult(response)
            setIsSaveSuccessful(true)
            toast.success(
                t(
                    'config.rateTables.toast.dataSaved',
                    'Rate table data saved successfully.'
                )
            )
            setValidationPhase('saved')
        } catch (error: unknown) {
            // 400 responses mean data was NOT saved to DB — still show stats for visibility
            const axiosError = error as {
                response?: { data?: Record<string, unknown> }
            }
            const errorData = axiosError?.response?.data
            if (errorData) {
                const result = extractSaveResult(errorData)
                if (
                    result.totalrowsuploaded > 0 ||
                    result.duplicateentries.length > 0
                ) {
                    applySaveResult(result)
                    setIsSaveSuccessful(false)
                    setValidationPhase('saved')
                    toast.error(
                        t(
                            'config.rateTables.toast.duplicateRows',
                            'Data not saved. Duplicate rows found. Please fix and re-upload.'
                        )
                    )
                    return
                }
            }
            toast.error(
                t(
                    'config.rateTables.toast.saveDataFailed',
                    'Failed to save rate table data. Please try again.'
                )
            )
        }
    }

    /** Split row handlers */
    const handleAddSplitRow = () => {
        setSplitRows((prev) => [
            ...prev,
            { id: crypto.randomUUID(), parameter: '', condition: '' },
        ])
    }

    const handleRemoveSplitRow = (id: string) => {
        setSplitRows((prev) =>
            prev.length > 1 ? prev.filter((r) => r.id !== id) : prev
        )
    }

    const handleSplitRowChange = (
        id: string,
        field: 'parameter' | 'condition',
        value: string
    ) => {
        setSplitRows((prev) =>
            prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
        )
    }

    const handleCheckSplits = async () => {
        const emptyRows = splitRows.filter((r) => !r.parameter || !r.condition)
        const detailUid =
            savedDetailUid ??
            (editingRateTable?.ratetabledetailuid
                ? String(editingRateTable.ratetabledetailuid)
                : null)
        if (emptyRows.length > 0) {
            toast.warning(
                t(
                    'config.rateTables.toast.fillFieldsFirst',
                    'Please fill in all parameter and condition fields before checking splits.'
                )
            )
            return
        }

        // Map split rows to API payload — look up ratetabledependencyuid from dependency data
        const spliton = splitRows.map((row, index) => {
            const dep = (
                dependencyData as RawRateTableDependency[] | undefined
            )?.find((d) => d.keyword === row.parameter)
            return {
                seq: index,
                condition: row.condition,
                ratetabledependencyuid: dep?.ratetabledependencyuid || '',
            }
        })

        try {
            const apiResponse = await saveSplitMutation.mutateAsync({
                ratetabletypeuid: rateTableId ? String(rateTableId) : null,
                ratetabledetailuid: detailUid,
                spliton,
            })

            setSplitSaveResult({
                message: 'Split configuration saved successfully.',
                savedSplits: [...splitRows],
                apiResponse,
            })
            setIsEditingSplit(false)
            toast.success(
                t(
                    'config.rateTables.toast.splitSaved',
                    'Split configuration saved successfully.'
                )
            )
        } catch (error) {
            console.error('Save split data failed:', error)
            toast.error(
                t(
                    'config.rateTables.toast.splitSaveFailed',
                    'Failed to save split configuration. Please try again.'
                )
            )
        }
    }

    const handleEditSplit = () => {
        setIsEditingSplit(true)
    }

    /** Download records by type */
    const handleDownloadRecords = async (
        recordsType: 'uploaded' | 'success' | 'failed'
    ) => {
        if (!batchId) return

        try {
            const base64Data = await downloadExcelMutation.mutateAsync({
                batchId,
                recordsType,
            })
            exportFile(
                base64Data,
                `${ratetablename || 'rate_table'}_${recordsType}.xlsx`
            )
            toast.success(
                t(
                    'config.rateTables.toast.recordsDownloaded',
                    '{{type}} records downloaded.'
                ).replace(
                    '{{type}}',
                    recordsType.charAt(0).toUpperCase() + recordsType.slice(1)
                )
            )
        } catch (error) {
            console.error('Download records failed:', error)
            toast.error(
                t(
                    'config.rateTables.toast.downloadRecordsFailed',
                    'Failed to download records. Please try again.'
                )
            )
        }
    }

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 Bytes'
        const k = 1024
        const sizes = ['Bytes', 'KB', 'MB', 'GB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    return {
        // Sub-step navigation
        activeSubStep,
        setActiveSubStep,
        visitedSteps,
        subSteps,

        // File state
        selectedFile,
        isDragging,
        validationPhase,
        validationStats,

        // Split state
        splitRows,
        parameterOptions,

        // Drag/drop handlers
        handleDragOver,
        handleDragLeave,
        handleDrop,
        handleFileChange,

        // Action handlers
        handleDownload,
        handleUploadAndValidate,
        handleCheckStatus,
        handleReupload,
        handleSaveTable,
        handleDownloadRecords,

        // Split handlers
        handleAddSplitRow,
        handleRemoveSplitRow,
        handleSplitRowChange,
        handleCheckSplits,
        handleEditSplit,

        // Split save state
        splitSaveResult,
        isEditingSplit,

        // Utility
        formatFileSize,

        // IDs from upload response (for view rate table & downstream APIs)
        savedTypeUid,
        savedDetailUid,
        isSaveSuccessful,

        // Loading states
        isTemplateDownloading: createTemplateMutation.isPending,
        isSaving: saveFileMutation.isPending,
        isRecordsDownloading: downloadExcelMutation.isPending,
        isSavingSplit: saveSplitMutation.isPending,
    }
}
