import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import type { DocumentTypeCode } from '@/components/ui/document-validation/types'

export interface QuoteDocuments {
    [key: string]: UploadedDocument[] | undefined
}

/** API metadata stored with document config */
export interface DocConfigApiData {
    id: number
    doctype: string
    docsubtypevalue: string
    journeyapplicable: string
    doclabel: string
    metadata: Record<string, unknown> | null
}

export interface DocumentConfig {
    key: string
    label: string
    helperText?: string
    required?: boolean
    /** Allow multiple files. Set false for single file, true for unlimited, or number for max count */
    multiple?: boolean | number
    acceptedFormats?: string
    maxSizeMB?: number
    /** Document subtype for API (e.g., 'IDPROOF', 'ADDRESSPROOF', 'RFQ') */
    subtype?: string
    /** Person type for API (default: 'PROPOSER') */
    persontype?: string
    /** Expected document type for AI validation (e.g., 'AADHAAR', 'PAN') */
    expectedDocumentType?: DocumentTypeCode
    /** Enable AI document validation */
    enableValidation?: boolean
    /** Original API data for reference */
    _apiData?: DocConfigApiData
}

export interface DocumentsStepProps {
    /** Form data — optional when inside FormProvider (reads from useFormContext) */
    formData?: {
        documents?: QuoteDocuments
        proposerType?: string
    }
    /** Update handler — optional when inside FormProvider (writes via form.setValue) */
    updateFormData?: (updates: Record<string, unknown>) => void
    /** Read-only mode for review step */
    readOnly?: boolean
    /** Document configuration - different per LOB */
    documentConfig?: DocumentConfig[]
    /** Error fields from validation (uses document keys prefixed with DOC_) */
    errorFields?: Set<string>
    /** Quotation ID for document upload API */
    quotationId?: string
    /** User ID for document upload API */
    userId?: string
}

// Default document config (ID and Address proof - common to most LOBs)
export const DEFAULT_DOCUMENTS: DocumentConfig[] = [
    {
        key: 'idProof',
        label: 'ID Proof (Front & Back)',
        helperText:
            'Aadhar Card, PAN Card, Passport, Driving License, or Voter ID',
        required: false,
        multiple: 2,
        subtype: 'IDPROOF',
        persontype: 'PROPOSER',
    },
    {
        key: 'addressProof',
        label: 'Address Proof',
        helperText:
            'Utility bill, bank statement, rental agreement, or Aadhar (not older than 3 months)',
        required: false,
        multiple: 2,
        subtype: 'ADDRESSPROOF',
        persontype: 'PROPOSER',
    },
]
