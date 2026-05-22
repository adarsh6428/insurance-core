/**
 * UploadStep — Step 1: File upload
 *
 * Drag-and-drop + file picker for Excel uploads.
 * Also provides "Download Template" and "Use saved mapping" options.
 */
import { Upload, Download, FileSpreadsheet, CheckCircle2 } from 'lucide-react'
import React, { useCallback, useRef, useState } from 'react'

import { Card } from '@/components/ui/Card'
import { GHI_FILE_LIMITS } from '../../constants/ghi'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

interface UploadStepProps {
    onFileUpload: (file: File) => void
    onDownloadTemplate: () => void
    hasSavedMapping: boolean
    useSavedMapping: boolean
    onToggleSavedMapping: (use: boolean) => void
    isLoading: boolean
    /** True while the uploaded file is being parsed */
    isParsing?: boolean
}

export const UploadStep: React.FC<UploadStepProps> = ({
    onFileUpload,
    onDownloadTemplate,
    hasSavedMapping,
    useSavedMapping,
    onToggleSavedMapping,
    isLoading,
    isParsing = false,
}) => {
    const { t } = useTranslation()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isDragOver, setIsDragOver] = useState(false)

    const handleFile = useCallback(
        (file: File) => {
            const validExtensions = ['.xlsx', '.xls']
            const ext = file.name
                .substring(file.name.lastIndexOf('.'))
                .toLowerCase()

            if (!validExtensions.includes(ext)) {
                toast.error('Please upload an Excel file (.xlsx or .xls)')
                return
            }

            if (file.size > GHI_FILE_LIMITS.MAX_UPLOAD_SIZE_BYTES) {
                toast.error('File size exceeds 5MB limit.')
                return
            }

            onFileUpload(file)
        },
        [onFileUpload]
    )

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault()
            setIsDragOver(false)
            const file = e.dataTransfer.files[0]
            if (file) handleFile(file)
        },
        [handleFile]
    )

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragOver(true)
    }, [])

    const handleDragLeave = useCallback(() => {
        setIsDragOver(false)
    }, [])

    const handleFileInput = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0]
            if (file) handleFile(file)
            // Reset input so same file can be re-selected
            if (fileInputRef.current) fileInputRef.current.value = ''
        },
        [handleFile]
    )

    return (
        <Card variant="default" padding="lg">
            <div className="space-y-6">
                {/* Download Template */}
                <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <div>
                        <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100">
                            {t(
                                'ghi.memberUpload.downloadTemplate',
                                'Need the template?'
                            )}
                        </h4>
                        <p className="text-xs text-blue-700 dark:text-blue-300 mt-0.5">
                            {t(
                                'ghi.memberUpload.downloadTemplateDesc',
                                'Download a pre-formatted template with all required columns.'
                            )}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onDownloadTemplate}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-700 dark:text-blue-300 bg-white dark:bg-gray-800 border border-blue-300 dark:border-blue-700 rounded-md hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors"
                    >
                        <Download className="w-4 h-4" />
                        {t('ghi.memberUpload.download', 'Download Template')}
                    </button>
                </div>

                {/* Saved mapping toggle */}
                {hasSavedMapping && (
                    <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
                        <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                            <p className="text-sm text-green-800 dark:text-green-200">
                                {t(
                                    'ghi.memberUpload.savedMappingAvailable',
                                    'A previous mapping configuration was found for this group.'
                                )}
                            </p>
                        </div>
                        <label className="flex items-center gap-2 cursor-pointer shrink-0">
                            <input
                                type="checkbox"
                                checked={useSavedMapping}
                                onChange={(e) =>
                                    onToggleSavedMapping(e.target.checked)
                                }
                                className="rounded border-green-400 text-green-600 focus:ring-green-500"
                            />
                            <span className="text-sm text-green-700 dark:text-green-300">
                                {t(
                                    'ghi.memberUpload.useSaved',
                                    'Use previous mapping'
                                )}
                            </span>
                        </label>
                    </div>
                )}

                {/* Drop zone */}
                <div
                    className={`relative border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
                        isDragOver
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
                    } ${isLoading || isParsing ? 'pointer-events-none opacity-60' : 'cursor-pointer'}`}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls"
                        className="hidden"
                        onChange={handleFileInput}
                    />

                    <div className="flex flex-col items-center gap-3">
                        {isLoading || isParsing ? (
                            <>
                                <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    {t(
                                        'ghi.memberUpload.parsing',
                                        'Parsing Excel file...'
                                    )}
                                </p>
                            </>
                        ) : (
                            <>
                                <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                                    {isDragOver ? (
                                        <FileSpreadsheet className="w-8 h-8 text-blue-500" />
                                    ) : (
                                        <Upload className="w-8 h-8 text-gray-400" />
                                    )}
                                </div>
                                <div>
                                    <p className="text-base font-medium text-gray-700 dark:text-gray-300">
                                        {isDragOver
                                            ? t(
                                                  'ghi.memberUpload.dropHere',
                                                  'Drop your file here'
                                              )
                                            : t(
                                                  'ghi.memberUpload.dragDrop',
                                                  'Drag & drop your Excel file here'
                                              )}
                                    </p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                        {t(
                                            'ghi.memberUpload.orClick',
                                            'or click to browse'
                                        )}
                                    </p>
                                </div>
                                <p className="text-xs text-gray-400 dark:text-gray-500">
                                    {t(
                                        'ghi.memberUpload.fileLimit',
                                        'Supports .xlsx, .xls (max 5MB). Any column format accepted.'
                                    )}
                                </p>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </Card>
    )
}
