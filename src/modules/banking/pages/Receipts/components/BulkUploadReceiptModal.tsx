/**
 * BulkUploadReceiptModal - Premium bulk upload wizard for receipts
 *
 * Features:
 * - Multi-step wizard: TEMPLATE → UPLOAD → PROCESSING → COMPLETE
 * - Drag & drop file upload with validation
 * - Real-time processing status with polling
 * - Check Status button for manual refresh
 * - Error handling with retry options
 * - Full dark mode support
 */
import React, { useState, useCallback, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { logger } from '@/utils/logger'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/form-inputs/Select'
import {
    Upload,
    Download,
    FileSpreadsheet,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    FileUp,
    Loader2,
    ArrowRight,
    ArrowLeft,
    X,
    RefreshCw,
    FileDown,
    Info,
    Sparkles,
    Check,
    Clock,
    RotateCw,
    Eye,
} from 'lucide-react'
import ExcelJS from 'exceljs'
import { toast } from '@/utils/toast'
import {
    downloadBulkUploadTemplate,
    validateBulkUploadFile,
    uploadBulkUploadFile,
    checkUploadStatus,
    pollUploadStatus,
    downloadBase64File,
    downloadRecordsExcel,
    exportErrorsToCsv,
    isValidExcelFile,
    formatFileSize,
} from '@/services/bulkUploadService'
import type {
    BulkUploadError,
    BulkUploadStats,
    BulkUploadStatus,
    BulkUploadTypeCode,
} from '@/types/bulkUpload.types'

interface BulkUploadReceiptModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess?: () => void
    /** Upload type code - determines which template/API to use. Default: 'savereceipt' */
    uploadTypeCode?: BulkUploadTypeCode
    /** Modal title. Default: translated 'Bulk Upload Receipts' */
    title?: string
    /** Modal subtitle. Default: translated 'Import multiple receipts from Excel' */
    subtitle?: string
}

// Step configuration - clear labels for the wizard flow
const STEPS = [
    { id: 'template', label: 'Template', number: 1 },
    { id: 'upload', label: 'Upload', number: 2 },
    { id: 'processing', label: 'Processing', number: 3 },
    { id: 'complete', label: 'Complete', number: 4 },
]

// Processing sub-states for better UX
type ProcessingState = 'validating' | 'uploading' | 'polling' | 'idle'

