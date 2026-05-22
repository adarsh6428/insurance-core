import React, { useRef, useState, useCallback, useMemo, useEffect } from 'react'
import {
    Upload,
    FileText,
    CheckCircle,
    Eye,
    Loader2,
    X,
    FileImage,
    File,
    Download,
    Shield,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { Button } from './Button'
import { Modal } from './Modal'
import { toast } from '@/utils/toast'
import {
    DocumentSubType,
    DocumentType,
    PersonType,
    useDocumentUpload,
    prepareDocumentPayload,
    DocumentUploadResponse,
    type ApiQualityAnalysis,
    type ApiExtractedFields,
} from '@/services/documentService'
import logger from '@/utils/logger'

export interface UploadedDocument {
    id: string
    name: string
    size?: number
    type?: string
    file: File
    uploadedAt: Date
    previewUrl?: string
    documentId?: number
    /** Document status for UI display */
    status?: 'uploading' | 'success' | 'error'
    /** Extra metadata for server-fetched documents (from GetDocsPath API) */
    metadata?: {
        isServerDocument?: boolean
        docid?: number
        subtype?: string
        subtypeDisplay?: string
        doctype?: string
        qualityScore?: number
        isValidated?: boolean
        /** File availability status: AVAILABLE or NOTFOUND */
        fileStatus?: 'AVAILABLE' | 'NOTFOUND'
        /** Full quality analysis from GetDocsPath (score, metrics, issues, detection) */
        qualityAnalysis?: ApiQualityAnalysis
        /** Extracted OCR fields with confidence scores */
        extractedData?: ApiExtractedFields
    }
}

interface DocumentUploadProps {
    label: string
    documentType: string
    documentSubType?: DocumentSubType
    refId?: string
    personType?: DocumentSubType
    acceptedFormats?: string
    maxSizeMB?: number
    required?: boolean
    currentDocument?: UploadedDocument | null
    onUpload: (document: UploadedDocument) => void
    onRemove: () => void
    onUploadSuccess?: (documentId: number) => void
    helperText?: string
    disabled?: boolean
}

const DocumentUpload: React.FC<DocumentUploadProps> = React.memo(
    ({
        label,
        documentType,
        documentSubType,
        refId,
        personType = 'Insured Person',
        acceptedFormats = '.pdf,.jpg,.jpeg,.png',
        maxSizeMB = 5,
        required = false,
        currentDocument,
        onUpload,
        onRemove,
        onUploadSuccess,
        helperText,
        disabled = false,
    }) => {
        const { t } = useTranslation()
        const fileInputRef = useRef<HTMLInputElement>(null)
        const dropZoneRef = useRef<HTMLLabelElement>(null)
        const progressIntervalRef = useRef<ReturnType<
            typeof setInterval
        > | null>(null)
        const [isUploading, setIsUploading] = useState(false)
        const [showPreview, setShowPreview] = useState(false)
        const [isDragging, setIsDragging] = useState(false)
        const [uploadProgress, setUploadProgress] = useState(0)
        const { mutate: uploadDocument } = useDocumentUpload()

        // Cleanup interval on unmount to prevent memory leaks
        useEffect(() => {
            return () => {
                if (progressIntervalRef.current) {
                    clearInterval(progressIntervalRef.current)
                    progressIntervalRef.current = null
                }
            }
        }, [])

        // Memoize accepted formats display
        const formattedAcceptedFormats = useMemo(() => {
            return acceptedFormats
                .split(',')
                .map((ext) => ext.replace('.', '').toUpperCase())
                .join(', ')
        }, [acceptedFormats])

        const createPreviewUrl = useCallback((file: File): Promise<string> => {
            return new Promise((resolve) => {
                if (file.type.startsWith('image/')) {
                    const reader = new FileReader()
                    reader.onload = (e) => resolve(e.target?.result as string)
                    reader.readAsDataURL(file)
                } else {
                    resolve('')
                }
            })
        }, [])

        // Shared file processing logic for both input change and drop events
        const processFile = useCallback(
            async (file: File) => {
                if (!file) return

                // Validate file type
                const fileExtension = file.name.split('.').pop()?.toLowerCase()
                const allowedExtensions = acceptedFormats
                    .split(',')
                    .map((ext) => ext.replace('.', '').toLowerCase())

                if (
                    !fileExtension ||
                    !allowedExtensions.includes(fileExtension)
                ) {
                    toast.error(
                        t('validation.invalidFormat') +
                            ` ${t('documents.acceptedFormats')}: ${formattedAcceptedFormats}`
                    )
                    return
                }

                // Validate file size (in bytes)
                const maxSizeBytes = maxSizeMB * 1024 * 1024
                if (file.size > maxSizeBytes) {
                    toast.error(`${t('documents.maxFileSize')}: ${maxSizeMB}MB`)
                    return
                }

                const previewUrl = await createPreviewUrl(file)

                const newDocument: UploadedDocument = {
                    id: Date.now().toString(),
                    name: file.name,
                    size: file.size,
                    type: file.type,
                    file,
                    uploadedAt: new Date(),
                    previewUrl,
                }

                onUpload(newDocument)
            },
            [
                acceptedFormats,
                maxSizeMB,
                formattedAcceptedFormats,
                createPreviewUrl,
                onUpload,
                t,
            ]
        )

        const handleFileChange = useCallback(
            async (e: React.ChangeEvent<HTMLInputElement>) => {
                const file = e.target.files?.[0]
                if (file) {
                    await processFile(file)
                }
            },
            [processFile]
        )

        // Drag and drop handlers
        const handleDragEnter = useCallback(
            (e: React.DragEvent<HTMLLabelElement>) => {
                e.preventDefault()
                e.stopPropagation()
                if (!disabled) {
                    setIsDragging(true)
                }
            },
            [disabled]
        )

        const handleDragLeave = useCallback(
            (e: React.DragEvent<HTMLLabelElement>) => {
                e.preventDefault()
                e.stopPropagation()
                // Only set isDragging to false if leaving the drop zone (not a child element)
                const rect = dropZoneRef.current?.getBoundingClientRect()
                if (rect) {
                    const { clientX, clientY } = e
                    if (
                        clientX < rect.left ||
                        clientX > rect.right ||
                        clientY < rect.top ||
                        clientY > rect.bottom
                    ) {
                        setIsDragging(false)
                    }
                }
            },
            []
        )

        const handleDragOver = useCallback(
            (e: React.DragEvent<HTMLLabelElement>) => {
                e.preventDefault()
                e.stopPropagation()
            },
            []
        )

        const handleDrop = useCallback(
            async (e: React.DragEvent<HTMLLabelElement>) => {
                e.preventDefault()
                e.stopPropagation()
                setIsDragging(false)

                if (disabled) return

                const files = e.dataTransfer.files
                if (files && files.length > 0) {
                    // Only process the first file since this component is for single file upload
                    await processFile(files[0])
                }
            },
            [disabled, processFile]
        )

        const handleSubmit = useCallback(async () => {
            if (!currentDocument) {
                toast.error(t('documents.selectFile'))
                return
            }

            try {
                setIsUploading(true)
                setUploadProgress(0)

                // Simulate progress for better UX (using ref to prevent memory leaks)
                if (progressIntervalRef.current) {
                    clearInterval(progressIntervalRef.current)
                }
                progressIntervalRef.current = setInterval(() => {
                    setUploadProgress((prev) => {
                        if (prev >= 90) {
                            if (progressIntervalRef.current) {
                                clearInterval(progressIntervalRef.current)
                                progressIntervalRef.current = null
                            }
                            return prev
                        }
                        return prev + 10
                    })
                }, 200)

                const payload = await prepareDocumentPayload(
                    { refid: refId || '' },
                    currentDocument.file,
                    documentType as DocumentType,
                    documentSubType || 'OTHER',
                    label,
                    (personType || 'Other') as PersonType
                )

                uploadDocument(payload, {
                    onSuccess: (response: DocumentUploadResponse) => {
                        if (progressIntervalRef.current) {
                            clearInterval(progressIntervalRef.current)
                            progressIntervalRef.current = null
                        }
                        setUploadProgress(100)
                        toast.success(t('common.success'))
                        const docId = response?.custDocID || response?.docid
                        if (onUploadSuccess && docId) {
                            onUploadSuccess(docId)
                            onUpload({
                                ...currentDocument,
                                documentId: docId,
                            })
                        }
                    },
                    onError: (error) => {
                        if (progressIntervalRef.current) {
                            clearInterval(progressIntervalRef.current)
                            progressIntervalRef.current = null
                        }
                        setUploadProgress(0)
                        toast.error(t('documents.errorProcessing'))
                        logger.error('DocumentUpload', 'Upload error:', error)
                    },
                    onSettled: () => {
                        setIsUploading(false)
                        setTimeout(() => setUploadProgress(0), 500)
                    },
                })
            } catch (error) {
                logger.error(
                    'DocumentUpload',
                    'Error preparing document:',
                    error
                )
                toast.error(t('documents.errorProcessing'))
                setIsUploading(false)
                setUploadProgress(0)
            }
        }, [
            currentDocument,
            documentSubType,
            documentType,
            label,
            onUpload,
            onUploadSuccess,
            personType,
            refId,
            t,
            uploadDocument,
        ])

        const handleRemove = useCallback(() => {
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
            onRemove()
        }, [onRemove])

        const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                fileInputRef.current?.click()
            }
        }, [])

        const getFileIcon = useCallback((type: string) => {
            if (type.includes('pdf')) {
                return (
                    <FileText className="h-8 w-8 text-rose-500 dark:text-rose-400" />
                )
            }
            if (type.includes('image')) {
                return (
                    <FileImage className="h-8 w-8 text-blue-500 dark:text-blue-400" />
                )
            }
            return (
                <File className="h-8 w-8 text-slate-500 dark:text-slate-400" />
            )
        }, [])

        const formatFileSize = useCallback((bytes: number) => {
            if (bytes < 1024) return `${bytes} B`
            if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
            return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
        }, [])

        const getFilePreview = useCallback(
            (document: UploadedDocument) => {
                if (document.previewUrl) {
                    return (
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-slate-200 dark:border-slate-600 shadow-xs">
                            <img
                                src={document.previewUrl}
                                alt={document.name}
                                className="h-full w-full object-cover object-center"
                            />
                            <div className="absolute inset-0 bg-linear-to-t from-black/20 to-transparent" />
                        </div>
                    )
                }
                return (
                    <div
                        className={clsx(
                            'flex h-20 w-20 shrink-0 items-center justify-center rounded-xl',
                            'bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-700 dark:to-slate-800',
                            'border-2 border-slate-200 dark:border-slate-600 shadow-xs'
                        )}
                    >
                        {getFileIcon(
                            document.type || 'application/octet-stream'
                        )}
                    </div>
                )
            },
            [getFileIcon]
        )

        return (
            <div className="space-y-3">
                {/* Label Section */}
                <div className="flex items-center justify-between">
                    <div>
                        <label
                            className={clsx(
                                'block text-sm font-semibold tracking-wide',
                                'text-slate-700 dark:text-slate-200'
                            )}
                        >
                            {label}
                            {required && (
                                <span className="ml-1.5 text-rose-500 dark:text-rose-400">
                                    *
                                </span>
                            )}
                        </label>
                        {helperText && (
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {helperText}
                            </p>
                        )}
                    </div>
                </div>

                {/* Upload Zone */}
                {!currentDocument ? (
                    <div className="mt-2">
                        <label
                            ref={dropZoneRef}
                            tabIndex={disabled ? -1 : 0}
                            onKeyDown={handleKeyDown}
                            className={clsx(
                                'group relative flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-6 py-8 text-center',
                                'transition-all duration-300 ease-out',
                                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900',
                                disabled && 'cursor-not-allowed opacity-60',
                                isDragging
                                    ? clsx(
                                          'border-primary-500 bg-primary-50-80 dark:bg-slate-800 dark:border-primary-400',
                                          'scale-[1.02] shadow-lg shadow-primary-500-10'
                                      )
                                    : clsx(
                                          'border-slate-300 dark:border-slate-600',
                                          'bg-linear-to-br from-white to-slate-50/50 dark:from-slate-800 dark:to-slate-900',
                                          'hover:border-primary-400 dark:hover:border-primary-500',
                                          'hover:bg-primary-50-50 dark:hover:bg-slate-800',
                                          'hover:shadow-md hover:shadow-slate-200/50 dark:hover:shadow-black/20'
                                      )
                            )}
                            onDragEnter={handleDragEnter}
                            onDragLeave={handleDragLeave}
                            onDragOver={handleDragOver}
                            onDrop={handleDrop}
                        >
                            {/* Decorative background pattern */}
                            <div
                                className={clsx(
                                    'absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300',
                                    'bg-[radial-gradient(circle_at_50%_50%,rgba(var(--color-primary-500),0.05),transparent_70%)]',
                                    isDragging && 'opacity-100'
                                )}
                            />

                            {/* Upload Icon */}
                            <div
                                className={clsx(
                                    'relative mb-4 rounded-2xl p-4 transition-all duration-300',
                                    'shadow-xs',
                                    isDragging
                                        ? 'bg-primary-100 dark:bg-slate-800 scale-110'
                                        : clsx(
                                              'bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-700 dark:to-slate-800',
                                              'group-hover:from-primary-100 group-hover:to-primary-50',
                                              'dark:group-hover:from-slate-700 dark:group-hover:to-slate-800',
                                              'group-hover:scale-105'
                                          )
                                )}
                            >
                                <Upload
                                    className={clsx(
                                        'h-8 w-8 transition-colors duration-300',
                                        isDragging
                                            ? 'text-primary-600 dark:text-primary-400'
                                            : 'text-slate-400 dark:text-slate-500 group-hover:text-primary-500 dark:group-hover:text-primary-400'
                                    )}
                                />
                            </div>

                            {/* Upload Text */}
                            <div className="relative space-y-2">
                                <div className="text-sm text-slate-600 dark:text-slate-400">
                                    {isDragging ? (
                                        <span className="font-semibold text-primary-600 dark:text-primary-400">
                                            {t('documents.dropFileHere')}
                                        </span>
                                    ) : (
                                        <>
                                            <span className="font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-500 dark:hover:text-primary-300">
                                                {t('documents.clickToUpload')}
                                            </span>{' '}
                                            {t('documents.orDragDrop')}
                                        </>
                                    )}
                                </div>

                                {/* File info badge */}
                                <div
                                    className={clsx(
                                        'inline-flex items-center gap-2 rounded-full px-3 py-1.5',
                                        'bg-slate-100 dark:bg-slate-700/50',
                                        'text-xs font-medium text-slate-500 dark:text-slate-400'
                                    )}
                                >
                                    <Shield className="h-3 w-3" />
                                    <span>
                                        {formattedAcceptedFormats} ·{' '}
                                        {t('documents.maxSize', {
                                            size: maxSizeMB,
                                        })}
                                    </span>
                                </div>
                            </div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                className="sr-only"
                                accept={acceptedFormats}
                                onChange={handleFileChange}
                                disabled={disabled}
                                aria-label={label}
                            />
                        </label>
                    </div>
                ) : (
                    /* Document Preview Card */
                    <div className="space-y-3">
                        <div
                            className={clsx(
                                'rounded-2xl border-2 p-4',
                                'bg-linear-to-br from-white to-slate-50/50 dark:from-slate-800 dark:to-slate-900',
                                'border-slate-200 dark:border-slate-700',
                                'shadow-xs dark:shadow-black/10',
                                'transition-all duration-200'
                            )}
                        >
                            <div className="flex items-start gap-4">
                                {/* File Preview */}
                                {getFilePreview(currentDocument)}

                                {/* File Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0 flex-1">
                                            <p
                                                className={clsx(
                                                    'truncate text-sm font-semibold',
                                                    'text-slate-800 dark:text-slate-100'
                                                )}
                                            >
                                                {currentDocument.name}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                {currentDocument.size
                                                    ? formatFileSize(
                                                          currentDocument.size
                                                      )
                                                    : t(
                                                          'documents.sizeUnknown',
                                                          'Size unknown'
                                                      )}
                                            </p>
                                        </div>

                                        {/* Remove Button */}
                                        <button
                                            type="button"
                                            onClick={handleRemove}
                                            disabled={isUploading || disabled}
                                            aria-label={t(
                                                'documents.deleteDocument'
                                            )}
                                            className={clsx(
                                                'shrink-0 rounded-lg p-2',
                                                'text-slate-400 hover:text-rose-500',
                                                'dark:text-slate-500 dark:hover:text-rose-400',
                                                'hover:bg-rose-50 dark:hover:bg-rose-900/20',
                                                'transition-colors duration-200',
                                                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-500',
                                                'disabled:opacity-50 disabled:cursor-not-allowed'
                                            )}
                                        >
                                            <X
                                                className="h-5 w-5"
                                                aria-hidden="true"
                                            />
                                        </button>
                                    </div>

                                    {/* Upload Progress Bar */}
                                    {isUploading && uploadProgress > 0 && (
                                        <div className="mt-3">
                                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                                                <div
                                                    className={clsx(
                                                        'h-full rounded-full transition-all duration-300 ease-out',
                                                        'bg-linear-to-r from-primary-500 to-primary-600'
                                                    )}
                                                    style={{
                                                        width: `${uploadProgress}%`,
                                                    }}
                                                />
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                {uploadProgress}%{' '}
                                                {t('common.loading')}
                                            </p>
                                        </div>
                                    )}

                                    {/* Action Buttons */}
                                    <div className="mt-4 flex flex-wrap gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setShowPreview(true)}
                                            disabled={
                                                !currentDocument.previewUrl ||
                                                disabled
                                            }
                                            icon={
                                                <Eye className="h-3.5 w-3.5" />
                                            }
                                        >
                                            {t('common.view')}
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="primary"
                                            size="sm"
                                            onClick={handleSubmit}
                                            disabled={isUploading || disabled}
                                            icon={
                                                isUploading ? (
                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                ) : (
                                                    <Upload className="h-3.5 w-3.5" />
                                                )
                                            }
                                        >
                                            {isUploading
                                                ? t(
                                                      'documents.uploadingToServer'
                                                  )
                                                : t('documents.submitDocument')}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Success Message */}
                        {currentDocument.documentId && (
                            <div
                                className={clsx(
                                    'flex items-center gap-3 rounded-xl px-4 py-3',
                                    'bg-emerald-50 dark:bg-slate-800',
                                    'border border-emerald-200 dark:border-emerald-800',
                                    'animate-fade-in'
                                )}
                            >
                                <div
                                    className={clsx(
                                        'flex h-8 w-8 items-center justify-center rounded-full',
                                        'bg-emerald-100 dark:bg-emerald-800'
                                    )}
                                >
                                    <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
                                        {t('common.success')}
                                    </p>
                                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                                        ID: {currentDocument.documentId}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Preview Modal */}
                <Modal
                    isOpen={showPreview && !!currentDocument?.previewUrl}
                    onClose={() => setShowPreview(false)}
                    title={currentDocument?.name || t('common.view')}
                    size="xl"
                >
                    <div className="mt-2">
                        <div
                            className={clsx(
                                'flex items-center justify-center rounded-xl p-4',
                                'bg-slate-50 dark:bg-slate-900',
                                'border border-slate-200 dark:border-slate-700'
                            )}
                        >
                            {currentDocument?.type?.startsWith('image/') ? (
                                <img
                                    src={currentDocument.previewUrl}
                                    alt={currentDocument.name}
                                    className="max-h-[70vh] max-w-full rounded-lg object-contain shadow-lg"
                                />
                            ) : (
                                <div className="flex flex-col items-center justify-center p-8 text-center">
                                    <div
                                        className={clsx(
                                            'mb-4 rounded-2xl p-6',
                                            'bg-linear-to-br from-slate-100 to-slate-50',
                                            'dark:from-slate-700 dark:to-slate-800'
                                        )}
                                    >
                                        {getFileIcon(
                                            currentDocument?.type || ''
                                        )}
                                    </div>
                                    <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
                                        {currentDocument?.name}
                                    </p>
                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                        {formatFileSize(
                                            currentDocument?.size || 0
                                        )}
                                    </p>
                                    <div className="mt-6">
                                        <Button
                                            variant="outline"
                                            icon={
                                                <Download className="h-4 w-4" />
                                            }
                                            onClick={() => {
                                                if (!currentDocument?.file)
                                                    return
                                                const link =
                                                    document.createElement('a')
                                                link.href = URL.createObjectURL(
                                                    currentDocument.file
                                                )
                                                link.download =
                                                    currentDocument.name ||
                                                    'download'
                                                document.body.appendChild(link)
                                                link.click()
                                                document.body.removeChild(link)
                                            }}
                                        >
                                            {t('documents.download')}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </Modal>
            </div>
        )
    }
)

DocumentUpload.displayName = 'DocumentUpload'

export default DocumentUpload
