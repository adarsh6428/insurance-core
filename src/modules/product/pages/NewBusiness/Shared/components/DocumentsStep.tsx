import React, { useState, useMemo, useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    FileText,
    AlertCircle,
    CheckCircle2,
    Shield,
    Sparkles,
    Loader2,
    Download,
} from 'lucide-react'
import { Card } from '@/components/ui'
import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import {
    DocumentPreview,
    DocumentUploadField,
    DocumentViewerModal,
    DEFAULT_DOCUMENTS,
    downloadDocument,
} from './documents'
import { ValidatedDocumentUpload } from '@/components/ui/document-validation'
import type { DocumentValidationResult } from '@/components/ui/document-validation/types'
import {
    useDocumentMaster,
    getExpectedDocumentType,
    type JourneyApplicable,
} from '@/services/docMasterService'
import {
    useSavedDocuments,
    type SavedDocumentItem,
} from '@/services/documentService'
import type {
    DocumentsStepProps,
    QuoteDocuments,
    DocumentConfig,
} from './documents'

// Re-export types and utilities for backward compatibility
export type { QuoteDocuments, DocumentConfig, DocumentsStepProps }
export { validateRequiredDocuments, DEFAULT_DOCUMENTS } from './documents'

/** Extended props for dynamic document fetching */
export interface DynamicDocumentsStepProps extends DocumentsStepProps {
    /** Product ID for fetching document configs */
    productId?: string
    /** LOB code */
    lob?: string
    /** Sub-LOB code */
    sublob?: string
    /** Company code */
    companycode?: string
    /** Calculation step (e.g., 'NBQUOTE', 'PROP') — defaults to 'NBQUOTE' */
    calcstep?: string
    /** Journey stage for document filtering */
    journey?: JourneyApplicable
    /** Enable AI document validation */
    enableValidation?: boolean
    /** Callback when validation completes */
    onValidationComplete?: (
        docKey: string,
        result: DocumentValidationResult
    ) => void
    /** Callback to save quote/proposal and get reference ID (called if quotationId is missing) */
    onSaveRequired?: () => Promise<string | undefined>
}

