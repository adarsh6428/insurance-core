import React, { useState, useRef, useCallback, useMemo } from 'react'
import {
    ChevronDown,
    Maximize2,
    Trash2,
    Upload,
    FileText,
    CheckCircle,
    FileImage,
    File,
    Shield,
    X,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { Modal } from './Modal'
import { Button, IconButton } from './Button'
import {
    DocumentSubType,
    PersonType,
    useDocumentUpload,
    prepareDocumentPayload,
    DocumentType,
    DocumentUploadResponse,
} from '@/services/documentService'

interface DocumentItem {
    label: string
    file?: File
    selectedFile?: File
    uploadedDate?: string
    previewUrl?: string
    custDocID?: number
    isUploading?: boolean
    uploadProgress?: number
}

interface DocumentUploadSectionProps {
    title: string
    documentType: DocumentType
    documentOptions: Array<{ value: DocumentSubType; label: string }>
    personType?: PersonType
    refId?: string
    required?: boolean
    acceptedFormats?: string
    maxSizeMB?: number
    onUploadSuccess?: (
        docType: DocumentSubType,
        label: string,
        custDocID?: number
    ) => void
    onUploadError?: (error: Error) => void
}

export const DocumentUploadSection: React.FC<DocumentUploadSectionProps> = ({
    title,
    documentType,
    documentOptions,
    personType = 'Insured Person',
    refId = '',
    required = false,
    acceptedFormats = '.pdf,.jpg,.jpeg,.png',
    maxSizeMB = 5,
    onUploadSuccess,
    onUploadError,
}) => {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(true)
    const [selectedDocType, setSelectedDocType] = useState<DocumentSubType>(
        documentOptions[0]?.value
    )
    const [documents, setDocuments] = useState<Record<string, DocumentItem>>({})
    const [showPreview, setShowPreview] = useState(false)
    const [previewUrl, setPreviewUrl] = useState('')
    const [previewTitle, setPreviewTitle] = useState('')
    const [isDragging, setIsDragging] = useState<string | null>(null)

    const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({})
    const dropZoneRefs = useRef<Record<string, HTMLDivElement | null>>({})

    const { mutate: uploadDocument } = useDocumentUpload()

    // Memoize formatted accepted formats
    const formattedAcceptedFormats = useMemo(() => {
        return acceptedFormats
            .split(',')
            .map((ext) => ext.replace('.', '').toUpperCase())
            .join(', ')
    }, [acceptedFormats])

    // Get file icon based on type
    const getFileIcon = useCallback((fileName: string) => {
        const ext = fileName.split('.').pop()?.toLowerCase()
        if (ext === 'pdf') {
            return (
                <FileText className="h-5 w-5 text-rose-500 dark:text-rose-400" />
            )
        }
        if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '')) {
            return (
                <FileImage className="h-5 w-5 text-blue-500 dark:text-blue-400" />
            )
        }
        return <File className="h-5 w-5 text-slate-500 dark:text-slate-400" />
    }, [])

    // Format file size
    const formatFileSize = useCallback((bytes: number) => {
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }, [])

    const handleFileSelect = useCallback(
        (event: React.ChangeEvent<HTMLInputElement>, label: string) => {
            const file = event.target.files?.[0]
            if (!file) return

            // Validate file size
            const maxSizeBytes = maxSizeMB * 1024 * 1024
            if (file.size > maxSizeBytes) {
                const error = new Error(
                    `${t('documents.maxFileSize')}: ${maxSizeMB}MB`
                )
                onUploadError?.(error)
                if (fileInputRefs.current[label]) {
                    fileInputRefs.current[label]!.value = ''
                }
                return
            }

            // Validate file type
            const allowedTypes = acceptedFormats
                .split(',')
                .map((f) => f.trim().toLowerCase())
            const fileExtension =
                '.' + file.name.split('.').pop()?.toLowerCase()
            const isValidType = allowedTypes.some(
                (type) => fileExtension === type
            )

            if (!isValidType) {
                const error = new Error(
                    `${t('documents.acceptedFormats')}: ${formattedAcceptedFormats}`
                )
                onUploadError?.(error)
                if (fileInputRefs.current[label]) {
                    fileInputRefs.current[label]!.value = ''
                }
                return
            }

            // Store selected file without uploading yet
            setDocuments((prev) => ({
                ...prev,
                [label]: {
                    label,
                    selectedFile: file,
                    isUploading: false,
                    uploadProgress: 0,
                },
            }))
        },
        [acceptedFormats, formattedAcceptedFormats, maxSizeMB, onUploadError, t]
    )

    // Drag and drop handlers
    const handleDragEnter = useCallback(
        (e: React.DragEvent<HTMLDivElement>, label: string) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragging(label)
        },
        []
    )

    const handleDragLeave = useCallback(
        (e: React.DragEvent<HTMLDivElement>, label: string) => {
            e.preventDefault()
            e.stopPropagation()
            const rect = dropZoneRefs.current[label]?.getBoundingClientRect()
            if (rect) {
                const { clientX, clientY } = e
                if (
                    clientX < rect.left ||
                    clientX > rect.right ||
                    clientY < rect.top ||
                    clientY > rect.bottom
                ) {
                    setIsDragging(null)
                }
            }
        },
        []
    )

    const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        e.stopPropagation()
    }, [])

    const handleDrop = useCallback(
        (e: React.DragEvent<HTMLDivElement>, label: string) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragging(null)

            const files = e.dataTransfer.files
            if (files && files.length > 0) {
                const file = files[0]

                // Validate file size
                const maxSizeBytes = maxSizeMB * 1024 * 1024
                if (file.size > maxSizeBytes) {
                    const error = new Error(
                        `${t('documents.maxFileSize')}: ${maxSizeMB}MB`
                    )
                    onUploadError?.(error)
                    return
                }

                // Validate file type
                const allowedTypes = acceptedFormats
                    .split(',')
                    .map((f) => f.trim().toLowerCase())
                const fileExtension =
                    '.' + file.name.split('.').pop()?.toLowerCase()
                const isValidType = allowedTypes.some(
                    (type) => fileExtension === type
                )

                if (!isValidType) {
                    const error = new Error(
                        `${t('documents.acceptedFormats')}: ${formattedAcceptedFormats}`
                    )
                    onUploadError?.(error)
                    return
                }

                setDocuments((prev) => ({
                    ...prev,
                    [label]: {
                        label,
                        selectedFile: file,
                        isUploading: false,
                        uploadProgress: 0,
                    },
                }))
            }
        },
        [acceptedFormats, formattedAcceptedFormats, maxSizeMB, onUploadError, t]
    )

    const handleSubmitDocument = useCallback(
        async (label: string) => {
            const doc = documents[label]
            const file = doc?.selectedFile

            if (!file) return

            // Mark as uploading with progress
            setDocuments((prev) => ({
                ...prev,
                [label]: {
                    ...prev[label],
                    isUploading: true,
                    uploadProgress: 0,
                },
            }))

            // Simulate progress
            const progressInterval = setInterval(() => {
                setDocuments((prev) => {
                    const currentDoc = prev[label]
                    if (!currentDoc || !currentDoc.isUploading) {
                        clearInterval(progressInterval)
                        return prev
                    }
                    const newProgress = Math.min(
                        (currentDoc.uploadProgress || 0) + 10,
                        90
                    )
                    return {
                        ...prev,
                        [label]: {
                            ...currentDoc,
                            uploadProgress: newProgress,
                        },
                    }
                })
            }, 200)

            try {
                const payload = await prepareDocumentPayload(
                    { refid: refId },
                    file,
                    documentType,
                    selectedDocType,
                    label,
                    personType,
                    true
                )

                uploadDocument(payload, {
                    onSuccess: (response: DocumentUploadResponse) => {
                        clearInterval(progressInterval)
                        const uploadedDate = new Date().toLocaleDateString(
                            'en-GB',
                            {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                            }
                        )

                        const previewUrl = URL.createObjectURL(file)

                        setDocuments((prev) => ({
                            ...prev,
                            [label]: {
                                label,
                                file,
                                uploadedDate,
                                previewUrl,
                                custDocID:
                                    response?.custDocID || response?.docid,
                                isUploading: false,
                                selectedFile: undefined,
                                uploadProgress: 100,
                            },
                        }))

                        onUploadSuccess?.(
                            selectedDocType,
                            label,
                            response?.custDocID || response?.docid
                        )

                        if (fileInputRefs.current[label]) {
                            fileInputRefs.current[label]!.value = ''
                        }
                    },
                    onError: (error: Error) => {
                        clearInterval(progressInterval)
                        setDocuments((prev) => ({
                            ...prev,
                            [label]: {
                                ...prev[label],
                                isUploading: false,
                                uploadProgress: 0,
                            },
                        }))
                        onUploadError?.(error)
                    },
                })
            } catch (error) {
                clearInterval(progressInterval)
                setDocuments((prev) => ({
                    ...prev,
                    [label]: {
                        ...prev[label],
                        isUploading: false,
                        uploadProgress: 0,
                    },
                }))
                onUploadError?.(error as Error)
            }
        },
        [
            documentType,
            documents,
            onUploadError,
            onUploadSuccess,
            personType,
            refId,
            selectedDocType,
            uploadDocument,
        ]
    )

    const handleDelete = useCallback(
        (label: string) => {
            const doc = documents[label]
            if (doc?.previewUrl) {
                URL.revokeObjectURL(doc.previewUrl)
            }

            setDocuments((prev) => {
                const updated = { ...prev }
                delete updated[label]
                return updated
            })

            if (fileInputRefs.current[label]) {
                fileInputRefs.current[label]!.value = ''
            }
        },
        [documents]
    )

    const handleCancelSelection = useCallback((label: string) => {
        setDocuments((prev) => {
            const updated = { ...prev }
            delete updated[label]
            return updated
        })

        if (fileInputRefs.current[label]) {
            fileInputRefs.current[label]!.value = ''
        }
    }, [])

    const handlePreview = useCallback(
        (label: string) => {
            const doc = documents[label]
            if (doc?.previewUrl) {
                setPreviewUrl(doc.previewUrl)
                setPreviewTitle(label)
                setShowPreview(true)
            }
        },
        [documents]
    )

    const handleUploadClick = useCallback((label: string) => {
        fileInputRefs.current[label]?.click()
    }, [])

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent, label: string) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleUploadClick(label)
            }
        },
        [handleUploadClick]
    )

    // Memoize document labels
    const documentLabels = useMemo(
        () => [
            `${documentOptions.find((opt) => opt.value === selectedDocType)?.label} (${t('documents.front')})`,
            `${documentOptions.find((opt) => opt.value === selectedDocType)?.label} (${t('documents.back')})`,
        ],
        [documentOptions, selectedDocType, t]
    )

    return (
        <div
            className={clsx(
                'overflow-hidden rounded-2xl',
                'bg-linear-to-br from-primary-800 via-primary-700 to-primary-900',
                'dark:from-slate-800 dark:via-slate-800 dark:to-slate-900',
                'shadow-lg shadow-primary-900-20 dark:shadow-black/30',
                'border border-primary-600-50 dark:border-slate-700',
                'transition-all duration-300'
            )}
        >
            {/* Header */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className={clsx(
                    'w-full px-6 py-4 flex items-center justify-between',
                    'text-white',
                    'hover:bg-white/5 dark:hover:bg-white/5',
                    'transition-colors duration-200',
                    'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-inset'
                )}
                aria-expanded={isExpanded}
                aria-controls={`document-section-${title.replace(/\s+/g, '-')}`}
            >
                <div className="flex items-center gap-3">
                    <div
                        className={clsx(
                            'flex h-10 w-10 items-center justify-center rounded-xl',
                            'bg-white/10 dark:bg-white/5',
                            'border border-white/20 dark:border-white/10'
                        )}
                    >
                        <Shield className="h-5 w-5 text-white/90" />
                    </div>
                    <h3 className="text-lg font-semibold tracking-wide">
                        {title}
                    </h3>
                </div>
                <div
                    className={clsx(
                        'flex h-8 w-8 items-center justify-center rounded-lg',
                        'bg-white/10 dark:bg-white/5',
                        'transition-transform duration-300',
                        isExpanded && 'rotate-180'
                    )}
                >
                    <ChevronDown className="h-5 w-5 text-primary-200 dark:text-slate-400" />
                </div>
            </button>

            {/* Content */}
            <div
                id={`document-section-${title.replace(/\s+/g, '-')}`}
                className={clsx(
                    'overflow-hidden transition-all duration-300 ease-out',
                    isExpanded
                        ? 'max-h-[2000px] opacity-100'
                        : 'max-h-0 opacity-0'
                )}
            >
                <div className="px-6 pb-6 space-y-5">
                    {/* Document Type Selector */}
                    <div className="space-y-2">
                        <label
                            className={clsx(
                                'block text-sm font-semibold tracking-wide',
                                'text-white/90 dark:text-slate-200'
                            )}
                        >
                            {t('documents.idProof')}{' '}
                            {required && (
                                <span className="text-rose-400">*</span>
                            )}
                        </label>
                        <div className="relative">
                            <select
                                value={selectedDocType}
                                onChange={(e) =>
                                    setSelectedDocType(
                                        e.target.value as DocumentSubType
                                    )
                                }
                                className={clsx(
                                    'w-full px-4 py-3 pr-10 rounded-xl',
                                    'bg-white/10 dark:bg-slate-800',
                                    'text-white dark:text-slate-200',
                                    'border border-white/20 dark:border-slate-600',
                                    'focus:border-cyan-400 dark:focus:border-cyan-500',
                                    'focus:ring-2 focus:ring-cyan-400/20 dark:focus:ring-cyan-500/20',
                                    'focus:outline-hidden',
                                    'appearance-none cursor-pointer',
                                    'transition-all duration-200'
                                )}
                            >
                                {documentOptions.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                        className="bg-slate-800 text-white"
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown
                                className={clsx(
                                    'absolute right-3 top-1/2 -translate-y-1/2',
                                    'h-5 w-5 text-white/60 dark:text-slate-400',
                                    'pointer-events-none'
                                )}
                            />
                        </div>
                    </div>

                    {/* Document Upload Items */}
                    <div className="space-y-4">
                        {documentLabels.map((label) => {
                            const doc = documents[label]
                            const hasUploadedFile = doc?.file && doc?.custDocID
                            const hasSelectedFile = doc?.selectedFile
                            const isUploading = doc?.isUploading
                            const uploadProgress = doc?.uploadProgress || 0
                            const isCurrentDragging = isDragging === label

                            return (
                                <div key={label} className="space-y-3">
                                    {/* Document Label */}
                                    <div className="flex items-center gap-2">
                                        <div
                                            className={clsx(
                                                'h-1.5 w-1.5 rounded-full',
                                                hasUploadedFile
                                                    ? 'bg-emerald-400'
                                                    : hasSelectedFile
                                                      ? 'bg-amber-400'
                                                      : 'bg-white/40'
                                            )}
                                        />
                                        <span className="text-sm font-medium text-white/90 dark:text-slate-200">
                                            {label}
                                        </span>
                                    </div>

                                    {/* Already Uploaded - Show Preview/Delete */}
                                    {hasUploadedFile && (
                                        <div
                                            className={clsx(
                                                'flex items-center justify-between rounded-xl p-4',
                                                'bg-emerald-500/10 dark:bg-slate-800',
                                                'border border-emerald-400/30 dark:border-emerald-700/50',
                                                'animate-fade-in'
                                            )}
                                        >
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <div
                                                    className={clsx(
                                                        'flex h-10 w-10 items-center justify-center rounded-lg',
                                                        'bg-emerald-500/20 dark:bg-slate-700'
                                                    )}
                                                >
                                                    <CheckCircle className="h-5 w-5 text-emerald-400" />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium text-white dark:text-slate-100">
                                                        {doc.file?.name ||
                                                            t('common.success')}
                                                    </p>
                                                    {doc.uploadedDate && (
                                                        <p className="text-xs text-emerald-300/70 dark:text-emerald-400/70 mt-0.5">
                                                            {doc.uploadedDate}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <IconButton
                                                    variant="ghost"
                                                    onClick={() =>
                                                        handlePreview(label)
                                                    }
                                                    className={clsx(
                                                        'p-2.5 rounded-lg',
                                                        'text-cyan-300 dark:text-cyan-400',
                                                        'hover:bg-white/10 dark:hover:bg-white/5',
                                                        'transition-colors duration-200',
                                                        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan-400'
                                                    )}
                                                    aria-label={t(
                                                        'common.view'
                                                    )}
                                                    icon={
                                                        <Maximize2 className="h-4 w-4" />
                                                    }
                                                />
                                                <IconButton
                                                    variant="ghost"
                                                    onClick={() =>
                                                        handleDelete(label)
                                                    }
                                                    className={clsx(
                                                        'p-2.5 rounded-lg',
                                                        'text-rose-300 dark:text-rose-400',
                                                        'hover:bg-white/10 dark:hover:bg-white/5',
                                                        'transition-colors duration-200',
                                                        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-400'
                                                    )}
                                                    aria-label={t(
                                                        'documents.deleteDocument'
                                                    )}
                                                    icon={
                                                        <Trash2 className="h-4 w-4" />
                                                    }
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* File Selected - Show Submit Button */}
                                    {hasSelectedFile && !hasUploadedFile && (
                                        <div className="space-y-3 animate-fade-in">
                                            <div
                                                className={clsx(
                                                    'flex items-center justify-between rounded-xl p-4',
                                                    'bg-blue-500/10 dark:bg-slate-800',
                                                    'border border-blue-400/30 dark:border-blue-700/50'
                                                )}
                                            >
                                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                                    <div
                                                        className={clsx(
                                                            'flex h-10 w-10 items-center justify-center rounded-lg',
                                                            'bg-blue-500/20 dark:bg-slate-700'
                                                        )}
                                                    >
                                                        {getFileIcon(
                                                            doc.selectedFile
                                                                ?.name || ''
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-medium text-white dark:text-slate-100">
                                                            {
                                                                doc.selectedFile
                                                                    ?.name
                                                            }
                                                        </p>
                                                        <p className="text-xs text-blue-300/70 dark:text-blue-400/70 mt-0.5">
                                                            {formatFileSize(
                                                                doc
                                                                    .selectedFile!
                                                                    .size
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <IconButton
                                                    variant="ghost"
                                                    onClick={() =>
                                                        handleCancelSelection(
                                                            label
                                                        )
                                                    }
                                                    disabled={isUploading}
                                                    className={clsx(
                                                        'p-2.5 rounded-lg',
                                                        'text-rose-300 dark:text-rose-400',
                                                        'hover:bg-white/10 dark:hover:bg-white/5',
                                                        'transition-colors duration-200',
                                                        'disabled:opacity-50 disabled:cursor-not-allowed',
                                                        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-400'
                                                    )}
                                                    aria-label={t(
                                                        'common.cancel'
                                                    )}
                                                    icon={
                                                        <X className="h-4 w-4" />
                                                    }
                                                />
                                            </div>

                                            {/* Upload Progress */}
                                            {isUploading &&
                                                uploadProgress > 0 && (
                                                    <div className="px-1">
                                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                                                            <div
                                                                className={clsx(
                                                                    'h-full rounded-full transition-all duration-300 ease-out',
                                                                    'bg-linear-to-r from-cyan-400 to-cyan-500'
                                                                )}
                                                                style={{
                                                                    width: `${uploadProgress}%`,
                                                                }}
                                                            />
                                                        </div>
                                                        <p className="mt-1.5 text-xs text-white/60">
                                                            {uploadProgress}%{' '}
                                                            {t(
                                                                'common.loading'
                                                            )}
                                                        </p>
                                                    </div>
                                                )}

                                            {/* Submit Button */}
                                            <Button
                                                onClick={() =>
                                                    handleSubmitDocument(label)
                                                }
                                                disabled={isUploading}
                                                loading={isUploading}
                                                icon={
                                                    !isUploading ? (
                                                        <Upload className="h-4 w-4" />
                                                    ) : undefined
                                                }
                                                fullWidth
                                                className={clsx(
                                                    'px-6 py-3 rounded-xl',
                                                    'bg-linear-to-r from-cyan-500 to-cyan-600',
                                                    'dark:from-cyan-600 dark:to-cyan-700',
                                                    'text-white font-semibold',
                                                    'shadow-lg shadow-cyan-500/20 dark:shadow-cyan-900/30',
                                                    'hover:from-cyan-400 hover:to-cyan-500',
                                                    'dark:hover:from-cyan-500 dark:hover:to-cyan-600',
                                                    'disabled:opacity-60 disabled:cursor-not-allowed',
                                                    'disabled:hover:from-cyan-500 disabled:hover:to-cyan-600',
                                                    'transition-all duration-200',
                                                    'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-800'
                                                )}
                                            >
                                                {isUploading
                                                    ? t(
                                                          'documents.uploadingToServer'
                                                      )
                                                    : t(
                                                          'documents.submitDocument'
                                                      )}
                                            </Button>
                                        </div>
                                    )}

                                    {/* No File - Show Drop Zone */}
                                    {!hasSelectedFile && !hasUploadedFile && (
                                        <>
                                            <input
                                                ref={(el) =>
                                                    (fileInputRefs.current[
                                                        label
                                                    ] = el)
                                                }
                                                type="file"
                                                className="hidden"
                                                accept={acceptedFormats}
                                                onChange={(e) =>
                                                    handleFileSelect(e, label)
                                                }
                                                aria-label={label}
                                            />
                                            <div
                                                ref={(el) =>
                                                    (dropZoneRefs.current[
                                                        label
                                                    ] = el)
                                                }
                                                role="button"
                                                tabIndex={0}
                                                onClick={() =>
                                                    handleUploadClick(label)
                                                }
                                                onKeyDown={(e) =>
                                                    handleKeyDown(e, label)
                                                }
                                                onDragEnter={(e) =>
                                                    handleDragEnter(e, label)
                                                }
                                                onDragLeave={(e) =>
                                                    handleDragLeave(e, label)
                                                }
                                                onDragOver={handleDragOver}
                                                onDrop={(e) =>
                                                    handleDrop(e, label)
                                                }
                                                className={clsx(
                                                    'group relative flex items-center gap-3 rounded-xl px-5 py-4',
                                                    'cursor-pointer',
                                                    'transition-all duration-200',
                                                    'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan-400',
                                                    isCurrentDragging
                                                        ? clsx(
                                                              'bg-cyan-500/20 dark:bg-slate-700',
                                                              'border-2 border-dashed border-cyan-400 dark:border-cyan-500',
                                                              'scale-[1.02]'
                                                          )
                                                        : clsx(
                                                              'bg-white/5 dark:bg-slate-800',
                                                              'border-2 border-dashed border-white/20 dark:border-slate-600',
                                                              'hover:bg-white/10 dark:hover:bg-slate-700',
                                                              'hover:border-white/30 dark:hover:border-slate-500'
                                                          )
                                                )}
                                            >
                                                <div
                                                    className={clsx(
                                                        'flex h-10 w-10 items-center justify-center rounded-lg',
                                                        'transition-all duration-200',
                                                        isCurrentDragging
                                                            ? 'bg-cyan-500/30 dark:bg-slate-600 scale-110'
                                                            : 'bg-white/10 dark:bg-slate-700 group-hover:bg-white/15 dark:group-hover:bg-slate-600'
                                                    )}
                                                >
                                                    <Upload
                                                        className={clsx(
                                                            'h-5 w-5 transition-colors duration-200',
                                                            isCurrentDragging
                                                                ? 'text-cyan-300 dark:text-cyan-400'
                                                                : 'text-white/60 dark:text-slate-400 group-hover:text-white/80 dark:group-hover:text-slate-300'
                                                        )}
                                                    />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p
                                                        className={clsx(
                                                            'text-sm font-medium transition-colors duration-200',
                                                            isCurrentDragging
                                                                ? 'text-cyan-200 dark:text-cyan-300'
                                                                : 'text-white/80 dark:text-slate-300'
                                                        )}
                                                    >
                                                        {isCurrentDragging
                                                            ? t(
                                                                  'documents.dropFileHere'
                                                              )
                                                            : t(
                                                                  'documents.chooseFile'
                                                              )}
                                                    </p>
                                                    <p className="text-xs text-white/40 dark:text-slate-500 mt-0.5">
                                                        {
                                                            formattedAcceptedFormats
                                                        }{' '}
                                                        ({maxSizeMB}MB max)
                                                    </p>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>

            {/* Preview Modal */}
            <Modal
                isOpen={showPreview}
                onClose={() => setShowPreview(false)}
                title={previewTitle}
                size="lg"
            >
                <div className="max-h-[70vh] overflow-auto">
                    {previewUrl && (
                        <div
                            className={clsx(
                                'flex justify-center rounded-xl p-4',
                                'bg-slate-50 dark:bg-slate-800',
                                'border border-slate-200 dark:border-slate-700'
                            )}
                        >
                            {previewUrl.includes('application/pdf') ? (
                                <iframe
                                    src={previewUrl}
                                    className="w-full h-[60vh] rounded-lg"
                                    title={previewTitle}
                                />
                            ) : (
                                <img
                                    src={previewUrl}
                                    alt={previewTitle}
                                    className="max-w-full h-auto rounded-lg shadow-lg"
                                />
                            )}
                        </div>
                    )}
                </div>
                <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <Button
                        variant="outline"
                        onClick={() => setShowPreview(false)}
                    >
                        {t('common.close')}
                    </Button>
                </div>
            </Modal>
        </div>
    )
}
