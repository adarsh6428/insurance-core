/**
 * DocumentSectionRenderer - ProductConfig-driven document upload section
 *
 * Reads DOCUMENTSECTION fields from ProductConfig and renders a
 * DocumentUploadField for each field. No AI validation, no grouping,
 * no document master integration - purely driven by ProductConfig.
 *
 * Metadata properties (optional JSON in ProductKeyword.metadata):
 *   acceptformats  - Allowed file extensions (default: ".pdf,.jpg,.jpeg,.png")
 *   maxfilesize    - Max file size in MB (default: 5)
 *   multiple       - false|true|number for max count (default: true)
 *   doctype        - Document type for SaveDocs API (e.g., "ID_PROOF", "QUOTATION")
 *   docsubtype     - Document subtype for SaveDocs API (default: "OTHER")
 *   persontype     - Person type for SaveDocs API (default: "PROPOSER")
 *   helpertext     - Helper text below the label
 */
import React, { useState, useCallback, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { FileText } from 'lucide-react'
import { useProductConfig } from '@/context/ProductConfigContext'
import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import type { QuoteDocuments } from './documents/types'
import { DocumentUploadField } from './documents/DocumentUploadField'
import { DocumentViewerModal } from './documents/DocumentViewerModal'
import { DocumentPreview } from './documents/DocumentPreview'
import { downloadDocument } from './documents/utils'
import { parseKeywordMetadata } from '@/services/productConfig/fieldUtils'

interface DocumentSectionRendererProps {
    /** Section names to filter fields from (e.g., ['DOCUMENTSECTION']) */
    sections: string[]
    /** Full form data (documents stored under formData.documents) */
    formData: {
        documents?: QuoteDocuments
        quotationid?: string
        quotationgroupid?: string
        [key: string]: unknown
    }
    /** Callback to update form data */
    updateFormData: (updates: Record<string, unknown>) => void
    /** Error field set from validation */
    errorFields?: Set<string>
    /** Read-only mode for review */
    readOnly?: boolean
    /** GCS bucket path code for SaveDocs API */
    gcbucketpathcode?: string
    /** Journey types for SaveDocs API (default: ['QUOTATION']) */
    journeyapplicable?: string[]
    /** Reference ID key name for SaveDocs API (default: 'refid') */
    referenceidkey?: string
}

/** Parsed metadata for a document field */
interface DocFieldMeta {
    acceptformats: string
    maxfilesize: number
    multiple: boolean | number
    doctype?: string
    docsubtype: string
    persontype: string
    helpertext?: string
}

/** Default metadata values */
const DEFAULT_META: DocFieldMeta = {
    acceptformats: '.pdf,.jpg,.jpeg,.png',
    maxfilesize: 5,
    multiple: true,
    docsubtype: 'OTHER',
    persontype: 'PROPOSER',
}

function parseDocMeta(field: { metadata?: string }): DocFieldMeta {
    const raw = parseKeywordMetadata(
        field as Parameters<typeof parseKeywordMetadata>[0]
    )
    return {
        acceptformats:
            typeof raw.acceptformats === 'string'
                ? raw.acceptformats
                : DEFAULT_META.acceptformats,
        maxfilesize:
            typeof raw.maxfilesize === 'number'
                ? raw.maxfilesize
                : DEFAULT_META.maxfilesize,
        multiple:
            raw.multiple !== undefined
                ? (raw.multiple as boolean | number)
                : DEFAULT_META.multiple,
        doctype: typeof raw.doctype === 'string' ? raw.doctype : undefined,
        docsubtype:
            typeof raw.docsubtype === 'string'
                ? raw.docsubtype
                : DEFAULT_META.docsubtype,
        persontype:
            typeof raw.persontype === 'string'
                ? raw.persontype
                : DEFAULT_META.persontype,
        helpertext:
            typeof raw.helpertext === 'string' ? raw.helpertext : undefined,
    }
}

export const DocumentSectionRenderer: React.FC<
    DocumentSectionRendererProps
> = ({
    sections,
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
    gcbucketpathcode,
    journeyapplicable,
    referenceidkey,
}) => {
    const { t } = useTranslation()
    const { getSectionFields } = useProductConfig()
    const [viewingDocument, setViewingDocument] =
        useState<UploadedDocument | null>(null)

    // Get document fields from ProductConfig
    const documentFields = useMemo(
        () =>
            getSectionFields(sections, {
                excludeRepeaters: true,
                excludeOutputs: true,
            }),
        [getSectionFields, sections]
    )

    /** Collect all available reference IDs from formData + sessionStorage */
    const referenceIds = useMemo(() => {
        const ids: Record<string, string> = {}

        // 1. Collect from formData (authoritative, updated after saves)
        if (formData.quotationid)
            ids.quotationid = formData.quotationid as string
        if (formData.quotationgroupid)
            ids.quotationgroupid = formData.quotationgroupid as string
        if (formData.proposalid) ids.proposalid = formData.proposalid as string
        if (formData.prospectid) ids.prospectid = formData.prospectid as string
        if (formData.customerid) ids.customerid = formData.customerid as string

        // 2. Fill gaps from sessionStorage (set by ApplicationList, BaseReviewStep, save flows)
        try {
            const stored = sessionStorage.getItem('selectedConfig')
            if (stored) {
                const parsed = JSON.parse(stored)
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

        return Object.keys(ids).length > 0 ? ids : undefined
    }, [
        formData.quotationid,
        formData.quotationgroupid,
        formData.proposalid,
        formData.prospectid,
        formData.customerid,
    ])

    /** Derive the primary reference ID key from props or available IDs */
    const effectiveRefKey = useMemo(() => {
        if (referenceidkey) return referenceidkey
        if (referenceIds?.quotationid) return 'quotationid'
        if (referenceIds?.quotationgroupid) return 'quotationgroupid'
        return 'refid'
    }, [referenceidkey, referenceIds])

    const userId = useMemo(() => {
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
    }, [])

    const documents = formData.documents ?? {}

    // Update documents in form data
    const updateDocuments = useCallback(
        (keyword: string, docs: UploadedDocument[]) => {
            updateFormData({
                documents: {
                    ...documents,
                    [keyword]: docs,
                },
            })
        },
        [documents, updateFormData]
    )

    const handleUpload = useCallback(
        (keyword: string) => (docs: UploadedDocument[]) => {
            updateDocuments(keyword, docs)
        },
        [updateDocuments]
    )

    const handleRemove = useCallback(
        (keyword: string) => (docId: string) => {
            const current = documents[keyword] ?? []
            updateDocuments(
                keyword,
                current.filter((d) => d.id !== docId)
            )
        },
        [documents, updateDocuments]
    )

    const handleView = useCallback((doc: UploadedDocument) => {
        setViewingDocument(doc)
    }, [])

    const handleDownload = useCallback(
        (doc: UploadedDocument) => {
            downloadDocument(doc, t)
        },
        [t]
    )

    // Empty state
    if (documentFields.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-3" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t(
                        'documents.noDocumentFields',
                        'No document fields configured for this section.'
                    )}
                </p>
            </div>
        )
    }

    return (
        <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {documentFields.map((field) => {
                    const keyword = field.keyword
                    const fieldDocs = documents[keyword] ?? []
                    const meta = parseDocMeta(field)

                    if (readOnly) {
                        return (
                            <DocumentPreview
                                key={keyword}
                                label={field.keywordcaption}
                                documents={fieldDocs}
                                onView={handleView}
                                onDownload={handleDownload}
                            />
                        )
                    }

                    return (
                        <DocumentUploadField
                            key={keyword}
                            label={field.keywordcaption}
                            documents={fieldDocs}
                            onUpload={handleUpload(keyword)}
                            onRemove={handleRemove(keyword)}
                            onView={handleView}
                            onDownload={handleDownload}
                            required={field.ismandatory}
                            multiple={meta.multiple}
                            acceptedFormats={meta.acceptformats}
                            maxSizeMB={meta.maxfilesize}
                            helperText={meta.helpertext}
                            documentKey={keyword}
                            hasError={errorFields?.has(keyword)}
                            referenceId={referenceIds}
                            userId={userId}
                            doctype={meta.doctype}
                            subtype={meta.docsubtype}
                            persontype={meta.persontype}
                            gcbucketpathcode={gcbucketpathcode}
                            journeyapplicable={journeyapplicable}
                            referenceidkey={effectiveRefKey}
                        />
                    )
                })}
            </div>

            {/* Document viewer modal */}
            {viewingDocument && (
                <DocumentViewerModal
                    document={viewingDocument}
                    onClose={() => setViewingDocument(null)}
                />
            )}
        </>
    )
}

DocumentSectionRenderer.displayName = 'DocumentSectionRenderer'