export const DocumentsStep: React.FC<DynamicDocumentsStepProps> = ({
    formData: propsFormData,
    updateFormData: propsUpdateFormData,
    readOnly = false,
    documentConfig: staticConfig,
    errorFields = new Set(),
    quotationId,
    userId,
    productId,
    lob,
    sublob,
    companycode,
    calcstep: calcstepProp,
    journey = 'QUOTATION',
    enableValidation = true,
    onValidationComplete,
    onSaveRequired,
}) => {
    const { t } = useTranslation()

    // Resolve from FormProvider context when props not provided
    const formContext = useFormContext()
    const formData =
        propsFormData ??
        (formContext?.getValues() as {
            documents?: QuoteDocuments
            proposerType?: string
        }) ??
        {}
    const updateFormData =
        propsUpdateFormData ??
        ((updates: Record<string, unknown>) => {
            if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        })

    const documents = formData.documents || {}
    const [viewingDocument, setViewingDocument] =
        useState<UploadedDocument | null>(null)

    // Get userId and quotationId from storage if not provided as props
    // Uses same pattern as saveQuotation in productConfig/api.ts
    const effectiveUserId = useMemo(() => {
        if (userId) return userId
        try {
            const authStorage = sessionStorage.getItem('auth-storage')
            if (authStorage) {
                const parsed = JSON.parse(authStorage)
                return parsed?.state?.user?.id || parsed?.state?.user?.email
            }
        } catch {
            /* ignore */
        }
        return undefined
    }, [userId])

    const effectiveQuotationId = useMemo(() => {
        // Check prop first
        if (quotationId) return quotationId
        // Check formData (updated after save progress)
        const formDataQuotationId = (
            formData as unknown as { quotationid?: string }
        ).quotationid
        if (formDataQuotationId) return formDataQuotationId
        // Fallback to sessionStorage (same as where BaseQuoteWizard stores it)
        try {
            const data = sessionStorage.getItem('selectedConfig')
            return data ? JSON.parse(data)?.quotationid : undefined
        } catch {
            return undefined
        }
    }, [quotationId, formData])

    /** Collect all available reference IDs for SaveDocs multi-ID map */
    const referenceIds = useMemo(() => {
        const ids: Record<string, string> = {}
        if (effectiveQuotationId) {
            ids[journey === 'QUOTATION' ? 'quotationid' : 'proposalid'] =
                effectiveQuotationId
        }
        try {
            const config = sessionStorage.getItem('selectedConfig')
            if (config) {
                const parsed = JSON.parse(config)
                for (const key of [
                    'quotationid',
                    'quotationgroupid',
                    'proposalid',
                    'prospectid',
                    'customerid',
                ]) {
                    if (parsed?.[key] && !ids[key]) ids[key] = parsed[key]
                }
            }
        } catch {
            /* ignore */
        }
        return ids
    }, [effectiveQuotationId, journey])

    // Fetch saved documents when user navigates to Documents step (lazy loading)
    // Similar to how Terms step fetches getQuotPolTermCondition
    const referenceIdKey =
        journey === 'QUOTATION' ? 'quotationid' : 'proposalid'
    const { data: savedDocuments, isLoading: isLoadingSavedDocs } =
        useSavedDocuments(referenceIdKey, effectiveQuotationId, [journey])

    // Map saved documents to UploadedDocument format and merge with current documents
    const [hasMergedSavedDocs, setHasMergedSavedDocs] = useState(false)

    useEffect(() => {
        if (
            savedDocuments &&
            savedDocuments.length > 0 &&
            !hasMergedSavedDocs
        ) {
            // Group saved documents by subtype (document key)
            const savedDocsMap: Record<string, UploadedDocument[]> = {}

            savedDocuments.forEach((doc: SavedDocumentItem) => {
                // Use shortname (docsubtypevalue) as key for matching with document configs
                const docKey =
                    doc.shortname?.toLowerCase() ||
                    doc.label?.toLowerCase().replace(/\s+/g, '') ||
                    'other'

                const uploadedDoc: UploadedDocument = {
                    id: String(doc.docid),
                    name: doc.docname,
                    file: null as unknown as File, // Server document - no local file
                    previewUrl: doc.docpath,
                    uploadedAt: new Date(doc.addeddate),
                    status: 'success',
                    // Store full validation data from GetDocsPath for display
                    metadata: {
                        isServerDocument: true,
                        docid: doc.docid,
                        subtype: doc.shortname,
                        subtypeDisplay: doc.subtypedisplay,
                        doctype: doc.type,
                        qualityScore: doc.qualityanalysis?.score,
                        isValidated: doc.isocrchecked,
                        // Full quality analysis for displaying issues, metrics, detection
                        qualityAnalysis: doc.qualityanalysis || undefined,
                        // Extracted fields with confidence scores
                        extractedData: doc.extractedfields || undefined,
                    },
                }

                if (!savedDocsMap[docKey]) {
                    savedDocsMap[docKey] = []
                }
                savedDocsMap[docKey].push(uploadedDoc)
            })

            // Merge with existing documents (prefer current over saved for same ID)
            const mergedDocs: QuoteDocuments = { ...documents }

            Object.entries(savedDocsMap).forEach(([key, docs]) => {
                // Try to match with document config keys
                const existingDocs = mergedDocs[key] || []
                const existingIds = new Set(existingDocs.map((d) => d.id))

                // Add saved docs that aren't already present
                const newDocs = docs.filter((d) => !existingIds.has(d.id))

                if (newDocs.length > 0) {
                    mergedDocs[key] = [...existingDocs, ...newDocs]
                }
            })

            // Update form data if we have any saved documents
            if (Object.keys(savedDocsMap).length > 0) {
                updateFormData({ documents: mergedDocs })
            }

            setHasMergedSavedDocs(true)
        }
    }, [savedDocuments, hasMergedSavedDocs, documents, updateFormData])

    // Fetch document configs from API if product details provided
    const shouldFetchFromApi = !!(productId && lob && sublob)
    const { data: apiDocData, isLoading: isLoadingDocs } = useDocumentMaster(
        shouldFetchFromApi
            ? {
                  productid: productId!,
                  lob: lob!,
                  sublob: sublob!,
                  transactioncode: 'ISSU',
                  calcstep: calcstepProp || 'NBQUOTE',
                  companycode: companycode || 'DEFAULT',
                  journeyapplicable: [journey],
              }
            : null,
        { enabled: shouldFetchFromApi }
    )

    // Use API configs if available, otherwise use static config or defaults
    const documentConfig = useMemo(() => {
        if (apiDocData?.configs && apiDocData.configs.length > 0) {
            // Add expected document type for validation
            return apiDocData.configs.map((config) => ({
                ...config,
                expectedDocumentType: getExpectedDocumentType(
                    config._apiData?.docsubtypevalue || ''
                ) as DocumentConfig['expectedDocumentType'],
                enableValidation: enableValidation,
            }))
        }
        return staticConfig || DEFAULT_DOCUMENTS
    }, [apiDocData?.configs, staticConfig, enableValidation])

    // Group documents by doctype
    const documentsByType = useMemo(() => {
        const groups: Record<
            string,
            { label: string; docs: DocumentConfig[]; hasRequired: boolean }
        > = {}

        documentConfig.forEach((doc) => {
            const doctype = doc._apiData?.doctype || 'OTHER'
            if (!groups[doctype]) {
                // Format doctype for display (e.g., "ID_PROOF" -> "ID Proof")
                const formattedLabel = doctype
                    .replace(/_/g, ' ')
                    .toLowerCase()
                    .replace(/\b\w/g, (c) => c.toUpperCase())
                groups[doctype] = {
                    label: formattedLabel,
                    docs: [],
                    hasRequired: false,
                }
            }
            groups[doctype].docs.push(doc)
            if (doc.required) {
                groups[doctype].hasRequired = true
            }
        })

        // Sort docs within each group: required first
        Object.values(groups).forEach((group) => {
            group.docs.sort((a, b) => {
                if (a.required && !b.required) return -1
                if (!a.required && b.required) return 1
                return 0
            })
        })

        return groups
    }, [documentConfig])

    // Get ordered doctype keys (required groups first)
    const orderedDoctypes = useMemo(() => {
        return Object.keys(documentsByType).sort((a, b) => {
            // Groups with required docs come first
            if (
                documentsByType[a].hasRequired &&
                !documentsByType[b].hasRequired
            )
                return -1
            if (
                !documentsByType[a].hasRequired &&
                documentsByType[b].hasRequired
            )
                return 1
            return a.localeCompare(b)
        })
    }, [documentsByType])

    const handleDownload = (doc: UploadedDocument) => {
        downloadDocument(doc, t)
    }

    // Read-only mode for review step
    if (readOnly) {
        return (
            <div className="space-y-5 animate-fade-in">
                {documentConfig.map((docConfig, index) => (
                    <div
                        key={docConfig.key}
                        className={clsx(
                            'animate-fade-in',
                            `animate-delay-${Math.min(index + 1, 6)}`
                        )}
                    >
                        <DocumentPreview
                            label={docConfig.label}
                            documents={documents[docConfig.key] || []}
                            onView={(doc) => setViewingDocument(doc)}
                            onDownload={(doc) => handleDownload(doc)}
                        />
                    </div>
                ))}
                {viewingDocument && (
                    <DocumentViewerModal
                        document={viewingDocument}
                        onClose={() => setViewingDocument(null)}
                    />
                )}
            </div>
        )
    }

    const handleDocumentUpload = (
        docType: string,
        docs: UploadedDocument[]
    ) => {
        updateFormData({
            documents: {
                ...documents,
                [docType]: docs,
            },
        })
    }

    const handleDocumentRemove = (docType: string, docId: string) => {
        const currentDocs = documents[docType] || []
        updateFormData({
            documents: {
                ...documents,
                [docType]: currentDocs.filter((d) => d.id !== docId),
            },
        })
    }

    const handleValidationComplete = (
        docKey: string,
        result: DocumentValidationResult,
        _doc: UploadedDocument
    ) => {
        onValidationComplete?.(docKey, result)
    }

    // Loading state while fetching document configs or saved documents
    const isLoading =
        isLoadingDocs || (isLoadingSavedDocs && effectiveQuotationId)
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-16 animate-fade-in">
                <div className="relative">
                    <div className="w-16 h-16 rounded-full bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center">
                        <Loader2 className="w-8 h-8 text-primary-600 dark:text-primary-400 animate-spin" />
                    </div>
                    {isLoadingSavedDocs ? (
                        <Download className="absolute -top-1 -right-1 w-5 h-5 text-primary-500 animate-pulse" />
                    ) : (
                        <Sparkles className="absolute -top-1 -right-1 w-5 h-5 text-secondary-500 animate-pulse" />
                    )}
                </div>
                <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-400">
                    {isLoadingSavedDocs
                        ? t(
                              'documents.loadingSavedDocs',
                              'Loading saved documents...'
                          )
                        : t(
                              'documents.loadingConfig',
                              'Loading document configuration...'
                          )}
                </p>
            </div>
        )
    }

    // Render document upload field based on validation setting
    const renderDocumentField = (docConfig: DocumentConfig) => {
        const commonProps = {
            label: docConfig.label,
            documents: documents[docConfig.key] || [],
            onUpload: (docs: UploadedDocument[]) =>
                handleDocumentUpload(docConfig.key, docs),
            onRemove: (docId: string) =>
                handleDocumentRemove(docConfig.key, docId),
            onView: (doc: UploadedDocument) => setViewingDocument(doc),
            onDownload: handleDownload,
            required: docConfig.required ?? false,
            multiple: docConfig.multiple ?? true,
            helperText: docConfig.helperText,
            acceptedFormats:
                docConfig.acceptedFormats ?? '.pdf,.jpg,.jpeg,.png',
            maxSizeMB: docConfig.maxSizeMB ?? 5,
            documentKey: `DOC_${docConfig.key?.toUpperCase() ?? ''}`,
            hasError: errorFields.has(
                `DOC_${docConfig.key?.toUpperCase() ?? ''}`
            ),
            userId: effectiveUserId,
            // Use raw docsubtypevalue from API for SaveDocs (matches docMaster join)
            subtype: docConfig._apiData?.docsubtypevalue || docConfig.subtype,
            persontype: docConfig.persontype,
            // Include doctype for API matching
            doctype: docConfig._apiData?.doctype,
            // SaveDocs API config
            gcbucketpathcode: `${companycode || 'NVESTDEMO'}_${journey}`,
            referenceIdKey:
                journey === 'QUOTATION' ? 'quotationid' : 'proposalid',
            journeyapplicable: [journey],
            onSaveRequired,
        }

        // Use validated upload for ID documents that benefit from AI validation
        if (enableValidation && docConfig.enableValidation !== false) {
            return (
                <ValidatedDocumentUpload
                    {...commonProps}
                    referenceId={effectiveQuotationId}
                    referenceid={referenceIds}
                    expectedDocumentType={docConfig.expectedDocumentType}
                    enableValidation={true}
                    showExtractedData={true}
                    onValidationComplete={(result, doc) =>
                        handleValidationComplete(docConfig.key, result, doc)
                    }
                />
            )
        }

        // Use standard upload for other documents
        return (
            <DocumentUploadField {...commonProps} referenceId={referenceIds} />
        )
    }

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Guidelines Alert */}
            <div
                className={clsx(
                    'relative overflow-hidden rounded-xl p-5',
                    'bg-linear-to-br from-primary-50 via-primary-100-50 to-primary-50',
                    'dark:from-slate-800 dark:via-slate-800 dark:to-slate-800',
                    'border border-primary-200-60 dark:border-primary-700'
                )}
            >
                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 opacity-10">
                    <Shield className="w-full h-full text-primary-600" />
                </div>

                <div className="relative flex items-start gap-4">
                    <div
                        className={clsx(
                            'shrink-0 w-10 h-10 rounded-xl flex items-center justify-center',
                            'bg-linear-to-br from-primary-500 to-primary-600',
                            'shadow-lg shadow-primary-500-25'
                        )}
                    >
                        <AlertCircle className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold text-primary-800 dark:text-primary-200">
                                {t(
                                    'documents.uploadGuidelines',
                                    'Document Upload Guidelines'
                                )}
                            </h4>
                            {enableValidation && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-secondary-100 text-secondary-700 dark:bg-slate-700 dark:text-secondary-400">
                                    <Sparkles className="w-3 h-3" />
                                    {t(
                                        'documentValidation.aiVerified',
                                        'AI Verified'
                                    )}
                                </span>
                            )}
                        </div>
                        <ul className="space-y-1.5 text-sm text-primary-700 dark:text-primary-300">
                            <li className="flex items-start gap-2">
                                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-primary-500" />
                                <span>
                                    {t(
                                        'documents.clearReadableCopies',
                                        'Upload clear, readable copies of all required documents'
                                    )}
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-primary-500" />
                                <span>
                                    {t(
                                        'documents.multipleFiles',
                                        'You can upload multiple files (front & back) for each document type'
                                    )}
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-primary-500" />
                                <span>
                                    {t(
                                        'documents.acceptedFormats',
                                        'Accepted formats: PDF, JPG, JPEG, PNG'
                                    )}
                                </span>
                            </li>
                            {enableValidation && (
                                <li className="flex items-start gap-2">
                                    <Sparkles className="w-4 h-4 mt-0.5 shrink-0 text-secondary-500" />
                                    <span>
                                        {t(
                                            'documents.aiValidation',
                                            'Documents are automatically validated for quality and authenticity'
                                        )}
                                    </span>
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
            </div>

            {/* Document Cards by Type */}
            {orderedDoctypes.map((doctype) => {
                const group = documentsByType[doctype]
                const requiredCount = group.docs.filter(
                    (d) => d.required
                ).length

                return (
                    <Card key={doctype} variant="default" padding="none">
                        <div className="p-4 space-y-4">
                            {/* Card Header */}
                            <div
                                className={clsx(
                                    'flex items-center gap-3 pb-4',
                                    'border-b border-slate-200/60 dark:border-slate-700/60'
                                )}
                            >
                                <div
                                    className={clsx(
                                        'w-10 h-10 rounded-xl flex items-center justify-center shadow-xs border',
                                        group.hasRequired
                                            ? 'bg-linear-to-br from-rose-100 to-rose-50 dark:from-slate-700 dark:to-slate-800 border-rose-200/60 dark:border-rose-700'
                                            : 'bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800 border-primary-200-60 dark:border-primary-700'
                                    )}
                                >
                                    <FileText
                                        className={clsx(
                                            'w-5 h-5',
                                            group.hasRequired
                                                ? 'text-rose-600 dark:text-rose-400'
                                                : 'text-primary-600 dark:text-primary-400'
                                        )}
                                    />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 font-display">
                                        {t(
                                            `documents.doctype.${doctype}`,
                                            group.label
                                        )}
                                    </h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {group.docs.length}{' '}
                                        {t('common.documents', 'documents')}
                                        {requiredCount > 0 && (
                                            <span className="ml-1 text-rose-500">
                                                ({requiredCount}{' '}
                                                {t(
                                                    'common.required',
                                                    'required'
                                                )}
                                                )
                                            </span>
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Document Upload Fields */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                {group.docs.map((docConfig, index) => (
                                    <div
                                        key={docConfig.key}
                                        className={clsx(
                                            'animate-fade-in',
                                            `animate-delay-${Math.min(index + 1, 6)}`
                                        )}
                                    >
                                        {renderDocumentField(docConfig)}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </Card>
                )
            })}

            {/* Empty state when no documents configured */}
            {documentConfig.length === 0 && (
                <Card variant="default" padding="lg">
                    <div className="text-center py-8">
                        <FileText className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
                        <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
                            {t(
                                'documents.noDocumentsRequired',
                                'No Documents Required'
                            )}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'documents.noDocumentsDesc',
                                'No documents are required for this product at this stage.'
                            )}
                        </p>
                    </div>
                </Card>
            )}

            {/* Document Viewer Modal */}
            {viewingDocument && (
                <DocumentViewerModal
                    document={viewingDocument}
                    onClose={() => setViewingDocument(null)}
                />
            )}
        </div>
    )
}
