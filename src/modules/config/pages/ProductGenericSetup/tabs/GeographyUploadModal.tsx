import React, { useRef, useState } from 'react'
import { Upload, FileText, X, CheckCircle2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import { useUploadGeographyFile } from '@/modules/config/hooks/useGeographyData'
import { GeographyUploadModalProps } from '@/modules/config/types/ProductGenericSetup/geography.types'

export const GeographyUploadModal: React.FC<GeographyUploadModalProps> = ({
    isOpen,
    onClose,
    onUpload,
}) => {
    const { t } = useTranslation()
    const [file, setFile] = useState<File | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const { uploadFile, isUploading } = useUploadGeographyFile()

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(true)
    }

    const handleDragLeave = () => {
        setIsDragging(false)
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
        const droppedFile = e.dataTransfer?.files?.[0]
        if (droppedFile && isValidFile(droppedFile)) {
            setFile(droppedFile)
        }
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0]
        if (selectedFile && isValidFile(selectedFile)) {
            setFile(selectedFile)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            fileInputRef?.current?.click()
        }
    }

    const isValidFile = (file: File) => {
        const validTypes = [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-excel',
            'text/csv',
        ]
        if (
            !validTypes.includes(file?.type) &&
            !file?.name?.endsWith('.csv') &&
            !file?.name?.endsWith('.xlsx') &&
            !file?.name?.endsWith('.xls')
        ) {
            toast.error(
                t(
                    'common.invalidFileType',
                    'Please upload a valid Excel or CSV file'
                )
            )
            return false
        }
        return true
    }

    const handleSave = async () => {
        if (!file) {
            toast.error(t('common.selectFile', 'Please select a file first'))
            return
        }

        const batchId = await uploadFile?.(file)
        if (batchId) {
            onUpload?.(file)
            onClose()
        }
    }

    const removeFile = (e: React.MouseEvent) => {
        e.stopPropagation()
        setFile(null)
        if (fileInputRef?.current) {
            fileInputRef.current.value = ''
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.geography.uploadTitle', 'Upload Geography Data')}
            subtitle={t(
                'config.geography.uploadSubtitle',
                'Upload Excel or CSV file to import geography zones'
            )}
            size="md"
            footer={
                <div className="flex justify-end gap-3 w-full">
                    <Button variant="outline" onClick={onClose} size="sm">
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={!file || isUploading}
                        size="sm"
                    >
                        {isUploading
                            ? t('common.uploading', 'Uploading...')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4 py-2">
                <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef?.current?.click()}
                    onKeyDown={handleKeyDown}
                    role="button"
                    tabIndex={0}
                    className={clsx(
                        'relative group cursor-pointer rounded-xl border-2 border-dashed p-8 transition-all duration-300 outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:border-primary-500',
                        'flex flex-col items-center justify-center text-center overflow-hidden',
                        isDragging
                            ? 'bg-primary-50/5 border-primary-500 scale-[0.99]'
                            : 'bg-white dark:bg-slate-900/30 border-slate-300 dark:border-slate-700 hover:border-primary-400/60 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 shadow-xs hover:shadow-md'
                    )}
                >
                    <Input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        onChange={handleFileChange}
                        accept=".csv,.xlsx,.xls"
                        wrapperClassName="hidden"
                    />

                    {!file ? (
                        <>
                            <div className="w-12 h-12 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center mb-3 border border-slate-100 dark:border-slate-800">
                                <Upload
                                    className={clsx(
                                        'w-6 h-6 text-primary-500',
                                        isDragging && 'animate-bounce'
                                    )}
                                />
                            </div>
                            <div className="space-y-1">
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                    {t(
                                        'common.clickOrDrag',
                                        'Click or drag file to upload'
                                    )}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t(
                                        'common.supportedFormats',
                                        'Supported: .xlsx, .xls, .csv'
                                    )}
                                </p>
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-col items-center animate-in fade-in zoom-in duration-300">
                            <div className="w-12 h-12 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mb-3 border border-emerald-100 dark:border-emerald-800/30">
                                <FileText className="w-6 h-6 text-emerald-500" />
                            </div>
                            <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate max-w-[200px]">
                                    {file?.name}
                                </h3>
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                                {file?.size ? (file.size / 1024).toFixed(2) : 0}{' '}
                                KB
                            </div>
                            <Button
                                variant="danger"
                                size="xs"
                                icon={<X className="w-3.5 h-3.5" />}
                                onClick={removeFile}
                                className="mt-1"
                            >
                                {t('common.remove', 'Remove')}
                            </Button>
                        </div>
                    )}
                </div>

                <div className="rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/30 p-3">
                    <p className="text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed">
                        <strong>Note:</strong> Please ensure your file follows
                        the required format. You can download the template
                        format using the "Download Format" button in the table
                        header.
                    </p>
                </div>
            </div>
        </Modal>
    )
}
