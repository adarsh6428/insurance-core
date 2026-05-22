/**
 * Shared Bulk Upload Flow Hook
 * Manages the file upload → validate → check status → save records flow.
 * Used by ListValuesTab, DependenciesTab, and DependencyListValuesTab.
 */

import { useState, useCallback, useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import {
    isValidExcelFile,
    normalizeStatusResponse,
    downloadBase64File,
    checkUploadStatus,
    downloadRecordsExcel,
    type BulkUploadRecordType,
} from '@/services/bulkUploadService'
import toast from '@/utils/toast'
import type {
    BulkUploadFlowState,
    BulkUploadResult,
    UseBulkUploadFlowOptions,
    UseBulkUploadFlowReturn,
} from '../types'

export function useBulkUploadFlow(
    options: UseBulkUploadFlowOptions
): UseBulkUploadFlowReturn {
    const {
        validateFn,
        uploadFn,
        onSaveSuccess,
        downloadFilePrefix = 'bulk_upload',
    } = options
    const { t } = useTranslation()
    const fileInputRef = useRef<HTMLInputElement>(null)

    // State
    const [uploadFlowState, setUploadFlowState] =
        useState<BulkUploadFlowState>('idle')
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [uploadBatchId, setUploadBatchId] = useState<string | number | null>(
        null
    )
    const [uploadResult, setUploadResult] = useState<BulkUploadResult | null>(
        null
    )
    const [uploadError, setUploadError] = useState<string>('')

    // Mutations
    const validateMutation = useMutation({
        mutationFn: (file: File) => validateFn(file),
        retry: false, // No retries - large file payloads exhaust memory on retry
    })

    const uploadMutation = useMutation({
        mutationFn: (file: File) => uploadFn(file),
        retry: false, // No retries - large file payloads exhaust memory on retry
    })

    const checkStatusMutation = useMutation({
        mutationFn: (batchId: string | number) => checkUploadStatus(batchId),
    })

    const downloadRecordsMutation = useMutation({
        mutationFn: ({
            batchId,
            recordsType,
        }: {
            batchId: string | number
            recordsType: BulkUploadRecordType
        }) => downloadRecordsExcel(batchId, recordsType),
        retry: false, // No retries - large download payloads exhaust memory on retry
    })

    // Handlers
    const handleUpload = useCallback(() => {
        fileInputRef.current?.click()
    }, [])

    const handleFileSelected = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0]
            if (!file) return

            if (!isValidExcelFile(file)) {
                toast.error(
                    t(
                        'config.addInput.invalidFileType',
                        'Please select a valid Excel file (.xlsx or .xls).'
                    )
                )
                if (fileInputRef.current) fileInputRef.current.value = ''
                return
            }

            setSelectedFile(file)
            setUploadFlowState('file_selected')
            setUploadResult(null)
            setUploadError('')
            setUploadBatchId(null)
            if (fileInputRef.current) fileInputRef.current.value = ''
        },
        [t]
    )

    const handleValidateFile = useCallback(async () => {
        if (!selectedFile) return
        setUploadFlowState('validating')
        try {
            const response = await validateMutation.mutateAsync(selectedFile)
            const batchId = response.response
            setUploadBatchId(batchId)
            setUploadFlowState('checking_status')
            toast.info(
                t(
                    'config.addInput.validationStarted',
                    'Validation started. Click "Check Status" to see results.'
                )
            )
        } catch {
            setUploadFlowState('error')
            setUploadError(
                t(
                    'config.addInput.validationFailed',
                    'File validation failed. Please try again.'
                )
            )
        }
    }, [selectedFile, validateMutation, t])

    const handleCheckStatus = useCallback(async () => {
        if (!uploadBatchId) return
        try {
            const response =
                await checkStatusMutation.mutateAsync(uploadBatchId)
            const normalized = normalizeStatusResponse(response.response)
            if (normalized.isComplete) {
                setUploadResult({
                    status: normalized.status,
                    totalRecords: normalized.totalRecords,
                    successRecords: normalized.successRecords,
                    failedRecords: normalized.failedRecords,
                    batchId: uploadBatchId,
                })
                setUploadFlowState('complete')

                if (normalized.isSuccess) {
                    toast.success(normalized.status)
                } else {
                    toast.error(normalized.status)
                }
            } else {
                toast.info(
                    t(
                        'config.addInput.stillProcessing',
                        'Still processing. Please check again in a moment.'
                    )
                )
            }
        } catch {
            setUploadFlowState('error')
            setUploadError(
                t(
                    'config.addInput.statusCheckFailed',
                    'Failed to check upload status.'
                )
            )
        }
    }, [uploadBatchId, checkStatusMutation, t])

    const resetUploadFlow = useCallback(() => {
        setUploadFlowState('idle')
        setSelectedFile(null)
        setUploadBatchId(null)
        setUploadResult(null)
        setUploadError('')
    }, [])

    const handleReupload = useCallback(() => {
        resetUploadFlow()
        fileInputRef.current?.click()
    }, [resetUploadFlow])

    const handleSaveRecords = useCallback(async () => {
        if (!selectedFile) return
        try {
            await uploadMutation.mutateAsync(selectedFile)
            toast.success(
                t('config.addInput.recordsSaved', 'Records saved successfully.')
            )
            resetUploadFlow()
            onSaveSuccess?.()
        } catch {
            toast.error(
                t(
                    'config.addInput.saveRecordsFailed',
                    'Failed to save records.'
                )
            )
        }
    }, [selectedFile, uploadMutation, t, resetUploadFlow, onSaveSuccess])

    const handleDownloadRecords = useCallback(
        async (recordsType: BulkUploadRecordType) => {
            if (!uploadBatchId) return
            try {
                const result = await downloadRecordsMutation.mutateAsync({
                    batchId: uploadBatchId,
                    recordsType,
                })
                if (result?.filebase64) {
                    downloadBase64File(
                        result.filebase64,
                        result.filename ||
                            `${downloadFilePrefix}_${recordsType}_${uploadBatchId}.xlsx`
                    )
                    toast.success(
                        t(
                            'config.addInput.recordsDownloaded',
                            'Records downloaded.'
                        )
                    )
                }
            } catch {
                toast.error(
                    t(
                        'config.addInput.recordsDownloadFailed',
                        'Failed to download records.'
                    )
                )
            }
        },
        [uploadBatchId, downloadRecordsMutation, t, downloadFilePrefix]
    )

    return {
        // State
        uploadFlowState,
        selectedFile,
        uploadBatchId,
        uploadResult,
        uploadError,

        // Refs
        fileInputRef,

        // Handlers
        handleUpload,
        handleFileSelected,
        handleValidateFile,
        handleCheckStatus,
        handleSaveRecords,
        handleDownloadRecords,
        handleReupload,

        // Mutation states
        isValidating: validateMutation.isPending,
        isCheckingStatus: checkStatusMutation.isPending,
        isSaving: uploadMutation.isPending,
        isDownloadingRecords: downloadRecordsMutation.isPending,
    }
}