export const BulkUploadReceiptModal: React.FC<BulkUploadReceiptModalProps> = ({
    isOpen,
    onClose,
    onSuccess,
    uploadTypeCode = 'savereceipt',
    title,
    subtitle,
}) => {
    const { t } = useTranslation()

    // Core state
    const [currentStep, setCurrentStep] = useState(0)
    const [highestStepReached, setHighestStepReached] = useState(0)
    const [status, setStatus] = useState<BulkUploadStatus>('idle')
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const [templateDownloaded, setTemplateDownloaded] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // Processing state
    const [processingState, setProcessingState] =
        useState<ProcessingState>('idle')
    const [uploadProgress, setUploadProgress] = useState(0)
    const [batchId, setBatchId] = useState<string | null>(null)
    const [lastChecked, setLastChecked] = useState<Date | null>(null)
    const [isCheckingStatus, setIsCheckingStatus] = useState(false)

    // Phase tracking for clear UI
    const [currentPhase, setCurrentPhase] = useState<
        'validation' | 'upload' | null
    >(null)
    const [nextRefreshIn, setNextRefreshIn] = useState<number>(0)
    const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null)

    // Results state
    const [validationErrors, setValidationErrors] = useState<BulkUploadError[]>(
        []
    )
    const [stats, setStats] = useState<BulkUploadStats | null>(null)
    const [errorMessage, setErrorMessage] = useState<string>('')
    const [downloadingType, setDownloadingType] = useState<
        'failed' | 'success' | 'all' | null
    >(null)

    // Preview state
    const [showPreview, setShowPreview] = useState(false)
    const [previewData, setPreviewData] = useState<{
        headers: string[]
        rows: string[][]
        sheetNames: string[]
        currentSheet: string
    } | null>(null)
    const [isLoadingPreview, setIsLoadingPreview] = useState(false)
    const [previewWorkbook, setPreviewWorkbook] =
        useState<ExcelJS.Workbook | null>(null)

    // Polling abort ref to prevent memory leaks and stop API calls when modal closes
    const pollingAbortRef = useRef(false)

    // Ref for auto-scroll to download button on failure
    const downloadSectionRef = useRef<HTMLDivElement>(null)

    // Cleanup effect - stop polling when modal closes or component unmounts
    useEffect(() => {
        if (!isOpen) {
            pollingAbortRef.current = true
            if (countdownRef.current) {
                clearInterval(countdownRef.current)
                countdownRef.current = null
            }
        }
        return () => {
            pollingAbortRef.current = true
            if (countdownRef.current) {
                clearInterval(countdownRef.current)
                countdownRef.current = null
            }
        }
    }, [isOpen])

    // Countdown timer effect
    useEffect(() => {
        if (nextRefreshIn > 0 && processingState === 'polling') {
            countdownRef.current = setInterval(() => {
                setNextRefreshIn((prev) => Math.max(0, prev - 1))
            }, 1000)

            return () => {
                if (countdownRef.current) {
                    clearInterval(countdownRef.current)
                    countdownRef.current = null
                }
            }
        }
    }, [nextRefreshIn > 0, processingState])

    // Auto-scroll to download section when there are failures on complete step
    useEffect(() => {
        if (
            currentStep === 3 &&
            stats?.invalidRecords &&
            stats.invalidRecords > 0 &&
            downloadSectionRef.current
        ) {
            // Small delay to ensure DOM is rendered
            setTimeout(() => {
                downloadSectionRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                })
            }, 300)
        }
    }, [currentStep, stats?.invalidRecords])

    // Reset all state when modal closes
    const resetState = useCallback(() => {
        // Signal any running polling to stop
        pollingAbortRef.current = true
        if (countdownRef.current) {
            clearInterval(countdownRef.current)
            countdownRef.current = null
        }

        setCurrentStep(0)
        setHighestStepReached(0)
        setStatus('idle')
        setSelectedFile(null)
        setUploadProgress(0)
        setValidationErrors([])
        setStats(null)
        setErrorMessage('')
        setTemplateDownloaded(false)
        setProcessingState('idle')
        setBatchId(null)
        setLastChecked(null)
        setIsCheckingStatus(false)
        setCurrentPhase(null)
        setNextRefreshIn(0)
        setShowPreview(false)
        setPreviewData(null)
        setPreviewWorkbook(null)
    }, [])

    // Helper to parse sheet data
    const parseSheetData = useCallback(
        (workbook: ExcelJS.Workbook, sheetName: string) => {
            const worksheet = workbook.getWorksheet(sheetName)
            if (!worksheet) return null

            const sheetNames = workbook.worksheets.map((ws) => ws.name)
            const rows: string[][] = []
            let headers: string[] = []

            worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
                const rowValues = row.values as (
                    | string
                    | number
                    | boolean
                    | Date
                    | null
                    | undefined
                )[]
                // ExcelJS row.values is 1-indexed, so slice from index 1
                const cells = rowValues.slice(1).map((cell) => {
                    if (cell === null || cell === undefined) return ''
                    if (cell instanceof Date) return cell.toLocaleDateString()
                    return String(cell)
                })

                if (rowNumber === 1) {
                    headers = cells
                } else if (rowNumber <= 51) {
                    // Limit to 50 data rows for preview
                    rows.push(cells)
                }
            })

            if (headers.length > 0) {
                return { headers, rows, sheetNames, currentSheet: sheetName }
            }
            return null
        },
        []
    )

    // Preview file handler - reads Excel and extracts data for display
    const handlePreviewFile = useCallback(async () => {
        if (!selectedFile) return

        setIsLoadingPreview(true)
        try {
            const arrayBuffer = await selectedFile.arrayBuffer()
            const workbook = new ExcelJS.Workbook()
            await workbook.xlsx.load(arrayBuffer)
            setPreviewWorkbook(workbook)

            const sheetNames = workbook.worksheets.map((ws) => ws.name)

            // Try to find the main data sheet
            // Priority 1: Look for sheets named "Values", "Data", "Template", "Sheet1"
            // Priority 2: Skip sheets that are likely lookup/reference data
            const prioritySheetNames = [
                'values',
                'data',
                'template',
                'sheet1',
                'upload',
            ]
            const skipSheetNames = [
                'lookup',
                'lookups',
                'dropdown',
                'reference',
                'list',
                'master',
                'config',
            ]

            let dataSheetName = sheetNames.find((name) =>
                prioritySheetNames.some(
                    (p) =>
                        name.toLowerCase() === p ||
                        name.toLowerCase().includes(p)
                )
            )

            if (!dataSheetName) {
                dataSheetName =
                    sheetNames.find(
                        (name) =>
                            !skipSheetNames.some((s) =>
                                name.toLowerCase().includes(s)
                            )
                    ) || sheetNames[0]
            }

            const data = parseSheetData(workbook, dataSheetName)

            if (data) {
                setPreviewData(data)
                setShowPreview(true)
            } else {
                toast.error(
                    t('bulkUpload.emptyFile', 'The file appears to be empty')
                )
            }
        } catch (error) {
            logger.error('BulkUploadReceiptModal', 'Preview error:', error)
            toast.error(t('bulkUpload.previewError', 'Failed to preview file'))
        } finally {
            setIsLoadingPreview(false)
        }
    }, [selectedFile, t, parseSheetData])

    // Handle sheet change in preview
    const handleSheetChange = useCallback(
        (sheetName: string) => {
            if (!previewWorkbook) return
            const data = parseSheetData(previewWorkbook, sheetName)
            if (data) {
                setPreviewData(data)
            }
        },
        [previewWorkbook, parseSheetData]
    )

    const handleClose = useCallback(() => {
        // Stop any ongoing polling immediately
        pollingAbortRef.current = true
        resetState()
        onClose()
    }, [onClose, resetState])

    // Navigate to a step and track highest reached
    const goToStep = useCallback((step: number) => {
        setCurrentStep(step)
        setHighestStepReached((prev) => Math.max(prev, step))
    }, [])

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            pollingAbortRef.current = true
        }
    }, [])

    // Download template handler
    const handleDownloadTemplate = useCallback(async () => {
        setStatus('downloading_template')
        try {
            const result = await downloadBulkUploadTemplate(uploadTypeCode)

            if (result && result.filebase64) {
                downloadBase64File(result.filebase64, result.filename)
                setTemplateDownloaded(true)
                toast.success(
                    t(
                        'bulkUpload.templateDownloaded',
                        'Template downloaded successfully'
                    )
                )
                // Auto-advance to upload step
                setTimeout(() => goToStep(1), 600)
            } else {
                throw new Error('Template file data not found in response')
            }
        } catch (error: unknown) {
            logger.error(
                'BulkUploadReceiptModal',
                'Download template error:',
                error
            )
            const message =
                error instanceof Error
                    ? error.message
                    : t(
                          'bulkUpload.templateError',
                          'Failed to download template'
                      )
            toast.error(message)
        } finally {
            setStatus('idle')
        }
    }, [t, goToStep, uploadTypeCode])

    // File selection handler
    const handleFileSelect = useCallback(
        (file: File) => {
            if (!isValidExcelFile(file)) {
                toast.error(
                    t(
                        'bulkUpload.invalidFileType',
                        'Please select a valid Excel file (.xlsx or .xls)'
                    )
                )
                return
            }

            const maxSize = 10 * 1024 * 1024 // 10MB
            if (file.size > maxSize) {
                toast.error(
                    t(
                        'bulkUpload.fileTooLarge',
                        'File size must be less than 10MB'
                    )
                )
                return
            }

            setSelectedFile(file)
            setValidationErrors([])
            setStats(null)
            setErrorMessage('')
        },
        [t]
    )

    // Drag and drop handlers
    const handleDragEnter = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(true)
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
    }, [])

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
    }, [])

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragging(false)

            const files = e.dataTransfer.files
            if (files && files.length > 0) {
                handleFileSelect(files[0])
            }
        },
        [handleFileSelect]
    )

    const handleInputChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const files = e.target.files
            if (files && files.length > 0) {
                handleFileSelect(files[0])
            }
        },
        [handleFileSelect]
    )

    // Check status manually - only updates display, doesn't control navigation
    // Navigation is handled by the main handleUpload flow
    const handleCheckStatus = useCallback(async () => {
        if (!batchId || isCheckingStatus) return

        setIsCheckingStatus(true)
        try {
            const statusResponse = await checkUploadStatus(batchId)

            if (statusResponse.statusCode === 200) {
                const response = statusResponse.response
                const totalRecords =
                    response.totalrecorduploaded ?? response.totalrecords ?? 0
                const successRecords =
                    response.successfulrecorduploaded ??
                    response.successrecords ??
                    0
                const failedRecords =
                    response.failedrecorduploaded ?? response.failedrecords ?? 0

                setStats({
                    totalRecords,
                    validRecords: successRecords,
                    invalidRecords: failedRecords,
                    successRate:
                        totalRecords > 0
                            ? Math.round((successRecords / totalRecords) * 100)
                            : 0,
                })
                setLastChecked(new Date())
            }
        } catch (error: unknown) {
            logger.error('BulkUploadReceiptModal', 'Check status error:', error)
            toast.error(
                t('bulkUpload.statusCheckError', 'Failed to check status')
            )
        } finally {
            setIsCheckingStatus(false)
        }
    }, [batchId, isCheckingStatus, t])

    // Main validate and upload flow
    const handleValidateAndUpload = useCallback(async () => {
        if (!selectedFile) return

        pollingAbortRef.current = false
        setStatus('validating')
        setProcessingState('validating')
        goToStep(2) // Move to processing step
        setUploadProgress(0)
        setValidationErrors([])
        setStats(null)
        setErrorMessage('')
        setBatchId(null)

        try {
            // Step 1: Submit file for validation
            setUploadProgress(10)
            const validateResponse = await validateBulkUploadFile(
                selectedFile,
                uploadTypeCode
            )

            if (validateResponse.statusCode !== 200) {
                if (
                    validateResponse.message &&
                    validateResponse.message.length > 0
                ) {
                    const errorMsg = validateResponse.message
                        .map((m) => m.value)
                        .join(', ')
                    throw new Error(errorMsg)
                }
                throw new Error(
                    validateResponse.statusMsg || 'Validation failed'
                )
            }

            const validateBatchId = String(validateResponse.response)
            setBatchId(validateBatchId)
            setUploadProgress(20)
            setProcessingState('polling')
            setCurrentPhase('validation')
            setNextRefreshIn(1) // Start with 1 second (progressive polling)

            // Step 2: Poll for validation status with progressive intervals
            const validationResult = await pollUploadStatus(
                validateBatchId,
                (_, normalized, _attempt, nextIntervalMs) => {
                    if (pollingAbortRef.current) return
                    const progress = Math.min(
                        20 +
                            (normalized.successRecords /
                                Math.max(normalized.totalRecords, 1)) *
                                25,
                        45
                    )
                    setUploadProgress(Math.round(progress))
                    setStats({
                        totalRecords: normalized.totalRecords,
                        validRecords: normalized.successRecords,
                        invalidRecords: normalized.failedRecords,
                        successRate:
                            normalized.totalRecords > 0
                                ? Math.round(
                                      (normalized.successRecords /
                                          normalized.totalRecords) *
                                          100
                                  )
                                : 0,
                    })
                    setLastChecked(new Date())
                    setNextRefreshIn(Math.ceil(nextIntervalMs / 1000)) // Use progressive interval
                },
                () => pollingAbortRef.current, // Abort callback - stops polling when modal closes
                60 // Max attempts
            )

            // If aborted (modal closed), exit early
            if (!validationResult) return

            if (pollingAbortRef.current) return

            setUploadProgress(50)
            setCurrentPhase(null) // Clear phase during transition
            setNextRefreshIn(0)
            setStats({
                totalRecords: validationResult.normalized.totalRecords,
                validRecords: validationResult.normalized.successRecords,
                invalidRecords: validationResult.normalized.failedRecords,
                successRate:
                    validationResult.normalized.totalRecords > 0
                        ? Math.round(
                              (validationResult.normalized.successRecords /
                                  validationResult.normalized.totalRecords) *
                                  100
                          )
                        : 0,
            })

            // Check validation result
            if (!validationResult.normalized.isSuccess) {
                setStatus('error')
                setProcessingState('idle')
                setErrorMessage(
                    t(
                        'bulkUpload.validationFailed',
                        'Validation completed with errors. Please fix and retry.'
                    )
                )
                return
            }

            // Step 3: Validation passed - now upload
            setStatus('processing')
            setProcessingState('uploading')
            setUploadProgress(55)

            const uploadResponse = await uploadBulkUploadFile(
                selectedFile,
                uploadTypeCode
            )

            if (uploadResponse.statusCode !== 200) {
                throw new Error(uploadResponse.statusMsg || 'Upload failed')
            }

            // Extract batch ID - API may return nested object or direct string
            const uploadBatchId =
                typeof uploadResponse.response === 'object'
                    ? String(
                          (uploadResponse.response as { response?: string })
                              ?.response || uploadResponse.response
                      )
                    : String(uploadResponse.response)

            setBatchId(uploadBatchId)
            setUploadProgress(60)
            setProcessingState('polling')
            setCurrentPhase('upload')
            setNextRefreshIn(1) // Start with 1 second (progressive polling)

            // Step 4: Poll for upload status with progressive intervals
            const uploadResult = await pollUploadStatus(
                uploadBatchId,
                (_, normalized, _attempt, nextIntervalMs) => {
                    if (pollingAbortRef.current) return
                    const progress = Math.min(
                        60 +
                            (normalized.successRecords /
                                Math.max(normalized.totalRecords, 1)) *
                                35,
                        95
                    )
                    setUploadProgress(Math.round(progress))
                    setStats({
                        totalRecords: normalized.totalRecords,
                        validRecords: normalized.successRecords,
                        invalidRecords: normalized.failedRecords,
                        successRate:
                            normalized.totalRecords > 0
                                ? Math.round(
                                      (normalized.successRecords /
                                          normalized.totalRecords) *
                                          100
                                  )
                                : 0,
                    })
                    setLastChecked(new Date())
                    setNextRefreshIn(Math.ceil(nextIntervalMs / 1000)) // Use progressive interval
                },
                () => pollingAbortRef.current, // Abort callback - stops polling when modal closes
                60 // Max attempts
            )

            // If aborted (modal closed), exit early
            if (!uploadResult || pollingAbortRef.current) return

            setUploadProgress(100)
            setCurrentPhase(null)
            setNextRefreshIn(0)
            setStats({
                totalRecords: uploadResult.normalized.totalRecords,
                validRecords: uploadResult.normalized.successRecords,
                invalidRecords: uploadResult.normalized.failedRecords,
                successRate:
                    uploadResult.normalized.totalRecords > 0
                        ? Math.round(
                              (uploadResult.normalized.successRecords /
                                  uploadResult.normalized.totalRecords) *
                                  100
                          )
                        : 100,
            })

            if (uploadResult.normalized.isSuccess) {
                setStatus('completed')
                setProcessingState('idle')
                goToStep(3) // Move to complete step
                toast.success(
                    t(
                        'bulkUpload.uploadSuccess',
                        'Records uploaded successfully'
                    )
                )
            } else {
                setStatus('error')
                setProcessingState('idle')
                setErrorMessage(
                    t(
                        'bulkUpload.uploadPartialError',
                        'Upload completed with some errors'
                    )
                )
            }
        } catch (error: unknown) {
            if (pollingAbortRef.current) return
            setStatus('error')
            setProcessingState('idle')
            const message =
                error instanceof Error
                    ? error.message
                    : t('bulkUpload.validationError', 'Validation failed')
            setErrorMessage(message)
            toast.error(message)
        }
    }, [selectedFile, t, goToStep, uploadTypeCode])

    // Export errors to CSV
    const handleExportErrors = useCallback(() => {
        if (validationErrors.length === 0) return
        exportErrorsToCsv(
            validationErrors,
            `receipt_upload_errors_${Date.now()}.csv`
        )
        toast.success(
            t('bulkUpload.errorsExported', 'Errors exported successfully')
        )
    }, [validationErrors, t])

    // Download records Excel from API (failed/success/all)
    const handleDownloadRecords = useCallback(
        async (recordsType: 'failed' | 'success' | 'all') => {
            if (!batchId || downloadingType) return

            setDownloadingType(recordsType)
            try {
                const result = await downloadRecordsExcel(batchId, recordsType)
                if (result && result.filebase64) {
                    downloadBase64File(result.filebase64, result.filename)
                    const successMessages = {
                        failed: t(
                            'bulkUpload.failedRecordsDownloaded',
                            'Failed records downloaded successfully'
                        ),
                        success: t(
                            'bulkUpload.successRecordsDownloaded',
                            'Success records downloaded successfully'
                        ),
                        all: t(
                            'bulkUpload.allRecordsDownloaded',
                            'All records downloaded successfully'
                        ),
                    }
                    toast.success(successMessages[recordsType])
                } else {
                    toast.error(
                        t(
                            'bulkUpload.downloadError',
                            'Could not download records'
                        )
                    )
                }
            } catch (error: unknown) {
                logger.error(
                    'BulkUploadReceiptModal',
                    `Download ${recordsType} records error:`,
                    error
                )
                const message =
                    error instanceof Error
                        ? error.message
                        : t(
                              'bulkUpload.downloadError',
                              'Failed to download records'
                          )
                toast.error(message)
            } finally {
                setDownloadingType(null)
            }
        },
        [batchId, downloadingType, t]
    )

    // Start over - go back to upload step (reset progress tracking)
    const handleStartOver = useCallback(() => {
        setStatus('idle')
        setSelectedFile(null)
        setValidationErrors([])
        setStats(null)
        setErrorMessage('')
        setProcessingState('idle')
        setBatchId(null)
        setLastChecked(null)
        setUploadProgress(0)
        setCurrentStep(1)
        setHighestStepReached(1) // Reset to upload step
    }, [])

    // Complete and close
    const handleComplete = useCallback(() => {
        onSuccess?.()
        handleClose()
    }, [onSuccess, handleClose])

    // Format time ago
    const formatTimeAgo = (date: Date): string => {
        const seconds = Math.floor(
            (new Date().getTime() - date.getTime()) / 1000
        )
        if (seconds < 60) return `${seconds}s ago`
        const minutes = Math.floor(seconds / 60)
        return `${minutes}m ago`
    }

    const isProcessing =
        processingState !== 'idle' ||
        status === 'validating' ||
        status === 'processing'

    // Custom header with step indicator
    const customHeader = (
        <>
            {/* Header */}
            <div className="relative overflow-hidden rounded-xl p-3 bg-linear-to-br from-primary-500 to-primary-600">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                <div className="relative flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                            <Upload className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h4 className="font-display text-base font-semibold text-white">
                                {title ||
                                    t(
                                        'bulkUpload.receiptTitle',
                                        'Bulk Upload Receipts'
                                    )}
                            </h4>
                            <p className="text-xs text-white/80 font-body">
                                {subtitle ||
                                    t(
                                        'bulkUpload.receiptSubtitle',
                                        'Import multiple receipts from Excel'
                                    )}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
                    >
                        <X className="w-4 h-4 text-white" />
                    </button>
                </div>
            </div>

            {/* Step Indicator */}
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30">
                <div className="flex items-center justify-between">
                    {STEPS.map((step, index) => {
                        const isCompleted = index < currentStep
                        const isCurrent = index === currentStep
                        // Allow clicking on any step that has been visited before (up to highestStepReached)
                        // But not during processing or on complete step
                        const isClickable =
                            !isProcessing &&
                            index <= highestStepReached &&
                            currentStep !== 3

                        return (
                            <React.Fragment key={step.id}>
                                <button
                                    onClick={() =>
                                        isClickable && goToStep(index)
                                    }
                                    disabled={!isClickable}
                                    className={clsx(
                                        'flex flex-col items-center gap-1 transition-all',
                                        isClickable
                                            ? 'cursor-pointer'
                                            : 'cursor-default'
                                    )}
                                >
                                    <div
                                        className={clsx(
                                            'w-8 h-8 rounded-lg flex items-center justify-center text-xs font-semibold transition-all',
                                            isCompleted &&
                                                'bg-emerald-500 text-white',
                                            isCurrent &&
                                                'bg-primary-600 text-white ring-2 ring-primary-100 dark:ring-primary-900-50',
                                            !isCompleted &&
                                                !isCurrent &&
                                                'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500'
                                        )}
                                    >
                                        {isCompleted ? (
                                            <Check className="w-4 h-4" />
                                        ) : (
                                            step.number
                                        )}
                                    </div>
                                    <span
                                        className={clsx(
                                            'text-2xs font-medium uppercase tracking-wide',
                                            isCurrent &&
                                                'text-primary-600 dark:text-primary-400',
                                            isCompleted &&
                                                'text-emerald-600 dark:text-emerald-400',
                                            !isCompleted &&
                                                !isCurrent &&
                                                'text-slate-400 dark:text-slate-500'
                                        )}
                                    >
                                        {step.label}
                                    </span>
                                </button>

                                {index < STEPS.length - 1 && (
                                    <div
                                        className={clsx(
                                            'flex-1 h-0.5 mx-2 rounded-full',
                                            index < currentStep
                                                ? 'bg-emerald-500'
                                                : 'bg-slate-200 dark:bg-slate-700'
                                        )}
                                    />
                                )}
                            </React.Fragment>
                        )
                    })}
                </div>
            </div>
        </>
    )

    // Footer content - styled consistently with LimitModal
    const footerContent = (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 pt-4">
            {/* Left side - Back button */}
            <div>
                {currentStep > 0 && currentStep < 2 && !isProcessing && (
                    <button
                        onClick={() => goToStep(currentStep - 1)}
                        className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2 text-sm font-medium rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t('common.back', 'Back')}
                    </button>
                )}
            </div>

            {/* Right side */}
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                {/* Cancel/Close button */}
                {currentStep !== 3 && !isProcessing && (
                    <button
                        onClick={handleClose}
                        className="px-5 py-2 border border-slate-300 dark:border-slate-600 rounded-full text-gray-700 dark:text-gray-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-sm"
                    >
                        {t('common.cancel', 'Cancel')}
                    </button>
                )}

                {/* Step 1: Next */}
                {currentStep === 0 && (
                    <button
                        onClick={() => goToStep(1)}
                        className="px-5 py-2 bg-linear-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white rounded-full font-medium transition-all duration-200 hover:shadow-lg flex items-center justify-center gap-2 text-sm"
                    >
                        {t('common.next', 'Next')}
                        <ArrowRight className="w-4 h-4" />
                    </button>
                )}

                {/* Step 2: Validate & Upload */}
                {currentStep === 1 && selectedFile && (
                    <button
                        onClick={handleValidateAndUpload}
                        className="px-5 py-2 bg-linear-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white rounded-full font-medium transition-all duration-200 hover:shadow-lg flex items-center justify-center gap-2 text-sm"
                    >
                        <CheckCircle2 className="w-4 h-4" />
                        {t('bulkUpload.validateUpload', 'Validate & Upload')}
                    </button>
                )}

                {/* Step 3: Error state actions */}
                {currentStep === 2 && status === 'error' && !isProcessing && (
                    <button
                        onClick={handleStartOver}
                        className="px-5 py-2 bg-linear-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white rounded-full font-medium transition-all duration-200 hover:shadow-lg flex items-center justify-center gap-2 text-sm"
                    >
                        <RefreshCw className="w-4 h-4" />
                        {t('bulkUpload.uploadNewFile', 'Upload New File')}
                    </button>
                )}

                {/* Step 4: Done */}
                {currentStep === 3 && (
                    <button
                        onClick={handleComplete}
                        className="px-5 py-2 bg-linear-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-full font-medium transition-all duration-200 hover:shadow-lg flex items-center justify-center gap-2 text-sm"
                    >
                        <CheckCircle2 className="w-4 h-4" />
                        {t('common.done', 'Done')}
                    </button>
                )}
            </div>
        </div>
    )

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={handleClose}
                size="xl"
                bordered
                customHeader={customHeader}
                footer={footerContent}
                rawFooter
                showCloseButton={false}
                closable={!isProcessing}
            >
                {/* Content - Fixed minimum height for consistent modal size */}
                <div className="min-h-[400px]">
                    {/* Step 1: Template */}
                    {currentStep === 0 && (
                        <div className="space-y-6">
                            <div className="text-center">
                                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-100 dark:bg-primary-900-30 mb-4">
                                    <FileSpreadsheet className="w-8 h-8 text-primary-600 dark:text-primary-400" />
                                </div>
                                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                                    {t(
                                        'bulkUpload.downloadTemplateTitle',
                                        'Download Upload Template'
                                    )}
                                </h3>
                                <p className="text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                                    {t(
                                        'bulkUpload.downloadTemplateDesc',
                                        'Start by downloading our Excel template. Fill it with your receipt data following the format guidelines.'
                                    )}
                                </p>
                            </div>

                            <div className="flex justify-center">
                                <button
                                    onClick={handleDownloadTemplate}
                                    disabled={status === 'downloading_template'}
                                    className={clsx(
                                        'flex items-center gap-3 px-8 py-4 rounded-xl',
                                        'bg-primary-600 hover:bg-primary-700 text-white font-medium',
                                        'shadow-lg shadow-primary-500-25 hover:shadow-xl hover:shadow-primary-500-30',
                                        'transition-all duration-200',
                                        'disabled:opacity-60 disabled:cursor-not-allowed'
                                    )}
                                >
                                    {status === 'downloading_template' ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <Download className="w-5 h-5" />
                                    )}
                                    {status === 'downloading_template'
                                        ? t(
                                              'bulkUpload.downloading',
                                              'Downloading...'
                                          )
                                        : t(
                                              'bulkUpload.downloadTemplate',
                                              'Download Excel Template'
                                          )}
                                </button>
                            </div>

                            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
                                <div className="flex items-start gap-3">
                                    <Info className="w-5 h-5 text-primary-500 shrink-0 mt-0.5" />
                                    <div className="text-sm text-slate-600 dark:text-slate-400">
                                        <p className="font-medium text-slate-700 dark:text-slate-300 mb-1">
                                            {t('bulkUpload.tip', 'Tips')}:
                                        </p>
                                        <ul className="list-disc list-inside space-y-1">
                                            <li>
                                                {t(
                                                    'bulkUpload.instruction1Desc',
                                                    'Keep column headers exactly as provided'
                                                )}
                                            </li>
                                            <li>
                                                {t(
                                                    'bulkUpload.instruction2Desc',
                                                    'Fill all mandatory fields marked with asterisk (*)'
                                                )}
                                            </li>
                                            <li>
                                                {t(
                                                    'bulkUpload.instruction3Desc',
                                                    'Use correct date (DD-MM-YYYY) and number formats'
                                                )}
                                            </li>
                                            <li>
                                                {t(
                                                    'bulkUpload.tipText',
                                                    'Maximum 500 records per upload'
                                                )}
                                            </li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {templateDownloaded && (
                                <div className="flex items-center justify-center gap-2 text-emerald-600 dark:text-emerald-400">
                                    <CheckCircle2 className="w-5 h-5" />
                                    <span className="text-sm font-medium">
                                        {t(
                                            'bulkUpload.templateDownloadedMoving',
                                            'Template downloaded! Moving to upload...'
                                        )}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Step 2: Upload */}
                    {currentStep === 1 && (
                        <div className="space-y-5">
                            {selectedFile ? (
                                <>
                                    {/* Selected File Card */}
                                    <div className="p-5 rounded-xl border-2 border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/20">
                                        <div className="flex items-center gap-4">
                                            <div className="w-14 h-14 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                                                <FileSpreadsheet className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-semibold text-slate-900 dark:text-white truncate">
                                                    {selectedFile.name}
                                                </h4>
                                                <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                                                    <span>
                                                        {formatFileSize(
                                                            selectedFile.size
                                                        )}
                                                    </span>
                                                    <span className="text-slate-300 dark:text-slate-600">
                                                        •
                                                    </span>
                                                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                                        <CheckCircle2 className="w-4 h-4" />
                                                        {t(
                                                            'bulkUpload.readyToUpload',
                                                            'Ready to upload'
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={handlePreviewFile}
                                                    disabled={isLoadingPreview}
                                                    className="p-2 rounded-xl text-primary-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors disabled:opacity-50"
                                                    title={t(
                                                        'bulkUpload.previewFile',
                                                        'Preview file'
                                                    )}
                                                >
                                                    {isLoadingPreview ? (
                                                        <Loader2 className="w-5 h-5 animate-spin" />
                                                    ) : (
                                                        <Eye className="w-5 h-5" />
                                                    )}
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        setSelectedFile(null)
                                                    }
                                                    className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                                                >
                                                    <X className="w-5 h-5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* What happens next */}
                                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                                        <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                                            <Info className="w-4 h-4 text-primary-500" />
                                            {t(
                                                'bulkUpload.whatHappensNext',
                                                'What happens next?'
                                            )}
                                        </h4>
                                        <div className="space-y-2.5">
                                            <div className="flex items-start gap-3">
                                                <div className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900-40 flex items-center justify-center shrink-0 mt-0.5">
                                                    <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                                                        1
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                        {t(
                                                            'bulkUpload.step1Validation',
                                                            'Validation'
                                                        )}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'bulkUpload.step1ValidationDesc',
                                                            'We check your data for errors and format issues'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-start gap-3">
                                                <div className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900-40 flex items-center justify-center shrink-0 mt-0.5">
                                                    <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                                                        2
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                        {t(
                                                            'bulkUpload.step2Processing',
                                                            'Processing'
                                                        )}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'bulkUpload.step2ProcessingDesc',
                                                            'Valid records are created in the system'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-start gap-3">
                                                <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center shrink-0 mt-0.5">
                                                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                        {t(
                                                            'bulkUpload.step3Complete',
                                                            'Complete'
                                                        )}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'bulkUpload.step3CompleteDesc',
                                                            'Review results and download error report if needed'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Quick tips */}
                                    <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                        <p className="text-sm text-amber-700 dark:text-amber-300">
                                            {t(
                                                'bulkUpload.uploadTip',
                                                'Make sure all mandatory fields are filled and date formats are correct (DD-MM-YYYY) before uploading.'
                                            )}
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <>
                                    {/* Drop Zone */}
                                    <label
                                        onDragEnter={handleDragEnter}
                                        onDragLeave={handleDragLeave}
                                        onDragOver={handleDragOver}
                                        onDrop={handleDrop}
                                        className={clsx(
                                            'flex flex-col items-center justify-center min-h-[200px] p-8',
                                            'rounded-xl border-2 border-dashed cursor-pointer transition-all',
                                            isDragging
                                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900-20 scale-[1.02]'
                                                : 'border-slate-300 dark:border-slate-600 hover:border-primary-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                        )}
                                    >
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept=".xlsx,.xls"
                                            onChange={handleInputChange}
                                            className="sr-only"
                                        />

                                        <div
                                            className={clsx(
                                                'w-14 h-14 rounded-2xl mb-4 flex items-center justify-center transition-all',
                                                isDragging
                                                    ? 'bg-primary-100 dark:bg-primary-900-40'
                                                    : 'bg-slate-100 dark:bg-slate-700'
                                            )}
                                        >
                                            <FileUp
                                                className={clsx(
                                                    'w-7 h-7 transition-colors',
                                                    isDragging
                                                        ? 'text-primary-600 dark:text-primary-400'
                                                        : 'text-slate-400'
                                                )}
                                            />
                                        </div>

                                        <p className="text-base font-medium text-slate-900 dark:text-white mb-1">
                                            {isDragging
                                                ? t(
                                                      'bulkUpload.dropHere',
                                                      'Drop your file here'
                                                  )
                                                : t(
                                                      'bulkUpload.dragDrop',
                                                      'Drag and drop your Excel file'
                                                  )}
                                        </p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                                            {t(
                                                'bulkUpload.orBrowse',
                                                'or click to browse from your computer'
                                            )}
                                        </p>

                                        <div className="flex items-center gap-3 text-xs text-slate-400">
                                            <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-700">
                                                .xlsx
                                            </span>
                                            <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-700">
                                                .xls
                                            </span>
                                            <span>
                                                {t(
                                                    'bulkUpload.maxSize',
                                                    'Max 10MB'
                                                )}
                                            </span>
                                        </div>
                                    </label>

                                    {/* Upload Guidelines */}
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                                            <div className="flex items-center gap-2 mb-2">
                                                <FileSpreadsheet className="w-4 h-4 text-primary-500" />
                                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                    {t(
                                                        'bulkUpload.supportedFormats',
                                                        'Supported Formats'
                                                    )}
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'bulkUpload.excelFormats',
                                                    'Excel files (.xlsx, .xls) up to 10MB with max 500 records'
                                                )}
                                            </p>
                                        </div>
                                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Download className="w-4 h-4 text-primary-500" />
                                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                    {t(
                                                        'bulkUpload.needTemplate',
                                                        'Need Template?'
                                                    )}
                                                </span>
                                            </div>
                                            <button
                                                onClick={() => goToStep(0)}
                                                className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                                            >
                                                {t(
                                                    'bulkUpload.goBackToDownload',
                                                    'Go back to download template'
                                                )}
                                            </button>
                                        </div>
                                        {/* Tips */}
                                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Info className="w-4 h-4 text-primary-500" />
                                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                    {t(
                                                        'bulkUpload.quickTips',
                                                        'Quick Tips'
                                                    )}
                                                </span>
                                            </div>
                                            <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1 list-disc list-inside">
                                                <li>
                                                    {t(
                                                        'bulkUpload.tip1',
                                                        'Do not modify column headers from template'
                                                    )}
                                                </li>
                                                <li>
                                                    {t(
                                                        'bulkUpload.tip2',
                                                        'Use DD-MM-YYYY format for all dates'
                                                    )}
                                                </li>
                                                <li>
                                                    {t(
                                                        'bulkUpload.tip3',
                                                        'Leave optional fields empty if not applicable'
                                                    )}
                                                </li>
                                            </ul>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {/* Step 3: Processing */}
                    {currentStep === 2 && (
                        <div className="space-y-6">
                            {/* Processing in progress */}
                            {isProcessing && (
                                <div className="flex flex-col items-center justify-center py-8">
                                    <div className="relative mb-6">
                                        <div className="w-20 h-20 rounded-2xl bg-primary-100 dark:bg-primary-900-30 flex items-center justify-center">
                                            <Loader2 className="w-10 h-10 text-primary-600 dark:text-primary-400 animate-spin" />
                                        </div>
                                    </div>

                                    {/* Phase indicator with step info */}
                                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                                        {processingState === 'validating' &&
                                            t(
                                                'bulkUpload.validatingFile',
                                                'Validating your file...'
                                            )}
                                        {processingState === 'uploading' &&
                                            t(
                                                'bulkUpload.uploadingRecords',
                                                'Uploading records...'
                                            )}
                                        {processingState === 'polling' &&
                                            currentPhase === 'validation' && (
                                                <span className="flex items-center justify-center gap-2">
                                                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-xs font-bold">
                                                        1
                                                    </span>
                                                    {t(
                                                        'bulkUpload.validatingData',
                                                        'Validating your data...'
                                                    )}
                                                </span>
                                            )}
                                        {processingState === 'polling' &&
                                            currentPhase === 'upload' && (
                                                <span className="flex items-center justify-center gap-2">
                                                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 text-xs font-bold">
                                                        2
                                                    </span>
                                                    {t(
                                                        'bulkUpload.savingToDatabase',
                                                        'Saving to database...'
                                                    )}
                                                </span>
                                            )}
                                    </h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
                                        {processingState === 'validating' &&
                                            t(
                                                'bulkUpload.pleaseWait',
                                                'Please wait while we check your data'
                                            )}
                                        {processingState === 'uploading' &&
                                            t(
                                                'bulkUpload.savingRecords',
                                                'Saving records to the system'
                                            )}
                                        {processingState === 'polling' &&
                                            currentPhase === 'validation' &&
                                            t(
                                                'bulkUpload.checkingDataValidity',
                                                'Checking if all records are valid'
                                            )}
                                        {processingState === 'polling' &&
                                            currentPhase === 'upload' &&
                                            t(
                                                'bulkUpload.creatingRecords',
                                                'Creating receipts in the system'
                                            )}
                                    </p>

                                    {batchId && (
                                        <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">
                                            {t(
                                                'bulkUpload.batchId',
                                                'Batch ID'
                                            )}
                                            : {batchId}
                                        </p>
                                    )}

                                    {/* Progress Bar */}
                                    <div className="w-full max-w-sm">
                                        <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-primary-600 rounded-full transition-all duration-500 ease-out"
                                                style={{
                                                    width: `${uploadProgress}%`,
                                                }}
                                            />
                                        </div>
                                        <p className="text-xs text-slate-500 text-center mt-2">
                                            {uploadProgress}%
                                        </p>
                                        {/* Polling indicator with countdown and manual check button */}
                                        {processingState === 'polling' && (
                                            <div className="flex items-center justify-center gap-3 mt-3">
                                                <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-primary-500 animate-pulse" />
                                                    <span>
                                                        {nextRefreshIn > 0
                                                            ? t(
                                                                  'bulkUpload.nextCheckIn',
                                                                  'Next check in {{seconds}}s',
                                                                  {
                                                                      seconds:
                                                                          nextRefreshIn,
                                                                  }
                                                              )
                                                            : t(
                                                                  'bulkUpload.checkingNow',
                                                                  'Checking...'
                                                              )}
                                                    </span>
                                                </div>
                                                <span className="text-slate-300 dark:text-slate-600">
                                                    |
                                                </span>
                                                <button
                                                    onClick={handleCheckStatus}
                                                    disabled={isCheckingStatus}
                                                    className={clsx(
                                                        'inline-flex items-center gap-1 px-2 py-1 text-xs rounded-lg',
                                                        'text-primary-600 dark:text-primary-400',
                                                        'hover:bg-primary-50 dark:hover:bg-primary-900-20',
                                                        'transition-colors disabled:opacity-50'
                                                    )}
                                                    title={t(
                                                        'bulkUpload.manualCheck',
                                                        'Check now'
                                                    )}
                                                >
                                                    {isCheckingStatus ? (
                                                        <Loader2 className="w-3 h-3 animate-spin" />
                                                    ) : (
                                                        <RotateCw className="w-3 h-3" />
                                                    )}
                                                    {t(
                                                        'bulkUpload.checkNow',
                                                        'Check now'
                                                    )}
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Stats during processing */}
                                    {stats && stats.totalRecords > 0 && (
                                        <div className="mt-6 grid grid-cols-3 gap-3 w-full max-w-sm">
                                            <div className="text-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                                                <p className="text-lg font-bold text-slate-900 dark:text-white">
                                                    {stats.totalRecords}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {t(
                                                        'bulkUpload.total',
                                                        'Total'
                                                    )}
                                                </p>
                                            </div>
                                            <div className="text-center p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20">
                                                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                                                    {stats.validRecords}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {t(
                                                        'bulkUpload.success',
                                                        'Success'
                                                    )}
                                                </p>
                                            </div>
                                            <div className="text-center p-3 rounded-xl bg-rose-50 dark:bg-rose-900/20">
                                                <p className="text-lg font-bold text-rose-600 dark:text-rose-400">
                                                    {stats.invalidRecords}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {t(
                                                        'bulkUpload.failed',
                                                        'Failed'
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Last checked */}
                                    {lastChecked && (
                                        <p className="text-xs text-slate-400 mt-4 flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            {t(
                                                'bulkUpload.lastChecked',
                                                'Last checked'
                                            )}
                                            : {formatTimeAgo(lastChecked)}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Error state with stats */}
                            {status === 'error' && !isProcessing && (
                                <div className="space-y-6">
                                    <div className="flex flex-col items-center justify-center py-4">
                                        <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center mb-4">
                                            <XCircle className="w-8 h-8 text-rose-600 dark:text-rose-400" />
                                        </div>
                                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                                            {t(
                                                'bulkUpload.processingFailed',
                                                'Processing Failed'
                                            )}
                                        </h3>
                                        <p className="text-sm text-slate-500 dark:text-slate-400 text-center max-w-sm">
                                            {errorMessage ||
                                                t(
                                                    'bulkUpload.genericError',
                                                    'An error occurred while processing your file.'
                                                )}
                                        </p>
                                    </div>

                                    {/* Stats if available */}
                                    {stats && (
                                        <div className="grid grid-cols-4 gap-3">
                                            <StatsCard
                                                label={t(
                                                    'bulkUpload.total',
                                                    'Total'
                                                )}
                                                value={stats.totalRecords}
                                                variant="neutral"
                                            />
                                            <StatsCard
                                                label={t(
                                                    'bulkUpload.valid',
                                                    'Valid'
                                                )}
                                                value={stats.validRecords}
                                                variant="success"
                                            />
                                            <StatsCard
                                                label={t(
                                                    'bulkUpload.errors',
                                                    'Errors'
                                                )}
                                                value={stats.invalidRecords}
                                                variant="error"
                                            />
                                            <StatsCard
                                                label={t(
                                                    'bulkUpload.rate',
                                                    'Rate'
                                                )}
                                                value={`${stats.successRate}%`}
                                                variant={
                                                    stats.successRate >= 80
                                                        ? 'success'
                                                        : 'warning'
                                                }
                                            />
                                        </div>
                                    )}

                                    {/* Batch ID and check status */}
                                    {batchId && (
                                        <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                                            <div>
                                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'bulkUpload.batchId',
                                                        'Batch ID'
                                                    )}
                                                    :{' '}
                                                    <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                                                        {batchId}
                                                    </span>
                                                </p>
                                                {lastChecked && (
                                                    <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                                                        <Clock className="w-3 h-3" />
                                                        {t(
                                                            'bulkUpload.lastChecked',
                                                            'Last checked'
                                                        )}
                                                        :{' '}
                                                        {formatTimeAgo(
                                                            lastChecked
                                                        )}
                                                    </p>
                                                )}
                                            </div>
                                            <button
                                                onClick={handleCheckStatus}
                                                disabled={isCheckingStatus}
                                                className={clsx(
                                                    'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium',
                                                    'bg-primary-100 dark:bg-primary-900-30 text-primary-700 dark:text-primary-300',
                                                    'hover:bg-primary-200 dark:hover:bg-primary-900-50 transition-colors',
                                                    'disabled:opacity-60'
                                                )}
                                            >
                                                {isCheckingStatus ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <RotateCw className="w-4 h-4" />
                                                )}
                                                {t(
                                                    'bulkUpload.checkStatus',
                                                    'Check Status'
                                                )}
                                            </button>
                                        </div>
                                    )}

                                    {/* Errors Table */}
                                    {validationErrors.length > 0 && (
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <h4 className="font-medium text-slate-900 dark:text-white">
                                                    {t(
                                                        'bulkUpload.validationErrors',
                                                        'Validation Errors'
                                                    )}
                                                    <span className="ml-2 text-sm text-slate-500">
                                                        (
                                                        {
                                                            validationErrors.length
                                                        }
                                                        )
                                                    </span>
                                                </h4>
                                                <button
                                                    onClick={handleExportErrors}
                                                    className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                                                >
                                                    <FileDown className="w-4 h-4" />
                                                    {t(
                                                        'bulkUpload.exportErrors',
                                                        'Export CSV'
                                                    )}
                                                </button>
                                            </div>

                                            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                                                <div className="max-h-[200px] overflow-auto">
                                                    <table className="w-full text-sm">
                                                        <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800">
                                                            <tr>
                                                                <th className="px-4 py-2 text-left font-medium text-slate-600 dark:text-slate-400 w-16">
                                                                    Row
                                                                </th>
                                                                <th className="px-4 py-2 text-left font-medium text-slate-600 dark:text-slate-400">
                                                                    Field
                                                                </th>
                                                                <th className="px-4 py-2 text-left font-medium text-slate-600 dark:text-slate-400">
                                                                    Error
                                                                </th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                                            {validationErrors
                                                                .slice(0, 50)
                                                                .map(
                                                                    (
                                                                        error,
                                                                        index
                                                                    ) => (
                                                                        <tr
                                                                            key={
                                                                                index
                                                                            }
                                                                            className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                                                        >
                                                                            <td className="px-4 py-2 text-slate-600 dark:text-slate-400">
                                                                                {
                                                                                    error.row
                                                                                }
                                                                            </td>
                                                                            <td className="px-4 py-2 font-medium text-slate-900 dark:text-white">
                                                                                {error.field ||
                                                                                    error.column}
                                                                            </td>
                                                                            <td className="px-4 py-2 text-rose-600 dark:text-rose-400">
                                                                                {
                                                                                    error.message
                                                                                }
                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>

                                            <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl">
                                                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                                <p className="text-sm text-amber-700 dark:text-amber-300">
                                                    {t(
                                                        'bulkUpload.fixErrorsWarning',
                                                        'Please fix the errors in your Excel file and upload again.'
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Step 4: Complete */}
                    {currentStep === 3 && (
                        <div className="space-y-6">
                            {/* Status Header Card */}
                            <div
                                className={clsx(
                                    'p-6 rounded-2xl border text-center',
                                    stats &&
                                        stats.invalidRecords > 0 &&
                                        stats.validRecords === 0
                                        ? 'bg-linear-to-br from-rose-50 to-rose-100/50 dark:from-rose-900/20 dark:to-rose-900/10 border-rose-200 dark:border-rose-800'
                                        : stats && stats.invalidRecords > 0
                                          ? 'bg-linear-to-br from-amber-50 to-amber-100/50 dark:from-amber-900/20 dark:to-amber-900/10 border-amber-200 dark:border-amber-800'
                                          : 'bg-linear-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-900/20 dark:to-emerald-900/10 border-emerald-200 dark:border-emerald-800'
                                )}
                            >
                                {/* Icon */}
                                <div className="relative inline-flex mb-4">
                                    {stats &&
                                    stats.invalidRecords > 0 &&
                                    stats.validRecords === 0 ? (
                                        <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center shadow-lg shadow-rose-200/50 dark:shadow-rose-900/30">
                                            <XCircle className="w-8 h-8 text-rose-600 dark:text-rose-400" />
                                        </div>
                                    ) : stats && stats.invalidRecords > 0 ? (
                                        <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center shadow-lg shadow-amber-200/50 dark:shadow-amber-900/30">
                                            <AlertTriangle className="w-8 h-8 text-amber-600 dark:text-amber-400" />
                                        </div>
                                    ) : (
                                        <>
                                            <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center shadow-lg shadow-emerald-200/50 dark:shadow-emerald-900/30">
                                                <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                                            </div>
                                            <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-secondary-400 flex items-center justify-center animate-bounce shadow-lg">
                                                <Sparkles className="w-3 h-3 text-white" />
                                            </div>
                                        </>
                                    )}
                                </div>

                                {/* Title */}
                                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-1">
                                    {stats &&
                                    stats.invalidRecords > 0 &&
                                    stats.validRecords === 0
                                        ? t(
                                              'bulkUpload.uploadFailed',
                                              'Upload Failed'
                                          )
                                        : stats && stats.invalidRecords > 0
                                          ? t(
                                                'bulkUpload.uploadPartialSuccess',
                                                'Upload Completed with Errors'
                                            )
                                          : t(
                                                'bulkUpload.uploadComplete',
                                                'Upload Complete!'
                                            )}
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                    {stats &&
                                    stats.invalidRecords > 0 &&
                                    stats.validRecords === 0
                                        ? t(
                                              'bulkUpload.uploadFailedDesc',
                                              'All records failed to process.'
                                          )
                                        : stats && stats.invalidRecords > 0
                                          ? t(
                                                'bulkUpload.uploadPartialSuccessDesc',
                                                'Some records had errors.'
                                            )
                                          : t(
                                                'bulkUpload.uploadCompleteDesc',
                                                'All receipts have been processed.'
                                            )}
                                </p>
                            </div>

                            {/* Stats Grid */}
                            {stats && (
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-center">
                                        <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                            {stats.totalRecords}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                            {t(
                                                'bulkUpload.totalRecords',
                                                'Total'
                                            )}
                                        </p>
                                    </div>
                                    <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-center">
                                        <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                            {stats.validRecords}
                                        </p>
                                        <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 flex items-center justify-center gap-1">
                                            <CheckCircle2 className="w-3 h-3" />
                                            {t('bulkUpload.success', 'Success')}
                                        </p>
                                    </div>
                                    <div
                                        className={clsx(
                                            'p-4 rounded-xl border text-center',
                                            stats.invalidRecords > 0
                                                ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800'
                                                : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                                        )}
                                    >
                                        <p
                                            className={clsx(
                                                'text-2xl font-bold',
                                                stats.invalidRecords > 0
                                                    ? 'text-rose-600 dark:text-rose-400'
                                                    : 'text-slate-400 dark:text-slate-500'
                                            )}
                                        >
                                            {stats.invalidRecords}
                                        </p>
                                        <p
                                            className={clsx(
                                                'text-xs mt-1 flex items-center justify-center gap-1',
                                                stats.invalidRecords > 0
                                                    ? 'text-rose-600 dark:text-rose-400'
                                                    : 'text-slate-400 dark:text-slate-500'
                                            )}
                                        >
                                            <XCircle className="w-3 h-3" />
                                            {t('bulkUpload.failed', 'Failed')}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Download Records Section */}
                            {stats && batchId && (
                                <div
                                    ref={downloadSectionRef}
                                    className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700"
                                >
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="w-9 h-9 rounded-xl bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center">
                                            <FileDown className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                {t(
                                                    'bulkUpload.downloadRecords',
                                                    'Download Records'
                                                )}
                                            </h4>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'bulkUpload.downloadRecordsDesc',
                                                    'Export processed records to Excel'
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {/* Download All */}
                                        <button
                                            onClick={() =>
                                                handleDownloadRecords('all')
                                            }
                                            disabled={!!downloadingType}
                                            className={clsx(
                                                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium',
                                                'bg-primary-600 hover:bg-primary-700 text-white',
                                                'shadow-xs hover:shadow transition-all',
                                                'disabled:opacity-60 disabled:cursor-not-allowed'
                                            )}
                                        >
                                            {downloadingType === 'all' ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                    {t(
                                                        'bulkUpload.downloading',
                                                        'Downloading...'
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    <Download className="w-4 h-4" />
                                                    {t(
                                                        'bulkUpload.downloadAll',
                                                        'All Records'
                                                    )}
                                                </>
                                            )}
                                        </button>

                                        {/* Download Success */}
                                        {stats.validRecords > 0 && (
                                            <button
                                                onClick={() =>
                                                    handleDownloadRecords(
                                                        'success'
                                                    )
                                                }
                                                disabled={!!downloadingType}
                                                className={clsx(
                                                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium',
                                                    'bg-emerald-600 hover:bg-emerald-700 text-white',
                                                    'shadow-xs hover:shadow transition-all',
                                                    'disabled:opacity-60 disabled:cursor-not-allowed'
                                                )}
                                            >
                                                {downloadingType ===
                                                'success' ? (
                                                    <>
                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                        {t(
                                                            'bulkUpload.downloading',
                                                            'Downloading...'
                                                        )}
                                                    </>
                                                ) : (
                                                    <>
                                                        <CheckCircle2 className="w-4 h-4" />
                                                        {t(
                                                            'bulkUpload.downloadSuccess',
                                                            'Success'
                                                        )}{' '}
                                                        ({stats.validRecords})
                                                    </>
                                                )}
                                            </button>
                                        )}

                                        {/* Download Failed */}
                                        {stats.invalidRecords > 0 && (
                                            <button
                                                onClick={() =>
                                                    handleDownloadRecords(
                                                        'failed'
                                                    )
                                                }
                                                disabled={!!downloadingType}
                                                className={clsx(
                                                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium',
                                                    'bg-rose-600 hover:bg-rose-700 text-white',
                                                    'shadow-xs hover:shadow transition-all',
                                                    'disabled:opacity-60 disabled:cursor-not-allowed'
                                                )}
                                            >
                                                {downloadingType ===
                                                'failed' ? (
                                                    <>
                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                        {t(
                                                            'bulkUpload.downloading',
                                                            'Downloading...'
                                                        )}
                                                    </>
                                                ) : (
                                                    <>
                                                        <XCircle className="w-4 h-4" />
                                                        {t(
                                                            'bulkUpload.downloadFailed',
                                                            'Failed'
                                                        )}{' '}
                                                        ({stats.invalidRecords})
                                                    </>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Batch ID Footer */}
                            {batchId && (
                                <div className="flex items-center justify-center gap-2 text-xs text-slate-400 dark:text-slate-500">
                                    <span>
                                        {t('bulkUpload.batchId', 'Batch ID')}:
                                    </span>
                                    <code className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">
                                        {batchId}
                                    </code>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </Modal>

            {/* Preview Modal */}
            {showPreview &&
                previewData &&
                createPortal(
                    <>
                        <div
                            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[10002]"
                            onClick={() => setShowPreview(false)}
                        />
                        <div className="fixed inset-0 z-[10003] flex items-center justify-center p-4">
                            <div
                                className={clsx(
                                    'w-full max-w-5xl bg-white dark:bg-slate-900',
                                    'rounded-2xl shadow-2xl overflow-hidden',
                                    'flex flex-col max-h-[85vh]',
                                    'border border-slate-200 dark:border-slate-700',
                                    'animate-fade-in'
                                )}
                                onClick={(e) => e.stopPropagation()}
                            >
                                {/* Preview Header */}
                                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 rounded-xl bg-primary-100 dark:bg-primary-900-30">
                                            <Eye className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                                                {t(
                                                    'bulkUpload.filePreview',
                                                    'File Preview'
                                                )}
                                            </h3>
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                {selectedFile?.name} •{' '}
                                                {previewData.rows.length}{' '}
                                                {t(
                                                    'bulkUpload.rowsShown',
                                                    'rows shown'
                                                )}{' '}
                                                {previewData.rows.length >=
                                                    50 &&
                                                    t(
                                                        'bulkUpload.maxRows',
                                                        '(max 50)'
                                                    )}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {/* Sheet Selector */}
                                        {previewData.sheetNames.length > 1 && (
                                            <Select
                                                value={previewData.currentSheet}
                                                onChange={(val) =>
                                                    handleSheetChange(
                                                        val as string
                                                    )
                                                }
                                                options={previewData.sheetNames.map(
                                                    (name) => ({
                                                        value: name,
                                                        label: name,
                                                    })
                                                )}
                                                size="sm"
                                                placeholder={
                                                    previewData.currentSheet
                                                }
                                            />
                                        )}
                                        <button
                                            onClick={() =>
                                                setShowPreview(false)
                                            }
                                            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                        >
                                            <X className="w-5 h-5 text-slate-500" />
                                        </button>
                                    </div>
                                </div>

                                {/* Preview Table */}
                                <div className="flex-1 overflow-auto p-4">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm border-collapse">
                                            <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800">
                                                <tr>
                                                    <th className="px-3 py-2 text-left font-medium text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700 whitespace-nowrap">
                                                        #
                                                    </th>
                                                    {previewData.headers.map(
                                                        (header, idx) => (
                                                            <th
                                                                key={idx}
                                                                className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 whitespace-nowrap"
                                                            >
                                                                {header ||
                                                                    `Column ${idx + 1}`}
                                                            </th>
                                                        )
                                                    )}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                {previewData.rows.map(
                                                    (row, rowIdx) => (
                                                        <tr
                                                            key={rowIdx}
                                                            className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                                        >
                                                            <td className="px-3 py-2 text-slate-400 dark:text-slate-500 whitespace-nowrap">
                                                                {rowIdx + 1}
                                                            </td>
                                                            {previewData.headers.map(
                                                                (_, colIdx) => (
                                                                    <td
                                                                        key={
                                                                            colIdx
                                                                        }
                                                                        className="px-3 py-2 text-slate-700 dark:text-slate-300 whitespace-nowrap max-w-[200px] truncate"
                                                                        title={
                                                                            row[
                                                                                colIdx
                                                                            ] ||
                                                                            ''
                                                                        }
                                                                    >
                                                                        {row[
                                                                            colIdx
                                                                        ] ||
                                                                            '-'}
                                                                    </td>
                                                                )
                                                            )}
                                                        </tr>
                                                    )
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Preview Footer */}
                                <div className="flex items-center justify-end px-6 py-4 border-t border-slate-200 dark:border-slate-700">
                                    <button
                                        onClick={() => setShowPreview(false)}
                                        className="px-5 py-2 text-sm font-medium rounded-full bg-primary-600 hover:bg-primary-700 text-white transition-colors"
                                    >
                                        {t('common.close', 'Close')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </>,
                    document.body
                )}
        </>
    )
}

// Stats Card Component
interface StatsCardProps {
    label: string
    value: number | string
    variant: 'success' | 'error' | 'warning' | 'neutral'
}

const StatsCard: React.FC<StatsCardProps> = ({ label, value, variant }) => {
    const styles = {
        success:
            'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300',
        error: 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300',
        warning:
            'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300',
        neutral:
            'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300',
    }

    return (
        <div
            className={clsx(
                'p-3 rounded-xl border text-center',
                styles[variant]
            )}
        >
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                {label}
            </p>
            <p className="text-xl font-bold">{value}</p>
        </div>
    )
}

export default BulkUploadReceiptModal
