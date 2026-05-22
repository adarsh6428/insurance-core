import React, { useState, useRef, useCallback, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { Upload, Plus, Loader2, Info, FileType } from 'lucide-react'
import { toast } from '@/utils/toast'
import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import { DocumentItem } from './DocumentItem'
import {
    uploadDocument,
    validateFile,
    DOCUMENT_SUBTYPES,
    PERSON_TYPES,
} from '@/services/documentService'

/** Default GCS bucket path code — clients can override via props */
const DEFAULT_GC_BUCKET_PATH_CODE = 'NVESTDEMO_QUOTATION'

interface DocumentUploadFieldProps {
    label: string
    documents: UploadedDocument[]
    onUpload: (docs: UploadedDocument[]) => void
    onRemove: (docId: string) => void
    onView: (doc: UploadedDocument) => void
    onDownload: (doc: UploadedDocument) => void
    required?: boolean
    /** false = single file, true = unlimited, number = max count */
    multiple?: boolean | number
    acceptedFormats?: string
    maxSizeMB?: number
    helperText?: string
    /** Document key for data-keyword attribute (enables generic validation) */
    documentKey?: string
    /** Whether this field has validation error */
    hasError?: boolean
    /** Reference IDs for server upload (multi-ID map: quotationid, proposalid, etc.) */
    referenceId?: Record<string, string>
    /** User ID for server upload */
    userId?: string
    /** Document subtype for server upload - should match docsubtypevalue from docMaster */
    subtype?: string
    /** Person type for server upload */
    persontype?: string
    /** Document type for server upload - should match doctype from docMaster */
    doctype?: string
    /** GCS bucket path code for SaveDocs API */
    gcbucketpathcode?: string
    /** Journey types for SaveDocs API (default: ['QUOTATION']) */
    journeyapplicable?: string[]
    /** Reference ID key name for SaveDocs API (default: 'refid') */
    referenceidkey?: string
}

export const DocumentUploadField: React.FC<DocumentUploadFieldProps> =
    React.memo(
        ({
            label,
            documents,
            onUpload,
            onRemove,
            onView,
            onDownload,
            required = false,
            multiple = true,
            acceptedFormats = '.pdf,.jpg,.jpeg,.png',
            maxSizeMB = 5,
            helperText,
            documentKey,
            hasError = false,
            referenceId,
            userId,
            subtype = DOCUMENT_SUBTYPES.OTHER,
            persontype = PERSON_TYPES.PROPOSER,
            doctype,
            gcbucketpathcode = DEFAULT_GC_BUCKET_PATH_CODE,
            journeyapplicable,
            referenceidkey,
        }) => {
            const { t } = useTranslation()
            const fileInputRef = useRef<HTMLInputElement>(null)
            const blobUrlsRef = useRef<Set<string>>(new Set())
            const [isProcessing, setIsProcessing] = useState(false)
            const [isDragging, setIsDragging] = useState(false)
            const [uploadProgress, setUploadProgress] = useState<number | null>(
                null
            )

            // Calculate max files based on multiple prop
            const maxFiles =
                multiple === false ? 1 : multiple === true ? 10 : multiple
            const isSingleMode = multiple === false
            const canUploadToServer = !!(
                referenceId &&
                Object.keys(referenceId).length > 0 &&
                userId
            )
            const canAddMore = documents.length < maxFiles

            // Cleanup blob URLs on unmount
            useEffect(() => {
                const urls = blobUrlsRef.current
                return () => {
                    urls.forEach((url) => URL.revokeObjectURL(url))
                    urls.clear()
                }
            }, [])

            // Create preview URL and track for cleanup
            const createPreviewUrl = useCallback((file: File): string => {
                const url = URL.createObjectURL(file)
                blobUrlsRef.current.add(url)
                return url
            }, [])

            // Process uploaded files
            const processFiles = useCallback(
                async (files: FileList | File[]) => {
                    if (!files || files.length === 0) return

                    setIsProcessing(true)
                    setUploadProgress(0)

                    const newDocuments: UploadedDocument[] = []
                    const fileArray = Array.from(files)
                    const totalFiles = fileArray.length

                    for (let i = 0; i < fileArray.length; i++) {
                        const file = fileArray[i]
                        setUploadProgress(
                            Math.round(((i + 0.5) / totalFiles) * 100)
                        )

                        // Check max files limit
                        if (
                            !isSingleMode &&
                            documents.length + newDocuments.length >= maxFiles
                        ) {
                            toast.warning(
                                t('documents.maxFilesWarning', {
                                    count: maxFiles,
                                })
                            )
                            break
                        }

                        // Use shared validation from service
                        const validation = validateFile(file)
                        if (!validation.valid) {
                            toast.error(
                                validation.error || t('documents.invalidFile')
                            )
                            continue
                        }

                        // Upload to server
                        let serverDocId: number | undefined
                        if (canUploadToServer) {
                            try {
                                const result = await uploadDocument(
                                    file,
                                    referenceId!,
                                    userId!,
                                    {
                                        type: doctype,
                                        subtype,
                                        persontype,
                                        label: file.name,
                                        gcbucketpathcode,
                                        journeyapplicable,
                                        referenceidkey,
                                    }
                                )
                                serverDocId = result?.docid
                            } catch {
                                toast.error(
                                    t('documents.uploadFailed', {
                                        fileName: file.name,
                                    })
                                )
                                continue
                            }
                        }

                        const previewUrl = createPreviewUrl(file)
                        newDocuments.push({
                            id: serverDocId
                                ? String(serverDocId)
                                : `${Date.now()}-${i}`,
                            name: file.name,
                            size: file.size,
                            type: file.type,
                            file,
                            uploadedAt: new Date(),
                            previewUrl,
                        })

                        setUploadProgress(
                            Math.round(((i + 1) / totalFiles) * 100)
                        )
                        if (isSingleMode) break
                    }

                    if (newDocuments.length > 0) {
                        onUpload(
                            isSingleMode
                                ? newDocuments
                                : [...documents, ...newDocuments]
                        )
                        toast.success(t('documents.uploadedToServer'))
                    }

                    if (fileInputRef.current) fileInputRef.current.value = ''
                    setIsProcessing(false)
                    setUploadProgress(null)
                },
                [
                    documents,
                    maxFiles,
                    isSingleMode,
                    canUploadToServer,
                    referenceId,
                    userId,
                    doctype,
                    subtype,
                    persontype,
                    gcbucketpathcode,
                    journeyapplicable,
                    referenceidkey,
                    onUpload,
                    createPreviewUrl,
                    t,
                ]
            )

            const handleFileChange = useCallback(
                (e: React.ChangeEvent<HTMLInputElement>) => {
                    if (e.target.files) processFiles(e.target.files)
                },
                [processFiles]
            )

            const handleDragEnter = useCallback(
                (e: React.DragEvent<HTMLLabelElement>) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setIsDragging(true)
                },
                []
            )

            const handleDragLeave = useCallback(
                (e: React.DragEvent<HTMLLabelElement>) => {
                    e.preventDefault()
                    e.stopPropagation()
                    if (e.currentTarget === e.target) setIsDragging(false)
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
                (e: React.DragEvent<HTMLLabelElement>) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setIsDragging(false)
                    if (e.dataTransfer.files?.length)
                        processFiles(e.dataTransfer.files)
                },
                [processFiles]
            )

            // Show error state only when explicitly set AND no documents uploaded
            const showError = hasError && documents.length === 0

            return (
                <div
                    className="space-y-4"
                    data-keyword={documentKey}
                    data-mandatory={required ? 'true' : undefined}
                >
                    {/* Hidden input for generic validation - contains document count */}
                    <input
                        type="hidden"
                        value={
                            documents.length > 0 ? String(documents.length) : ''
                        }
                        readOnly
                    />

                    {/* Label */}
                    <div>
                        <label
                            className={clsx(
                                'flex items-center gap-2 text-sm font-semibold',
                                showError
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-slate-700 dark:text-slate-200'
                            )}
                        >
                            {label}
                            {required && (
                                <span className="px-1.5 py-0.5 text-xs font-medium rounded bg-rose-100 text-rose-600 dark:bg-slate-700 dark:text-rose-400">
                                    {t('common.required', 'Required')}
                                </span>
                            )}
                        </label>
                        {helperText && (
                            <p
                                className={clsx(
                                    'mt-1.5 text-xs flex items-start gap-1.5',
                                    showError
                                        ? 'text-rose-500 dark:text-rose-400'
                                        : 'text-slate-500 dark:text-slate-400'
                                )}
                            >
                                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                {helperText}
                            </p>
                        )}
                    </div>

                    {/* Uploaded documents list */}
                    {documents.length > 0 && (
                        <div className="space-y-2">
                            {documents.map((doc) => (
                                <DocumentItem
                                    key={doc.id}
                                    document={doc}
                                    onView={() => onView(doc)}
                                    onDownload={() => onDownload(doc)}
                                    onRemove={() => onRemove(doc.id)}
                                />
                            ))}
                        </div>
                    )}

                    {/* Upload area */}
                    {canAddMore && (
                        <label
                            className={clsx(
                                'relative flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-all duration-300',
                                isDragging
                                    ? clsx(
                                          'border-primary-400 dark:border-primary-500',
                                          'bg-linear-to-br from-primary-50 via-primary-100-50 to-primary-50',
                                          'dark:from-slate-700 dark:via-slate-750 dark:to-slate-800',
                                          'scale-[1.02] shadow-lg shadow-primary-500-10'
                                      )
                                    : showError
                                      ? clsx(
                                            'border-rose-400 dark:border-rose-500',
                                            'bg-linear-to-br from-rose-50/50 to-white',
                                            'dark:from-slate-700 dark:to-slate-800',
                                            'hover:border-rose-500 dark:hover:border-rose-400'
                                        )
                                      : clsx(
                                            'border-slate-300 dark:border-slate-600',
                                            'bg-linear-to-br from-white to-slate-50/50',
                                            'dark:from-slate-800 dark:to-slate-700',
                                            'hover:border-primary-300 dark:hover:border-primary-600',
                                            'hover:from-primary-50-30 hover:to-white',
                                            'dark:hover:from-slate-700 dark:hover:to-slate-800'
                                        )
                            )}
                            onDragEnter={handleDragEnter}
                            onDragLeave={handleDragLeave}
                            onDragOver={handleDragOver}
                            onDrop={handleDrop}
                        >
                            {/* Animated Background Pattern */}
                            <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
                                <div
                                    className={clsx(
                                        'absolute inset-0 opacity-0 transition-opacity duration-300',
                                        isDragging && 'opacity-100'
                                    )}
                                    style={{
                                        backgroundImage: `radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)`,
                                        backgroundSize: '24px 24px',
                                        color: 'rgba(59, 130, 246, 0.1)',
                                    }}
                                />
                            </div>

                            {/* Upload Icon */}
                            <div
                                className={clsx(
                                    'relative mb-4 rounded-full p-4 transition-all duration-300',
                                    isProcessing
                                        ? 'bg-primary-100 dark:bg-slate-700'
                                        : isDragging
                                          ? clsx(
                                                'bg-linear-to-br from-primary-100 to-primary-200',
                                                'dark:from-slate-700 dark:to-slate-600',
                                                'animate-pulse'
                                            )
                                          : clsx(
                                                'bg-slate-100 dark:bg-slate-700',
                                                'group-hover:bg-primary-100 dark:group-hover:bg-slate-600'
                                            )
                                )}
                            >
                                {isProcessing ? (
                                    <Loader2 className="h-8 w-8 text-primary-600 dark:text-primary-400 animate-spin" />
                                ) : isDragging ? (
                                    <Upload className="h-8 w-8 text-primary-600 dark:text-primary-400 animate-bounce" />
                                ) : documents.length > 0 && !isSingleMode ? (
                                    <Plus className="h-8 w-8 text-slate-500 dark:text-slate-400" />
                                ) : (
                                    <Upload className="h-8 w-8 text-slate-500 dark:text-slate-400" />
                                )}
                            </div>

                            {/* Upload Text */}
                            <div className="relative text-sm text-slate-600 dark:text-slate-400">
                                {isProcessing ? (
                                    <div className="space-y-2">
                                        <span className="font-medium text-primary-600 dark:text-primary-400">
                                            {t(
                                                'documents.processing',
                                                'Processing files...'
                                            )}
                                        </span>
                                        {uploadProgress !== null && (
                                            <div className="w-48 mx-auto">
                                                <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full bg-linear-to-r from-primary-500 to-primary-600 rounded-full transition-all duration-300"
                                                        style={{
                                                            width: `${uploadProgress}%`,
                                                        }}
                                                    />
                                                </div>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                                    {uploadProgress}%
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                ) : isDragging ? (
                                    <span className="font-semibold text-primary-600 dark:text-primary-400">
                                        {t(
                                            'documents.dropHere',
                                            'Drop files here'
                                        )}
                                    </span>
                                ) : (
                                    <>
                                        <span className="font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300">
                                            {documents.length > 0 &&
                                            !isSingleMode
                                                ? t(
                                                      'documents.addMore',
                                                      'Add more files'
                                                  )
                                                : t(
                                                      'documents.clickToUpload',
                                                      'Click to upload'
                                                  )}
                                        </span>
                                        <span className="text-slate-500 dark:text-slate-400">
                                            {' '}
                                            {t(
                                                'documents.orDragDrop',
                                                'or drag and drop'
                                            )}
                                        </span>
                                    </>
                                )}
                            </div>

                            {/* File Restrictions */}
                            <div className="relative mt-3 flex flex-wrap items-center justify-center gap-2">
                                <span
                                    className={clsx(
                                        'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium',
                                        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                                    )}
                                >
                                    <FileType className="w-3 h-3" />
                                    {acceptedFormats
                                        .toUpperCase()
                                        .replace(/\./g, '')}
                                </span>
                                <span
                                    className={clsx(
                                        'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium',
                                        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                                    )}
                                >
                                    {t('documents.maxSize', 'Max')} {maxSizeMB}
                                    MB
                                </span>
                                {!isSingleMode && (
                                    <span
                                        className={clsx(
                                            'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium',
                                            'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                                        )}
                                    >
                                        {t('documents.upTo', 'Up to')}{' '}
                                        {maxFiles}{' '}
                                        {t('documents.files', 'files')}
                                    </span>
                                )}
                            </div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                className="sr-only"
                                accept={acceptedFormats}
                                onChange={handleFileChange}
                                multiple={!isSingleMode}
                            />
                        </label>
                    )}
                </div>
            )
        }
    )

DocumentUploadField.displayName = 'DocumentUploadField'
