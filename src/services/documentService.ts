/**
 * Document Service - API integration for document operations
 */
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import apiClient from "@/utils/apiClient";
import { getClientConfig } from "@/config/client";
import { queryKeys } from "@/lib/queryClient";
import { API_ENDPOINTS } from "@/constants/api";
import type {
  DocumentValidationResult,
  ImageQualityResult,
  ExtractionResult,
  ExtractedField,
  VerificationStatus,
} from "@/components/ui/document-validation/types";

// Document type aliases — widened to string so the DB (docMaster) is the source of truth.
// New doctypes/subtypes added to commonconfig.docmaster just work without code changes.
export type DocumentType = string;
export type DocumentSubType = string;

// Alias for backwards compatibility
export type DocumentSubtype = DocumentSubType;

export type PersonType = string;

// Constants for easy access (object-style for code, array for dropdowns)
export const DOCUMENT_SUBTYPES = {
  PAN: "PAN" as DocumentSubType,
  AADHAAR: "AADHAAR" as DocumentSubType,
  DRIVING_LICENSE: "DRIVING_LICENSE" as DocumentSubType,
  PASSPORT: "PASSPORT" as DocumentSubType,
  VOTER_ID: "VOTER_ID" as DocumentSubType,
  IDPROOF: "IDPROOF" as DocumentSubType,
  ADDRESSPROOF: "ADDRESSPROOF" as DocumentSubType,
  INCOMEPROOF: "INCOMEPROOF" as DocumentSubType,
  OTHER: "OTHER" as DocumentSubType,
  ACS: "ACS" as DocumentSubType,
};

export const PERSON_TYPES = {
  INSURED_PERSON: "Insured Person" as PersonType,
  NOMINEE: "Nominee" as PersonType,
  OTHER: "Other" as PersonType,
  PROPOSER: "PROPOSER" as PersonType,
};


// Function to convert file to base64
export const convertFileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(",")[1];
      resolve(base64String);
    };
    reader.onerror = (error) => reject(error);
  });
};


// Default file validation limits
const DEFAULT_MAX_SIZE_MB = 5;
const DEFAULT_ACCEPTED_FORMATS = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];

/**
 * Validate a file for upload
 */
export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export const validateFile = (
  file: File,
  maxSizeMB: number = DEFAULT_MAX_SIZE_MB,
  acceptedFormats: string[] = DEFAULT_ACCEPTED_FORMATS
): FileValidationResult => {
  // Check file size
  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return { valid: false, error: `File size exceeds ${maxSizeMB}MB limit` };
  }

  // Check file type
  if (!acceptedFormats.includes(file.type)) {
    return { valid: false, error: `File type ${file.type} not accepted` };
  }

  return { valid: true };
};

/** Response from document upload API */
export interface DocumentUploadResponse {
  custDocID?: number;
  docid?: number;  // Alias for custDocID
  message?: string;
}

/** Options for document upload */
export interface DocumentUploadOptions {
  /** Document type - should match doctype from docMaster (e.g., 'QUOTATION', 'ID_PROOF') */
  type?: string;
  /** Document subtype - should match docsubtypevalue from docMaster */
  subtype?: string;
  persontype?: string;
  label?: string;
  isOcrchecked?: boolean;
  /** GCS bucket path code (default: 'NVESTDEMO_QUOTATION') — overridable by client apps */
  gcbucketpathcode?: string;
  /** Journey types (default: ['QUOTATION']) */
  journeyapplicable?: string[];
  /** Reference ID key name (default: 'refid') */
  referenceidkey?: string;
  /** Added by user identifier (default: userId param) */
  addedby?: string;
}

/**
 * Upload a single document via SaveDocs API.
 * This is the single common upload method — all document uploads go through here.
 */
