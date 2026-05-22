import {
    Upload,
    FileSpreadsheet,
    X,
    AlertCircle,
    CheckCircle2,
} from 'lucide-react'
import { clsx } from 'clsx'
import React, { memo, useState, useCallback, useRef } from 'react'

import { SlidePanel, Button, IconButton } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'
import {
    fileToBase64,
    isValidExcelFile,
    formatFileSize,
} from '@/services/bulkUploadService'
import { storage } from '@/hooks/useStorage'
import toast from '@/utils/toast'
import type { IUploadFormulaPanelProps } from '@/modules/config/types'

// ============================================================================
// Component
// ============================================================================

export const UploadFormulaPanel: React.FC<IUploadFormulaPanelProps> = memo(
    ({ isOpen, onClose, apiParams, companycode, regcode }) => {
        const { t } = useTranslation()
        const fileInputRef = useRef<HTMLInputElement>(null)
        const [selectedFile, setSelectedFile] = useState<File | null>(null)
        const [isDragOver, setIsDragOver] = useState(false)
        const [isUploading, setIsUploading] = useState(false)
        const [uploadResult, setUploadResult] = useState<{
            success: boolean
            message: string
        } | null>(null)

        const handleReset = useCallback(() => {
            setSelectedFile(null)
            setUploadResult(null)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }, [])

        const handleClose = useCallback(() => {
            handleReset()
            onClose()
        }, [handleReset, onClose])

        const handleFileSelect = useCallback(
            (file: File) => {
                if (!isValidExcelFile(file)) {
                    toast.error(
                        t(
                            'config.formula.invalidFileType',
                            'Please select a valid Excel file (.xlsx or .xls)'
                        )
                    )
                    return
                }
                setSelectedFile(file)
                setUploadResult(null)
            },
            [t]
        )

        const handleInputChange = useCallback(
            (e: React.ChangeEvent<HTMLInputElement>) => {
                const file = e.target.files?.[0]
                if (file) handleFileSelect(file)
                if (fileInputRef.current) fileInputRef.current.value = ''
            },
            [handleFileSelect]
        )

        const handleDragOver = useCallback((e: React.DragEvent) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragOver(true)
        }, [])

        const handleDragLeave = useCallback((e: React.DragEvent) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragOver(false)
        }, [])

        const handleDrop = useCallback(
            (e: React.DragEvent) => {
                e.preventDefault()
                e.stopPropagation()
                setIsDragOver(false)
                const file = e.dataTransfer.files?.[0]
                if (file) handleFileSelect(file)
            },
            [handleFileSelect]
        )

        const handleUpload = useCallback(async () => {
            if (!selectedFile) return

            setIsUploading(true)
            setUploadResult(null)

            try {
                const filebase64 = await fileToBase64(selectedFile)
                const fileExtension = selectedFile.name
                    .toLowerCase()
                    .endsWith('.xlsx')
                    ? '.xlsx'
                    : '.xls'
                const userEmail =
                    storage.getData<string>('useremail') || 'system'

                const payload = {
                    lob: apiParams.lob,
                    productid: apiParams.productid,
                    sublob: apiParams.sublob,
                    transactioncode: apiParams.transactioncode,
                    calcstep: apiParams.calcstep,
                    regcode,
                    prodtype: apiParams.prodtype,
                    riderid: apiParams.riderid || null,
                    versionid: apiParams.versionid || '1',
                    companycode,
                    filebase64,
                    fileextension: fileExtension,
                    uploadtypecode: 'calculationformula',
                    addedby: userEmail,
                }

                const response = await apiClient.post(
                    API_ENDPOINTS.BULK_UPLOAD.VALIDATE_FILE,
                    payload
                )

                const statusCode = response?.data?.statusCode
                const message =
                    response?.data?.statusMsg ?? response?.data?.message ?? ''

                if (statusCode === 200) {
                    setUploadResult({
                        success: true,
                        message:
                            message ||
                            t(
                                'config.formula.uploadSuccess',
                                'File uploaded and validated successfully'
                            ),
                    })
                    toast.success(
                        t(
                            'config.formula.uploadSuccess',
                            'File uploaded and validated successfully'
                        )
                    )
                } else {
                    setUploadResult({
                        success: false,
                        message:
                            message ||
                            t(
                                'config.formula.uploadFailed',
                                'File validation failed'
                            ),
                    })
                    toast.error(
                        message ||
                            t(
                                'config.formula.uploadFailed',
                                'File validation failed'
                            )
                    )
                }
            } catch (error: unknown) {
                const message =
                    error instanceof Error
                        ? error.message
                        : t('common.somethingWentWrong', 'Something went wrong')
                setUploadResult({ success: false, message })
                toast.error(
                    `${t('config.formula.uploadFailed', 'File validation failed')}: ${message}`
                )
            } finally {
                setIsUploading(false)
            }
        }, [selectedFile, apiParams, companycode, regcode, t])

        return (
            <SlidePanel
                isOpen={isOpen}
                onClose={handleClose}
                title={t('config.formula.uploadFormula', 'Upload Formula')}
                headerIcon={<Upload className="w-4 h-4" />}
                size="md"
                position="right"
                animation="slide-right"
                footer={
                    <div className="flex items-center justify-between">
                        <Button variant="ghost" size="sm" onClick={handleClose}>
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Upload className="w-3.5 h-3.5" />}
                            onClick={handleUpload}
                            disabled={!selectedFile || isUploading}
                            loading={isUploading}
                        >
                            {isUploading
                                ? t('common.uploading', 'Uploading...')
                                : t('common.upload', 'Upload')}
                        </Button>
                    </div>
                }
            >
                <div className="p-4 space-y-4">
                    {/* Drop zone */}
                    <div
                        className={clsx(
                            'relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer',
                            'transition-all duration-200',
                            isDragOver
                                ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/20'
                                : 'border-slate-300 dark:border-slate-600 hover:border-primary-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        )}
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                fileInputRef.current?.click()
                            }
                        }}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            onChange={handleInputChange}
                            className="hidden"
                        />
                        <div className="flex flex-col items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-800 flex items-center justify-center">
                                <Upload className="w-5 h-5 text-primary-500" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t(
                                        'config.formula.dropFileHere',
                                        'Drop your file here, or click to browse'
                                    )}
                                </p>
                                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                                    {t(
                                        'config.formula.supportedFormats',
                                        'Supports .xlsx and .xls files'
                                    )}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Selected file info */}
                    {selectedFile ? (
                        <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                            <div className="w-9 h-9 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 flex items-center justify-center shrink-0">
                                <FileSpreadsheet className="w-4 h-4 text-green-600 dark:text-green-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                                    {selectedFile.name}
                                </p>
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                    {formatFileSize(selectedFile.size)}
                                </p>
                            </div>
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<X className="w-4 h-4" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleReset()
                                }}
                                aria-label={t('common.remove', 'Remove')}
                            />
                        </div>
                    ) : null}

                    {/* Upload result */}
                    {uploadResult ? (
                        <div
                            className={clsx(
                                'flex items-start gap-2 p-3 rounded-lg border text-sm',
                                uploadResult.success
                                    ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                                    : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
                            )}
                        >
                            {uploadResult.success ? (
                                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                            ) : (
                                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                            )}
                            <p>{uploadResult.message}</p>
                        </div>
                    ) : null}
                </div>
            </SlidePanel>
        )
    }
)

UploadFormulaPanel.displayName = 'UploadFormulaPanel'
