/**
 * ValidatedDocumentUpload Component
 * Document upload with integrated validation, OCR, and data extraction display
 */
import React, { useState, useRef, useCallback, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    Upload,
    Loader2,
    Info,
    FileType,
    X,
    Eye,
    Download,
    RotateCw,
    Sparkles,
    ChevronDown,
} from 'lucide-react'
import { toast } from '@/utils/toast'
import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import { DocumentValidationPanel } from './DocumentValidationPanel'
import { DocumentValidationStatus } from './DocumentValidationStatus'
import { useDocumentValidation } from '@/hooks/useDocumentValidation'
import {
    validateFile,
    saveDocumentWithValidation,
    type DocumentSubtype,
    type PersonType,
    DOCUMENT_SUBTYPES,
    PERSON_TYPES,
} from '@/services/documentService'
import { IconButton } from '../Button'
import type { DocumentTypeCode, DocumentValidationResult } from './types'

/**
 * Create empty validation result for documents without validation
 * Used when saving PDFs or when validation is disabled
 */
const createEmptyValidationResult = (): DocumentValidationResult => ({
    status: 'valid',
    isValid: true,
    errors: [],
    warnings: [],
    imageQuality: {
        overallScore: 100,
        sharpness: 100,
        brightness: 100,
        contrast: 100,
        isBlurry: false,
        hasGlare: false,
        hasNoise: false,
        resolution: { width: 0, height: 0, isAdequate: true },
    },
    extraction: undefined,
    authenticity: undefined,
    verificationStatus: 'unverified',
    validatedAt: new Date(),
    processingTime: 0,
})

export interface ValidatedDocumentUploadProps {
    /** Field label */
    label: string
    /** Currently uploaded documents */
    documents: UploadedDocument[]
    /** Callback when documents change */
    onUpload: (docs: UploadedDocument[]) => void
    /** Callback to remove a document */
    onRemove: (docId: string) => void
    /** Callback to view a document */
    onView: (doc: UploadedDocument) => void
    /** Callback to download a document */
    onDownload: (doc: UploadedDocument) => void
    /** Is field required */
    required?: boolean
    /** Multiple file mode: false = single, true = unlimited, number = max count */
    multiple?: boolean | number
    /** Accepted file formats */
    acceptedFormats?: string
    /** Max file size in MB */
    maxSizeMB?: number
    /** Helper text */
    helperText?: string
    /** Document key for form validation */
    documentKey?: string
    /** Has validation error */
    hasError?: boolean
    /** Primary reference ID value for server upload (e.g., quotationid value) */
    referenceId?: string
    /** Full reference ID map (multiple IDs) — passed through to SaveDocs API */
    referenceid?: Record<string, string>
    /** User ID for server upload */
    userId?: string
    /** Document subtype for API - should match docsubtypevalue from docMaster */
    subtype?: DocumentSubtype | string
    /** Person type for API */
    persontype?: PersonType
    /** GC bucket path code for SaveDocs API (e.g., 'NVESTDEMO_QUOTATION') */
    gcbucketpathcode?: string
    /** Reference ID key for SaveDocs API (e.g., 'quotationid', 'proposalid') */
    referenceIdKey?: string
    /** Journey applicable for SaveDocs API */
    journeyapplicable?: string[]
    /** Document type from docMaster (e.g., 'USER_ID_PROOF') */
    doctype?: string
    /** Expected document type for validation */
    expectedDocumentType?: DocumentTypeCode
    /** Enable document validation */
    enableValidation?: boolean
    /** Auto-validate on upload */
    autoValidate?: boolean
    /** Callback when validation completes */
    onValidationComplete?: (
        result: DocumentValidationResult,
        doc: UploadedDocument
    ) => void
    /** Show extracted data after validation */
    showExtractedData?: boolean
    /** Read-only mode */
    readOnly?: boolean
    /** Callback to save parent record and get reference ID (called if referenceId is missing) */
    onSaveRequired?: () => Promise<string | undefined>
}

