/**
 * Document Master Service
 * Fetches document configuration from GetDocMaster API
 */
import { useQuery } from '@tanstack/react-query'
import apiClient from '@/utils/apiClient'
import { CACHE_TIMES, queryKeys } from '@/lib/queryClient'
import { API_ENDPOINTS } from '@/constants/api'
import type { DocumentConfig } from '@/pages/NewBusiness/Shared/components/documents/types'
import type { PersonType } from '@/services/documentService'

// ============================================================================
// Types
// ============================================================================

/** Document label type - indicates if front/back images needed */
export type DocLabelType = 'both' | 'front' | 'back' | 'single'

/** Journey stages where document is applicable */
export type JourneyApplicable =
    | 'QUOTATION'
    | 'PROPOSAL'
    | 'POLICY'
    | 'ENDORSEMENT'
    | 'RENEWAL'

/** Raw document master item from API */
export interface DocMasterItem {
    id: number
    doctype: string
    docsubtypedisplay: string
    docsubtypevalue: string
    journeyapplicable: JourneyApplicable | string
    isdeleted: boolean
    ismandatory: boolean
    doclabel: DocLabelType
    addeddate: string
    updateddate: string
    updatedby: string
    addedby: string
    companycode: string
    regcode: string
    metadata: Record<string, unknown> | null
    lob: string
    sublob: string
    calcstep: string
    transactioncode: string
    productid: string | null
    riderid: string | null
    bucketpathcode: string | null
}

/** API response structure */
export interface DocMasterResponse {
    statusCode: number
    statusMsg: string
    response: DocMasterItem[]
}