export const uploadDocument = async (
  file: File,
  referenceid: Record<string, string>,
  userId: string,
  options: DocumentUploadOptions = {}
): Promise<DocumentUploadResponse> => {
  const base64String = await convertFileToBase64(file);

  const artifact: SaveDocsArtifact = {
    imagefile: base64String,
    filename: file.name,
    type: options.type || 'USER_ID_PROOF',
    subtype: options.subtype || 'OTHER',
    isocrchecked: options.isOcrchecked ?? true,
    contenttype: file.type,
    persontype: options.persontype || 'PROPOSER',
    gcbucketpathcode: options.gcbucketpathcode || 'NVESTDEMO_QUOTATION',
    label: options.label || file.name,
    addedby: options.addedby || userId,
  };

  const payload: SaveDocsPayload = {
    journeyapplicable: options.journeyapplicable || ['QUOTATION'],
    referenceidkey: options.referenceidkey || 'refid',
    referenceid,
    docartifacts: [artifact],
  };

  const response = await apiClient.post(API_ENDPOINTS.DOCUMENTS.SAVE_DOCS, payload);
  const data = response.data;

  // Normalize response — server may return docid at different levels
  return {
    ...data,
    docid: data.docid || data.response?.docid || data.custDocID,
    custDocID: data.custDocID || data.docid || data.response?.docid,
  };
};

/**
 * Upload document with full SaveDocs payload control (advanced API)
 */
export const uploadDocumentWithPayload = async (
  payload: SaveDocsPayload
): Promise<DocumentUploadResponse> => {
  const response = await apiClient.post(API_ENDPOINTS.DOCUMENTS.SAVE_DOCS, payload);
  const data = response.data;
  return {
    ...data,
    docid: data.docid || data.response?.docid || data.custDocID,
    custDocID: data.custDocID || data.docid || data.response?.docid,
  };
};

export const useDocumentUpload = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SaveDocsPayload) => uploadDocumentWithPayload(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
    },
    onError: (error) => {
      throw error; // Re-throw to handle in the component
    },
  });
};

// Helper function to prepare a SaveDocs payload
export const prepareDocumentPayload = async (
  referenceid: Record<string, string>,
  file: File,
  type: DocumentType,
  subtype: DocumentSubType,
  label: string,
  persontype: PersonType,
  isOcrchecked: boolean = true,
  gcbucketpathcode: string = 'NVESTDEMO_QUOTATION',
  journeyapplicable: string[] = ['QUOTATION'],
  referenceidkey: string = 'refid',
): Promise<SaveDocsPayload> => {
  const base64String = await convertFileToBase64(file);

  const artifact: SaveDocsArtifact = {
    imagefile: base64String,
    filename: file.name,
    type,
    subtype,
    isocrchecked: isOcrchecked,
    contenttype: file.type,
    persontype,
    gcbucketpathcode,
    label,
    addedby: getClientConfig().supportEmail,
  };

  return {
    journeyapplicable,
    referenceidkey,
    referenceid,
    docartifacts: [artifact],
  };
};

// Batch submission API for final document submission
export interface BatchSubmissionPayload {
  customerId: string;
  refId: string;
  documentIds: number[];
  submittedAt: string;
}

export interface BatchSubmissionResponse {
  success: boolean;
  submissionId: string;
  message: string;
}

const submitDocumentsBatch = async (
  payload: BatchSubmissionPayload
): Promise<BatchSubmissionResponse> => {
  // This would be your actual batch submission endpoint
  // For now, using the same endpoint pattern
  const response = await apiClient.post("api/SubmitDocumentsBatch", payload);
  return response.data;
};

export const useDocumentBatchSubmit = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BatchSubmissionPayload) =>
      submitDocumentsBatch(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
    },
    onError: (error) => {
      throw error;
    },
  });
};