export const ValidatedDocumentUpload: React.FC<ValidatedDocumentUploadProps> =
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
            referenceid,
            userId,
            subtype = DOCUMENT_SUBTYPES.OTHER,
            persontype = PERSON_TYPES.PROPOSER,
            gcbucketpathcode,
            referenceIdKey,
            journeyapplicable = [],
            doctype,
            expectedDocumentType,
            enableValidation = true,
            autoValidate = true,
            onValidationComplete,
            showExtractedData = true,
            readOnly = false,
            onSaveRequired,
        }) => {
            const { t } = useTranslation()
            const fileInputRef = useRef<HTMLInputElement>(null)
            const blobUrlsRef = useRef<Set<string>>(new Set())

            const [isProcessing, setIsProcessing] = useState(false)
            const [isDragging, setIsDragging] = useState(false)
            const [uploadProgress, setUploadProgress] = useState<number | null>(
                null
            )
            const [currentValidatingDoc, setCurrentValidatingDoc] =
                useState<UploadedDocument | null>(null)
            const [validationResults, setValidationResults] = useState<
                Map<string, DocumentValidationResult>
            >(new Map())
            const [expandedValidation, setExpandedValidation] = useState<
                string | null
            >(null)

            // Use validation hook with progress tracking
            const {
                isValidating,
                progress: validationProgress,
                progressStage,
                validate,
            } = useDocumentValidation({
                expectedType: expectedDocumentType,
                onValidationComplete: (result) => {
                    if (currentValidatingDoc) {
                        setValidationResults((prev) => {
                            const newMap = new Map(prev)
                            newMap.set(currentValidatingDoc.id, result)
                            return newMap
                        })
                        onValidationComplete?.(result, currentValidatingDoc)
                    }
                },
            })

            // Calculate limits
            const maxFiles =
                multiple === false ? 1 : multiple === true ? 10 : multiple
            const isSingleMode = multiple === false
            const canAddMore = documents.length < maxFiles && !readOnly

            // Track saving state per document
            const [savingDocIds, setSavingDocIds] = useState<Set<string>>(
                new Set()
            )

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

                        // Validate file size and type
                        const validation = validateFile(file)
                        if (!validation.valid) {
                            toast.error(
                                validation.error || t('documents.invalidFile')
                            )
                            continue
                        }

                        // Create document object
                        const previewUrl = createPreviewUrl(file)
                        const docId = `${Date.now()}-${i}`
                        const newDoc: UploadedDocument = {
                            id: docId,
                            name: file.name,
                            size: file.size,
                            type: file.type,
                            file,
                            uploadedAt: new Date(),
                            previewUrl,
                        }

                        // Run validation if enabled (images only)
                        if (
                            enableValidation &&
                            autoValidate &&
                            file.type.startsWith('image/')
                        ) {
                            setCurrentValidatingDoc(newDoc)
                            try {
                                const result = await validate(file)
                                setValidationResults((prev) => {
                                    const newMap = new Map(prev)
                                    newMap.set(docId, result)
                                    return newMap
                                })

                                // If validation fails critically, show warning
                                if (
                                    result.status === 'invalid' &&
                                    result.errors.some(
                                        (e) => e.severity === 'critical'
                                    )
                                ) {
                                    toast.warning(
                                        t(
                                            'documentValidation.validationWarning',
                                            'Document has quality issues. Please review.'
                                        )
                                    )
                                }
                            } catch (error) {
                                console.error('Validation error:', error)
                                // Continue - user can still accept/reject
                            }
                        }

                        // Document is NOT saved to server here
                        // User must click Accept to save (handleAccept)
                        newDocuments.push(newDoc)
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

                        // Expand validation panel for first document
                        if (
                            newDocuments[0] &&
                            enableValidation &&
                            showExtractedData
                        ) {
                            setExpandedValidation(newDocuments[0].id)
                        }
                    }

                    if (fileInputRef.current) fileInputRef.current.value = ''
                    setIsProcessing(false)
                    setUploadProgress(null)
                    setCurrentValidatingDoc(null)
                },
                [
                    documents,
                    maxFiles,
                    isSingleMode,
                    enableValidation,
                    autoValidate,
                    showExtractedData,
                    validate,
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

            const handleRemove = useCallback(
                (docId: string) => {
                    onRemove(docId)
                    setValidationResults((prev) => {
                        const newMap = new Map(prev)
                        newMap.delete(docId)
                        return newMap
                    })
                    if (expandedValidation === docId) {
                        setExpandedValidation(null)
                    }
                },
                [onRemove, expandedValidation]
            )

            const handleRevalidate = useCallback(
                async (doc: UploadedDocument) => {
                    if (!doc.file) return
                    setCurrentValidatingDoc(doc)
                    try {
                        const result = await validate(doc.file)
                        setValidationResults((prev) => {
                            const newMap = new Map(prev)
                            newMap.set(doc.id, result)
                            return newMap
                        })
                    } catch (error) {
                        console.error('Revalidation error:', error)
                        toast.error(
                            t(
                                'documentValidation.revalidationFailed',
                                'Failed to revalidate document'
                            )
                        )
                    }
                    setCurrentValidatingDoc(null)
                },
                [validate, t]
            )

            /**
             * Save document to server on Accept
             * Uses validation result if available, otherwise creates empty result
             */
            const handleAccept = useCallback(
                async (docId: string) => {
                    const doc = documents.find((d) => d.id === docId)
                    if (!doc?.file) {
                        toast.error(
                            t('documentValidation.noFile', 'No file to save')
                        )
                        return
                    }

                    // Start saving
                    setSavingDocIds((prev) => new Set(prev).add(docId))

                    try {
                        // Get or create referenceId
                        let currentReferenceId = referenceId

                        // If referenceId is missing and we have a save callback, call it first
                        if (!currentReferenceId && onSaveRequired) {
                            toast.info(
                                t(
                                    'documentValidation.savingRecord',
                                    'Saving record first...'
                                )
                            )
                            currentReferenceId = await onSaveRequired()
                            if (!currentReferenceId) {
                                toast.error(
                                    t(
                                        'documentValidation.saveRecordFailed',
                                        'Failed to save record'
                                    )
                                )
                                return
                            }
                        }

                        // Check if we can save to server
                        if (
                            !currentReferenceId ||
                            !userId ||
                            !gcbucketpathcode ||
                            !referenceIdKey
                        ) {
                            console.warn(
                                '[ValidatedDocumentUpload] Cannot save to server - missing config:',
                                {
                                    referenceId: !!currentReferenceId,
                                    userId: !!userId,
                                    gcbucketpathcode: !!gcbucketpathcode,
                                    referenceIdKey: !!referenceIdKey,
                                }
                            )
                            // Just mark as accepted locally if server config is missing
                            setValidationResults((prev) => {
                                const newMap = new Map(prev)
                                const result = prev.get(docId)
                                if (result) {
                                    newMap.set(docId, {
                                        ...result,
                                        verificationStatus: 'verified',
                                        status: 'valid',
                                        isValid: true,
                                    })
                                }
                                return newMap
                            })
                            setExpandedValidation(null)
                            toast.success(
                                t(
                                    'documentValidation.accepted',
                                    'Document accepted'
                                )
                            )
                            return
                        }

                        // Get validation result or create empty one
                        const validationResult =
                            validationResults.get(docId) ||
                            createEmptyValidationResult()

                        const result = await saveDocumentWithValidation(
                            doc.file,
                            validationResult,
                            {
                                userid: userId,
                                referenceIdKey: referenceIdKey,
                                referenceIdValue: currentReferenceId,
                                subtype: subtype.toString(),
                                doctype: doctype,
                                persontype: persontype?.toString(),
                                gcbucketpathcode: gcbucketpathcode,
                                journeyapplicable,
                                referenceid,
                            }
                        )

                        // Update document with server ID
                        if (result.docid) {
                            const updatedDocs = documents.map((d) =>
                                d.id === docId
                                    ? {
                                          ...d,
                                          id: String(result.docid),
                                          documentId: result.docid,
                                      }
                                    : d
                            )
                            onUpload(updatedDocs)
                        }

                        // Update validation status
                        setValidationResults((prev) => {
                            const newMap = new Map(prev)
                            const existing = prev.get(docId)
                            if (existing) {
                                newMap.set(docId, {
                                    ...existing,
                                    verificationStatus: 'verified',
                                    status: 'valid',
                                    isValid: true,
                                })
                            }
                            return newMap
                        })

                        // Collapse the panel after successful save
                        setExpandedValidation(null)

                        toast.success(
                            t(
                                'documentValidation.savedToServer',
                                'Document saved successfully'
                            )
                        )
                    } catch (err) {
                        console.error('SaveDocs error:', err)
                        toast.error(
                            t('documents.uploadFailed', { fileName: doc.name })
                        )
                    } finally {
                        setSavingDocIds((prev) => {
                            const newSet = new Set(prev)
                            newSet.delete(docId)
                            return newSet
                        })
                    }
                },
                [
                    documents,
                    validationResults,
                    userId,
                    referenceIdKey,
                    referenceId,
                    referenceid,
                    subtype,
                    persontype,
                    gcbucketpathcode,
                    journeyapplicable,
                    onUpload,
                    onSaveRequired,
                    t,
                ]
            )

            const handleReject = useCallback(
                (docId: string) => {
                    setValidationResults((prev) => {
                        const newMap = new Map(prev)
                        const result = prev.get(docId)
                        if (result) {
                            newMap.set(docId, {
                                ...result,
                                verificationStatus: 'rejected',
                                status: 'invalid',
                                isValid: false,
                            })
                        }
                        return newMap
                    })
                    handleRemove(docId)
                    toast.info(
                        t('documentValidation.rejected', 'Document rejected')
                    )
                },
                [handleRemove, t]
            )

            const handleFieldEdit = useCallback(
                (docId: string, fieldKey: string, newValue: string) => {
                    setValidationResults((prev) => {
                        const newMap = new Map(prev)
                        const result = prev.get(docId)
                        if (result?.extraction) {
                            newMap.set(docId, {
                                ...result,
                                extraction: {
                                    ...result.extraction,
                                    fields: result.extraction.fields.map((f) =>
                                        f.key === fieldKey
                                            ? {
                                                  ...f,
                                                  value: newValue,
                                                  isEdited: true,
                                                  originalValue:
                                                      f.originalValue ||
                                                      f.value,
                                              }
                                            : f
                                    ),
                                },
                            })
                        }
                        return newMap
                    })
                },
                []
            )

            // Show error state only when explicitly set AND no documents uploaded
            const showError = hasError && documents.length === 0

            return (
                <div
                    className="space-y-4"
                    data-keyword={documentKey}
                    data-mandatory={required ? 'true' : undefined}
                >
                    {/* Hidden input for form validation */}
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
                            {enableValidation && (
                                <span className="px-1.5 py-0.5 text-xs font-medium rounded bg-primary-100 text-primary-600 dark:bg-slate-700 dark:text-primary-400 flex items-center gap-1">
                                    <Sparkles className="w-3 h-3" />
                                    {t(
                                        'documentValidation.aiVerified',
                                        'AI Verified'
                                    )}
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

                    {/* Uploaded documents with validation panels */}
                    {documents.length > 0 && (
                        <div className="space-y-3">
                            {documents.map((doc) => {
                                const docValidation = validationResults.get(
                                    doc.id
                                )
                                const isExpanded = expandedValidation === doc.id
                                const isCurrentlyValidating =
                                    currentValidatingDoc?.id === doc.id &&
                                    isValidating

                                return (
                                    <div
                                        key={doc.id}
                                        className={clsx(
                                            'rounded-xl overflow-hidden',
                                            'border border-slate-200 dark:border-slate-700',
                                            'bg-white dark:bg-slate-900',
                                            'shadow-xs hover:shadow-md transition-shadow duration-200'
                                        )}
                                    >
                                        {/* Document header */}
                                        <div
                                            className={clsx(
                                                'flex items-center justify-between p-3',
                                                'bg-linear-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-850',
                                                enableValidation &&
                                                    showExtractedData &&
                                                    'cursor-pointer'
                                            )}
                                            onClick={() => {
                                                if (
                                                    enableValidation &&
                                                    showExtractedData
                                                ) {
                                                    setExpandedValidation(
                                                        isExpanded
                                                            ? null
                                                            : doc.id
                                                    )
                                                }
                                            }}
                                        >
                                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                                {/* Thumbnail or icon */}
                                                {doc.type?.startsWith(
                                                    'image/'
                                                ) && doc.previewUrl ? (
                                                    <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 ring-2 ring-slate-200 dark:ring-slate-700">
                                                        <img
                                                            src={doc.previewUrl}
                                                            alt={doc.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="w-12 h-12 rounded-lg shrink-0 flex items-center justify-center bg-slate-100 dark:bg-slate-800">
                                                        <FileType className="w-6 h-6 text-slate-400" />
                                                    </div>
                                                )}

                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                                                        {doc.name}
                                                    </p>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                                            {doc.size
                                                                ? `${(doc.size / 1024).toFixed(1)} KB`
                                                                : null}
                                                        </span>

                                                        {/* Validation status */}
                                                        {enableValidation &&
                                                            docValidation && (
                                                                <>
                                                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                                                    <DocumentValidationStatus
                                                                        status={
                                                                            docValidation.status
                                                                        }
                                                                        size="sm"
                                                                        showLabel={
                                                                            false
                                                                        }
                                                                    />
                                                                </>
                                                            )}

                                                        {isCurrentlyValidating && (
                                                            <>
                                                                <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                                                <span className="flex items-center gap-1 text-xs text-primary-600 dark:text-primary-400">
                                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                                    {t(
                                                                        'documentValidation.analyzing',
                                                                        'Analyzing...'
                                                                    )}
                                                                </span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Actions */}
                                            <div className="flex items-center gap-1">
                                                <IconButton
                                                    variant="ghost"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        onView(doc)
                                                    }}
                                                    className="p-2 rounded-lg text-primary-600 dark:text-primary-400 hover:bg-primary-100 dark:hover:bg-slate-600 transition-colors"
                                                    aria-label={t(
                                                        'common.view',
                                                        'View'
                                                    )}
                                                    icon={
                                                        <Eye className="w-4 h-4" />
                                                    }
                                                />
                                                <IconButton
                                                    variant="ghost"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        onDownload(doc)
                                                    }}
                                                    className="p-2 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 transition-colors"
                                                    aria-label={t(
                                                        'common.download',
                                                        'Download'
                                                    )}
                                                    icon={
                                                        <Download className="w-4 h-4" />
                                                    }
                                                />
                                                {enableValidation &&
                                                    doc.file && (
                                                        <IconButton
                                                            variant="ghost"
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                handleRevalidate(
                                                                    doc
                                                                )
                                                            }}
                                                            disabled={
                                                                isCurrentlyValidating
                                                            }
                                                            className="p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                                                            aria-label={t(
                                                                'documentValidation.revalidate',
                                                                'Re-validate'
                                                            )}
                                                            icon={
                                                                <RotateCw
                                                                    className={clsx(
                                                                        'w-4 h-4',
                                                                        isCurrentlyValidating &&
                                                                            'animate-spin'
                                                                    )}
                                                                />
                                                            }
                                                        />
                                                    )}
                                                {!readOnly && (
                                                    <IconButton
                                                        variant="ghost"
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            handleRemove(doc.id)
                                                        }}
                                                        className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/30 transition-colors"
                                                        aria-label={t(
                                                            'common.remove',
                                                            'Remove'
                                                        )}
                                                        icon={
                                                            <X className="w-4 h-4" />
                                                        }
                                                    />
                                                )}

                                                {/* Collapsible indicator */}
                                                {enableValidation &&
                                                    showExtractedData &&
                                                    docValidation && (
                                                        <div className="ml-1 pl-1 border-l border-slate-200 dark:border-slate-700">
                                                            <ChevronDown
                                                                className={clsx(
                                                                    'w-5 h-5 text-slate-400 dark:text-slate-500 transition-transform duration-300',
                                                                    isExpanded &&
                                                                        'rotate-180'
                                                                )}
                                                            />
                                                        </div>
                                                    )}
                                            </div>
                                        </div>

                                        {/* Validation panel (expanded) */}
                                        {enableValidation &&
                                            showExtractedData &&
                                            docValidation && (
                                                <div
                                                    className={clsx(
                                                        'transition-all duration-300 ease-out overflow-hidden',
                                                        isExpanded
                                                            ? 'max-h-[1500px] opacity-100'
                                                            : 'max-h-0 opacity-0'
                                                    )}
                                                >
                                                    <div className="border-t border-slate-200 dark:border-slate-700">
                                                        <DocumentValidationPanel
                                                            validationResult={
                                                                docValidation
                                                            }
                                                            documentName={
                                                                doc.name
                                                            }
                                                            expectedDocumentType={
                                                                expectedDocumentType
                                                            }
                                                            onReupload={() =>
                                                                handleRemove(
                                                                    doc.id
                                                                )
                                                            }
                                                            onAccept={() =>
                                                                handleAccept(
                                                                    doc.id
                                                                )
                                                            }
                                                            onReject={() =>
                                                                handleReject(
                                                                    doc.id
                                                                )
                                                            }
                                                            onFieldEdit={(
                                                                fieldKey,
                                                                newValue
                                                            ) =>
                                                                handleFieldEdit(
                                                                    doc.id,
                                                                    fieldKey,
                                                                    newValue
                                                                )
                                                            }
                                                            isCollapsible={
                                                                false
                                                            }
                                                            defaultExpanded={
                                                                true
                                                            }
                                                            readOnly={readOnly}
                                                            isSaving={savingDocIds.has(
                                                                doc.id
                                                            )}
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                    </div>
                                )
                            })}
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
                                          'scale-[1.02] shadow-lg shadow-slate-500/10'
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
                            {/* Background pattern */}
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

                            {/* Upload icon */}
                            <div
                                className={clsx(
                                    'relative mb-4 rounded-full p-4 transition-all duration-300',
                                    isProcessing
                                        ? 'bg-primary-100 dark:bg-slate-700'
                                        : isDragging
                                          ? 'bg-linear-to-br from-primary-100 to-primary-200 dark:from-slate-700 dark:to-slate-600 animate-pulse'
                                          : 'bg-slate-100 dark:bg-slate-700'
                                )}
                            >
                                {isProcessing ? (
                                    <Loader2 className="h-8 w-8 text-primary-600 dark:text-primary-400 animate-spin" />
                                ) : isDragging ? (
                                    <Upload className="h-8 w-8 text-primary-600 dark:text-primary-400 animate-bounce" />
                                ) : (
                                    <Upload className="h-8 w-8 text-slate-500 dark:text-slate-400" />
                                )}
                            </div>

                            {/* Upload text */}
                            <div className="relative text-sm text-slate-600 dark:text-slate-400">
                                {isProcessing ? (
                                    <div className="space-y-2">
                                        <span className="font-medium text-primary-600 dark:text-primary-400">
                                            {isValidating
                                                ? progressStage ||
                                                  t(
                                                      'documentValidation.analyzing',
                                                      'Analyzing document...'
                                                  )
                                                : t(
                                                      'documents.processing',
                                                      'Processing files...'
                                                  )}
                                        </span>
                                        <div className="w-48 mx-auto">
                                            <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-linear-to-r from-primary-500 to-primary-600 rounded-full transition-all duration-300"
                                                    style={{
                                                        width: `${isValidating ? validationProgress : uploadProgress || 0}%`,
                                                    }}
                                                />
                                            </div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                                {isValidating
                                                    ? validationProgress
                                                    : uploadProgress || 0}
                                                %
                                            </p>
                                        </div>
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

                            {/* File restrictions */}
                            <div className="relative mt-3 flex flex-wrap items-center justify-center gap-2">
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400">
                                    <FileType className="w-3 h-3" />
                                    {acceptedFormats
                                        .toUpperCase()
                                        .replace(/\./g, '')}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400">
                                    {t('documents.maxSize', 'Max')} {maxSizeMB}
                                    MB
                                </span>
                                {enableValidation && (
                                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-600 dark:bg-slate-700 dark:text-primary-400">
                                        <Sparkles className="w-3 h-3" />
                                        {t(
                                            'documentValidation.autoValidation',
                                            'Auto-validation'
                                        )}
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

ValidatedDocumentUpload.displayName = 'ValidatedDocumentUpload'