/** Request payload for GetDocMaster API */
export interface DocMasterRequest {
    productid: string
    riderid?: string
    lob: string
    transactioncode: string
    calcstep: string
    sublob: string
    prodtype?: string
    versionid?: string
    companycode: string
    journeyapplicable: JourneyApplicable[]
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Fetch document master configuration from API
 */
export const fetchDocMaster = async (
    request: DocMasterRequest
): Promise<DocMasterItem[]> => {
    const payload = {
        productid: request.productid,
        riderid: request.riderid || '0',
        lob: request.lob,
        transactioncode: request.transactioncode,
        calcstep: request.calcstep,
        sublob: request.sublob,
        prodtype: request.prodtype || 'PRODUCT',
        versionid: request.versionid || '1',
        companycode: request.companycode,
        journeyapplicable: request.journeyapplicable,
    }

    const response = await apiClient.post<DocMasterResponse>(
        API_ENDPOINTS.COMMON.GET_DOC_MASTER,
        payload
    )

    if (response.data.statusCode !== 200) {
        throw new Error(
            response.data.statusMsg || 'Failed to fetch document master'
        )
    }

    // Filter out deleted documents
    return response.data.response.filter((doc) => !doc.isdeleted)
}

// ============================================================================
// Transformation Functions
// ============================================================================

/**
 * Map API document subtype — passthrough, DB is source of truth.
 * Previously this mapped unknown subtypes to 'OTHER', destroying the actual value.
 */
const mapDocSubtype = (apiSubtype: string): string => {
    return apiSubtype
}

/**
 * Determine multiple file count based on doclabel
 */
const getMultipleCount = (doclabel: DocLabelType): boolean | number => {
    switch (doclabel) {
        case 'both':
            return 2 // Front and back
        case 'single':
        case 'front':
        case 'back':
            return false // Single file only
        default:
            return 2
    }
}

/**
 * Generate helper text based on document type
 */
const generateHelperText = (doc: DocMasterItem): string => {
    const subtypeUpper = doc.docsubtypevalue.toUpperCase()

    // Common helper texts based on document subtype
    const helperTexts: Record<string, string> = {
        IDPROOF: 'Upload clear copy of your government-issued ID',
        ADDRESSPROOF:
            'Utility bill, bank statement, or rental agreement (not older than 3 months)',
        INCOMEPROOF: 'Salary slip, ITR, or bank statement',
        PANCARD: 'Clear copy of PAN card',
        AADHAAR: 'Clear copy of Aadhaar card (front and back)',
        PASSPORT: 'Passport first and last page',
        CONTRACTDOC: 'Copy of the project contract or work order',
        PROJECTSCHEDULE: 'Gantt chart or project timeline',
        SITELAYOUT: 'Architectural drawings or site layout plan',
        KYCDOC: 'PAN Card, GST Certificate, Company Registration',
        VALUATIONREPORT: 'Property valuation report from certified valuer',
        PREVIOUSPOLICY: 'Copy of previous insurance policy if renewing',
        PROPERTYPHOTO: 'Photos of the insured property (exterior and interior)',
        FINANCIALDOC: 'Financial statements or balance sheet',
    }

    // Check for partial matches
    for (const [key, text] of Object.entries(helperTexts)) {
        if (subtypeUpper.includes(key) || key.includes(subtypeUpper)) {
            return text
        }
    }

    // Default helper text
    if (doc.doclabel === 'both') {
        return 'Upload front and back images of the document'
    }
    return 'Upload clear, readable copy of the document'
}

/**
 * Transform DocMasterItem to DocumentConfig for use in components
 */
export const transformToDocumentConfig = (
    doc: DocMasterItem
): DocumentConfig => {
    return {
        key: doc.docsubtypevalue.toLowerCase().replace(/[^a-z0-9]/g, '_'),
        label: doc.docsubtypedisplay,
        helperText: generateHelperText(doc),
        required: doc.ismandatory,
        multiple: getMultipleCount(doc.doclabel),
        subtype: mapDocSubtype(doc.docsubtypevalue),
        persontype: 'PROPOSER' as PersonType,
        // Store original API data for reference
        _apiData: {
            id: doc.id,
            doctype: doc.doctype,
            docsubtypevalue: doc.docsubtypevalue,
            journeyapplicable: doc.journeyapplicable,
            doclabel: doc.doclabel,
            metadata: doc.metadata,
        },
    }
}

/**
 * Transform array of DocMasterItems to DocumentConfigs
 */
export const transformDocMasterToConfigs = (
    docs: DocMasterItem[]
): DocumentConfig[] => {
    return docs.map(transformToDocumentConfig)
}

/**
 * Group documents by doctype
 */
export const groupDocumentsByType = (
    docs: DocMasterItem[]
): Record<string, DocMasterItem[]> => {
    return docs.reduce(
        (acc, doc) => {
            const type = doc.doctype || 'OTHER'
            if (!acc[type]) {
                acc[type] = []
            }
            acc[type].push(doc)
            return acc
        },
        {} as Record<string, DocMasterItem[]>
    )
}

// ============================================================================
// React Query Hooks
// ============================================================================

/**
 * Hook to fetch document master configuration
 */
export const useDocumentMaster = (
    request: DocMasterRequest | null,
    options?: {
        enabled?: boolean
        staleTime?: number
    }
) => {
    return useQuery({
        queryKey: request
            ? queryKeys.docMaster.config({
                  productid: request.productid,
                  lob: request.lob,
                  sublob: request.sublob,
                  journeyapplicable: request.journeyapplicable,
              })
            : ['docMaster', 'disabled'],
        queryFn: () => fetchDocMaster(request!),
        enabled: !!request && options?.enabled !== false,
        staleTime: options?.staleTime ?? CACHE_TIMES.STATIC.staleTime,
        gcTime: CACHE_TIMES.STATIC.gcTime,
        select: (data) => ({
            raw: data,
            configs: transformDocMasterToConfigs(data),
            grouped: groupDocumentsByType(data),
            mandatoryCount: data.filter((d) => d.ismandatory).length,
            optionalCount: data.filter((d) => !d.ismandatory).length,
        }),
    })
}

/**
 * Hook to get document configs for a specific journey stage
 */
export const useDocumentConfigsForJourney = (
    request: Omit<DocMasterRequest, 'journeyapplicable'>,
    journey: JourneyApplicable,
    options?: { enabled?: boolean }
) => {
    const fullRequest: DocMasterRequest = {
        ...request,
        journeyapplicable: [journey],
    }

    return useDocumentMaster(fullRequest, options)
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Check if all mandatory documents are uploaded
 */
export const validateMandatoryDocuments = (
    configs: DocumentConfig[],
    uploadedDocs: Record<string, unknown[] | undefined>
): { isValid: boolean; missingDocs: string[] } => {
    const mandatoryConfigs = configs.filter((c) => c.required)
    const missingDocs: string[] = []

    for (const config of mandatoryConfigs) {
        const docs = uploadedDocs[config.key]
        if (!docs || docs.length === 0) {
            missingDocs.push(config.label)
        }
    }

    return {
        isValid: missingDocs.length === 0,
        missingDocs,
    }
}

/**
 * Get expected document type code for validation
 */
export const getExpectedDocumentType = (
    docSubtypeValue: string
): string | undefined => {
    const mapping: Record<string, string> = {
        AADHAAR: 'AADHAAR',
        PANCARD: 'PAN',
        PAN: 'PAN',
        DRIVINGLICENSE: 'DRIVING_LICENSE',
        PASSPORT: 'PASSPORT',
        VOTERID: 'VOTER_ID',
        GSTCERTIFICATE: 'GST_CERTIFICATE',
        UTILITYBILL: 'UTILITY_BILL',
        BANKSTATEMENT: 'BANK_STATEMENT',
    }

    const normalized = docSubtypeValue.toUpperCase().replace(/[^A-Z]/g, '')
    return mapping[normalized]
}