export const getDocumentsByReferenceId = async (
  refId: string
): Promise<SaveDocsArtifact[]> => {
  try {
    const response = await apiClient.get(`/api/documents?refId=${refId}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

// React Query hook for using the service
export const useDocumentsByReferenceId = (refId: string) => {
  return useQuery({
    queryKey: queryKeys.documents.byReference(refId),
    queryFn: () => getDocumentsByReferenceId(refId),
    enabled: !!refId, // Only run the query if refId exists
  });
};

// ============================================================================
// SaveDocs API with Validation Results
// ============================================================================

/** Quality analysis for API payload */
export interface ApiQualityAnalysis {
  score: number;
  metrics: {
    sharpness: number;
    brightness: number;
    contrast: number;
  };
  resolution: {
    width: number;
    height: number;
    level: 'Low' | 'Medium' | 'High';
  };
  detection: {
    type: string;
    confidence: number;
  };
  issues: Array<{
    code: string;
    message: string;
  }>;
}

/** Extracted field for API payload */
export interface ApiExtractedField {
  key: string;
  value: string;
  confidence: number;
  masked?: boolean;
  edited?: boolean;
  originalValue?: string;
}

/** Extracted fields summary for API payload */
export interface ApiExtractedFields {
  documentType: string;
  fieldsCount: number;
  avgConfidence: number;
  reviewStatus: 'VERIFIED' | 'NEEDS_REVIEW' | 'REJECTED' | 'UNVERIFIED';
  fields: ApiExtractedField[];
}

/** Document artifact for SaveDocs API */
export interface SaveDocsArtifact {
  docid?: number;
  imagefile: string; // base64
  filename: string;
  type: string; // doctype from docMaster (e.g., 'ID_PROOF', 'QUOTATION') — NOT MIME type
  subtype: string; // Document subtype (AADHAAR, PAN, etc.)
  label: string;
  contenttype: string; // MIME type (e.g., 'image/png')
  isocrchecked: boolean;
  persontype: string;
  gcbucketpathcode: string;
  addedby: string | null;
  qualityanalysis?: ApiQualityAnalysis;
  extractedfields?: ApiExtractedFields;
}

/** SaveDocs API request payload */
export interface SaveDocsPayload {
  userid?: string; // Optional — server gets it from auth headers
  journeyapplicable: string[];
  referenceidkey: string;
  referenceid: Record<string, string>;
  docartifacts: SaveDocsArtifact[];
}

/** SaveDocs API response */
export interface SaveDocsResponse {
  success: boolean;
  docid?: number;
  docpath?: string;
  message?: string;
}

/**
 * Map resolution to level string
 */
const getResolutionLevel = (width: number, height: number): 'Low' | 'Medium' | 'High' => {
  const pixels = width * height;
  if (pixels >= 1920 * 1080) return 'High';
  if (pixels >= 1280 * 720) return 'Medium';
  return 'Low';
};

/**
 * Map verification status to API format
 */
const mapVerificationStatus = (status: VerificationStatus): ApiExtractedFields['reviewStatus'] => {
  switch (status) {
    case 'verified': return 'VERIFIED';
    case 'rejected': return 'REJECTED';
    case 'needs_review': return 'NEEDS_REVIEW';
    default: return 'UNVERIFIED';
  }
};

/**
 * Map field key to API format (uppercase with underscores)
 */
const mapFieldKey = (key: string): string => {
  // Convert camelCase to UPPER_SNAKE_CASE
  return key
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .toUpperCase();
};

/**
 * Map ImageQualityResult to API format
 */
export const mapQualityToApi = (
  quality: ImageQualityResult,
  detection?: { type: string; confidence: number },
  issues?: Array<{ code: string; message: string }>
): ApiQualityAnalysis => ({
  score: Math.round(quality.overallScore),
  metrics: {
    sharpness: Math.round(quality.sharpness),
    brightness: Math.round(quality.brightness),
    contrast: Math.round(quality.contrast),
  },
  resolution: {
    width: quality.resolution.width,
    height: quality.resolution.height,
    level: getResolutionLevel(quality.resolution.width, quality.resolution.height),
  },
  detection: detection || { type: 'Unknown', confidence: 0 },
  issues: issues || [],
});

/**
 * Map ExtractedField to API format
 */
export const mapFieldToApi = (field: ExtractedField): ApiExtractedField => ({
  key: mapFieldKey(field.key),
  value: field.value,
  confidence: field.confidenceScore,
  ...(field.key === 'aadhaarNumber' && { masked: field.value.includes('X') }),
  ...(field.isEdited && {
    edited: true,
    originalValue: field.originalValue,
  }),
});

/**
 * Map ExtractionResult to API format
 */
export const mapExtractionToApi = (
  extraction: ExtractionResult,
  verificationStatus: VerificationStatus
): ApiExtractedFields => {
  const fields = extraction.fields.map(mapFieldToApi);
  const avgConfidence = fields.length > 0
    ? Math.round(fields.reduce((sum, f) => sum + f.confidence, 0) / fields.length)
    : 0;

  return {
    documentType: extraction.documentType,
    fieldsCount: fields.length,
    avgConfidence,
    reviewStatus: mapVerificationStatus(verificationStatus),
    fields,
  };
};

/**
 * Map DocumentValidationResult to API quality analysis and extracted fields
 */
export const mapValidationToApi = (
  validation: DocumentValidationResult
): { qualityanalysis: ApiQualityAnalysis; extractedfields?: ApiExtractedFields } => {
  // Map issues from validation errors/warnings
  const issues = [
    ...validation.errors.map(e => ({ code: e.code, message: e.message })),
    ...validation.warnings.map(w => ({ code: w.code, message: w.message })),
  ];

  const qualityanalysis = mapQualityToApi(
    validation.imageQuality,
    validation.extraction
      ? { type: validation.extraction.documentType, confidence: validation.extraction.documentTypeConfidence }
      : undefined,
    issues
  );

  const extractedfields = validation.extraction
    ? mapExtractionToApi(validation.extraction, validation.verificationStatus)
    : undefined;

  return { qualityanalysis, extractedfields };
};

/** Options for saving document with validation */
export interface SaveDocWithValidationOptions {
  userid: string;
  referenceIdKey: string; // e.g., 'quotationid', 'proposalid'
  referenceIdValue: string; // e.g., 'QUOT000001'
  subtype: string; // e.g., 'AADHAAR', 'PAN' - must match docsubtypevalue in docMaster
  doctype?: string; // e.g., 'USER_ID_PROOF' - must match doctype in docMaster
  persontype?: string;
  gcbucketpathcode: string; // e.g., 'NVESTDEMO_QUOTATION'
  journeyapplicable?: string[];
  /** Full reference ID map (multiple IDs). Merged with referenceIdKey/referenceIdValue. */
  referenceid?: Record<string, string>;
}

/**
 * Save document with validation results to server
 */
export const saveDocumentWithValidation = async (
  file: File,
  validationResult: DocumentValidationResult,
  options: SaveDocWithValidationOptions
): Promise<SaveDocsResponse> => {
  const base64 = await convertFileToBase64(file);
  const { qualityanalysis, extractedfields } = mapValidationToApi(validationResult);

  const artifact: SaveDocsArtifact = {
    docid: 0,
    imagefile: base64,
    filename: file.name,
    // type should be doctype from docMaster (e.g., 'USER_ID_PROOF'), not MIME type
    type: options.doctype || 'USER_ID_PROOF',
    // subtype should match docsubtypevalue from docMaster (e.g., 'AADHAAR', 'PAN')
    subtype: options.subtype,
    label: file.name,
    contenttype: file.type, // MIME type goes here
    isocrchecked: !!extractedfields,
    persontype: options.persontype || 'PROPOSER',
    gcbucketpathcode: options.gcbucketpathcode,
    addedby: null,
    qualityanalysis,
    extractedfields,
  };

  const primaryRef = { [options.referenceIdKey]: options.referenceIdValue };
  const payload: SaveDocsPayload = {
    userid: options.userid,
    journeyapplicable: options.journeyapplicable || [],
    referenceidkey: options.referenceIdKey,
    referenceid: options.referenceid
      ? { ...options.referenceid, ...primaryRef }
      : primaryRef,
    docartifacts: [artifact],
  };

  const response = await apiClient.post(API_ENDPOINTS.DOCUMENTS.SAVE_DOCS, payload);
  return response.data;
};

/**
 * React Query mutation for saving document with validation
 */
export const useSaveDocumentWithValidation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      file,
      validationResult,
      options,
    }: {
      file: File;
      validationResult: DocumentValidationResult;
      options: SaveDocWithValidationOptions;
    }) => saveDocumentWithValidation(file, validationResult, options),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
    },
  });
};

// ============================================================================
// GetDocsPath API - Fetch Saved Documents
// ============================================================================

/** File availability status from storage */
export type FileStatus = 'AVAILABLE' | 'NOTFOUND';

/** Saved document item from GetDocsPath API */
export interface SavedDocumentItem {
  docid: number;
  referenceid: string | null;
  shortname: string; // docsubtypevalue (e.g., "GST", "AADHAAR")
  docname: string; // filename
  type: string; // doctype (e.g., "ID_PROOF")
  label: string;
  isocrchecked: boolean;
  persontype: string | null;
  extension: string; // file extension (e.g., ".png")
  docpath: string; // signed URL to access the document
  filestatus: FileStatus; // file availability: AVAILABLE or NOTFOUND
  subtypedisplay: string; // display name (e.g., "GST Certificate")
  gcfolderpath: string;
  storagetype: string; // "AMAZON", "GCS", etc.
  addeddate: string;
  qualityanalysis?: ApiQualityAnalysis | null;
  extractedfields?: ApiExtractedFields | null;
}

/** GetDocsPath API request payload */
export interface GetDocsPathPayload {
  productid?: string;
  riderid?: string;
  lob?: string;
  sublob?: string;
  transactioncode?: string;
  calcstep?: string;
  journeyapplicable: string[];
  referenceid: Record<string, string>;
  param?: Record<string, unknown>;
  companycode?: string;
}

/** Options for fetching saved documents */
export interface GetDocsPathOptions {
  productid?: string | number;
  riderid?: string | number;
  lob?: string;
  sublob?: string;
  transactioncode?: string;
  calcstep?: string;
}

/** GetDocsPath API response */
export interface GetDocsPathResponse {
  statusCode: number;
  statusMsg: string;
  response: SavedDocumentItem[];
}

/**
 * Fetch saved documents for a reference ID
 * @param referenceIdKey - The type of reference ID (e.g., 'quotationid', 'proposalid')
 * @param referenceIdValue - The actual reference ID value (e.g., 'Q000000004253')
 * @param journeyapplicable - Array of journey types (e.g., ['QUOTATION'])
 * @param options - Additional options (productid, lob, sublob, etc.)
 */
export const getSavedDocuments = async (
  referenceIdKey: string,
  referenceIdValue: string,
  journeyapplicable: string[],
  options?: GetDocsPathOptions
): Promise<SavedDocumentItem[]> => {
  const payload: GetDocsPathPayload = {
    journeyapplicable,
    referenceid: { [referenceIdKey]: referenceIdValue },
    param: {},
    // Add optional fields if provided
    ...(options?.productid && { productid: String(options.productid) }),
    ...(options?.riderid !== undefined && { riderid: String(options.riderid) }),
    ...(options?.lob && { lob: options.lob }),
    ...(options?.sublob && { sublob: options.sublob }),
    ...(options?.transactioncode && { transactioncode: options.transactioncode }),
    ...(options?.calcstep && { calcstep: options.calcstep }),
  };

  const response = await apiClient.post<GetDocsPathResponse>(
    API_ENDPOINTS.DOCUMENTS.GET_DOCS_PATH,
    payload
  );

  if (response.data.statusCode === 200) {
    return response.data.response || [];
  }

  // Return empty array if no documents found
  return [];
};

/**
 * React Query hook for fetching saved documents
 */
export const useSavedDocuments = (
  referenceIdKey: string | undefined,
  referenceIdValue: string | undefined,
  journeyapplicable: string[],
  options?: GetDocsPathOptions
) => {
  return useQuery({
    queryKey: queryKeys.documents.byReference(
      `${referenceIdKey}:${referenceIdValue}:${options?.productid || ''}:${options?.lob || ''}`
    ),
    queryFn: () => getSavedDocuments(referenceIdKey!, referenceIdValue!, journeyapplicable, options),
    enabled: !!referenceIdKey && !!referenceIdValue && journeyapplicable.length > 0,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Map saved document to display format for ValidatedDocumentUpload
 */
export interface DisplayDocument {
  id: string;
  filename: string;
  url?: string;
  type: string;
  subtype: string;
  label: string;
  addedDate: string;
  isValidated: boolean;
  qualityScore?: number;
  extractedData?: ApiExtractedFields;
}

export const mapSavedDocToDisplay = (doc: SavedDocumentItem): DisplayDocument => ({
  id: String(doc.docid),
  filename: doc.docname,
  url: doc.docpath,
  type: doc.type,
  subtype: doc.shortname,
  label: doc.label || doc.docname,
  addedDate: doc.addeddate,
  isValidated: doc.isocrchecked,
  qualityScore: doc.qualityanalysis?.score,
  extractedData: doc.extractedfields || undefined,
});
