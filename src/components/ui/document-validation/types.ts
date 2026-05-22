/**
 * Document Validation Types
 * Types and interfaces for document validation, OCR extraction, and verification
 */

// Validation status states
export type ValidationStatus = 'idle' | 'validating' | 'valid' | 'invalid' | 'warning';

// Confidence levels for extracted data
export type ConfidenceLevel = 'high' | 'medium' | 'low';

// Verification status for documents
export type VerificationStatus = 'verified' | 'unverified' | 'needs_review' | 'rejected';

// Supported document types for validation
export type DocumentTypeCode =
  | 'AADHAAR'
  | 'PAN'
  | 'DRIVING_LICENSE'
  | 'PASSPORT'
  | 'VOTER_ID'
  | 'GST_CERTIFICATE'
  | 'UTILITY_BILL'
  | 'BANK_STATEMENT'
  | 'UNKNOWN';

// Validation error codes
export type ValidationErrorCode =
  | 'BLUR_DETECTED'
  | 'LOW_RESOLUTION'
  | 'WRONG_DOCUMENT_TYPE'
  | 'DOCUMENT_EXPIRED'
  | 'PARTIAL_DOCUMENT'
  | 'GLARE_DETECTED'
  | 'DAMAGED_DOCUMENT'
  | 'FACE_NOT_VISIBLE'
  | 'TEXT_NOT_READABLE'
  | 'TAMPERING_DETECTED'
  | 'DUPLICATE_DOCUMENT'
  | 'UNKNOWN_ERROR';

// Single extracted field with confidence
export interface ExtractedField {
  key: string;
  label: string;
  value: string;
  confidence: ConfidenceLevel;
  confidenceScore: number; // 0-100
  isEdited?: boolean;
  originalValue?: string;
}

// OCR extraction result
export interface ExtractionResult {
  documentType: DocumentTypeCode;
  documentTypeConfidence: number;
  fields: ExtractedField[];
  rawText?: string;
  processingTime?: number; // milliseconds
}

// Image quality analysis
export interface ImageQualityResult {
  overallScore: number; // 0-100
  sharpness: number;
  brightness: number;
  contrast: number;
  isBlurry: boolean;
  hasGlare: boolean;
  hasNoise: boolean;
  resolution: {
    width: number;
    height: number;
    isAdequate: boolean;
  };
}

// Authenticity check result
export interface AuthenticityCheck {
  name: string;
  passed: boolean;
  confidence: number; // 0-100
  details?: string;
}

// Document authenticity analysis result
export interface AuthenticityResult {
  isAuthentic: boolean;
  authenticityScore: number; // 0-100
  checks: AuthenticityCheck[];
  warnings: string[];
  suspiciousIndicators: string[];
}

// Validation result combining all checks
export interface DocumentValidationResult {
  status: ValidationStatus;
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  imageQuality: ImageQualityResult;
  extraction?: ExtractionResult;
  authenticity?: AuthenticityResult;
  verificationStatus: VerificationStatus;
  validatedAt?: Date;
  processingTime?: number;
}

// Validation error with details
export interface ValidationError {
  code: ValidationErrorCode;
  message: string;
  severity: 'error' | 'critical';
  suggestion?: string;
}

// Validation warning (non-blocking)
export interface ValidationWarning {
  code: string;
  message: string;
  suggestion?: string;
}

// Props for DocumentValidationStatus component
export interface DocumentValidationStatusProps {
  status: ValidationStatus;
  errorMessage?: string;
  warningMessage?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

// Props for ExtractedDataCard component
export interface ExtractedDataCardProps {
  documentType: DocumentTypeCode;
  fields: ExtractedField[];
  verificationStatus: VerificationStatus;
  onEdit?: (fieldKey: string, newValue: string) => void;
  onVerify?: () => void;
  readOnly?: boolean;
  className?: string;
  isExpanded?: boolean;
}

// Props for DocumentValidationPanel component
export interface DocumentValidationPanelProps {
  validationResult: DocumentValidationResult;
  documentName?: string;
  expectedDocumentType?: DocumentTypeCode;
  onReupload?: () => void;
  onAccept?: () => void;
  onReject?: () => void;
  onFieldEdit?: (fieldKey: string, newValue: string) => void;
  isCollapsible?: boolean;
  defaultExpanded?: boolean;
  className?: string;
  readOnly?: boolean;
  /** Show loading state on Accept button */
  isSaving?: boolean;
}

// Document type display info
export interface DocumentTypeInfo {
  code: DocumentTypeCode;
  label: string;
  icon: string; // lucide icon name
  color: string;
  expectedFields: string[];
}

// Validation configuration
export interface ValidationConfig {
  minQualityScore: number;
  minSharpness: number;
  minResolution: { width: number; height: number };
  allowedDocumentTypes: DocumentTypeCode[];
  requireFaceDetection?: boolean;
  strictMode?: boolean;
}

// Default validation config
export const DEFAULT_VALIDATION_CONFIG: ValidationConfig = {
  minQualityScore: 60,
  minSharpness: 50,
  minResolution: { width: 640, height: 480 },
  allowedDocumentTypes: ['AADHAAR', 'PAN', 'DRIVING_LICENSE', 'PASSPORT', 'VOTER_ID'],
  requireFaceDetection: false,
  strictMode: false,
};

// Document type metadata
export const DOCUMENT_TYPE_INFO: Record<DocumentTypeCode, DocumentTypeInfo> = {
  AADHAAR: {
    code: 'AADHAAR',
    label: 'Aadhaar Card',
    icon: 'fingerprint',
    color: 'emerald',
    expectedFields: ['aadhaarNumber', 'name', 'dateOfBirth', 'gender', 'address'],
  },
  PAN: {
    code: 'PAN',
    label: 'PAN Card',
    icon: 'credit-card',
    color: 'amber',
    expectedFields: ['panNumber', 'name', 'fatherName', 'dateOfBirth'],
  },
  DRIVING_LICENSE: {
    code: 'DRIVING_LICENSE',
    label: 'Driving License',
    icon: 'car',
    color: 'blue',
    expectedFields: ['licenseNumber', 'name', 'dateOfBirth', 'validUntil', 'address'],
  },
  PASSPORT: {
    code: 'PASSPORT',
    label: 'Passport',
    icon: 'plane',
    color: 'indigo',
    expectedFields: ['passportNumber', 'name', 'nationality', 'dateOfBirth', 'validUntil'],
  },
  VOTER_ID: {
    code: 'VOTER_ID',
    label: 'Voter ID',
    icon: 'vote',
    color: 'purple',
    expectedFields: ['voterId', 'name', 'fatherName', 'address'],
  },
  GST_CERTIFICATE: {
    code: 'GST_CERTIFICATE',
    label: 'GST Certificate',
    icon: 'building-2',
    color: 'teal',
    expectedFields: ['gstin', 'businessName', 'address', 'registrationDate'],
  },
  UTILITY_BILL: {
    code: 'UTILITY_BILL',
    label: 'Utility Bill',
    icon: 'zap',
    color: 'orange',
    expectedFields: ['accountNumber', 'name', 'address', 'billDate'],
  },
  BANK_STATEMENT: {
    code: 'BANK_STATEMENT',
    label: 'Bank Statement',
    icon: 'landmark',
    color: 'slate',
    expectedFields: ['accountNumber', 'name', 'bankName', 'statementPeriod'],
  },
  UNKNOWN: {
    code: 'UNKNOWN',
    label: 'Unknown Document',
    icon: 'file-question',
    color: 'gray',
    expectedFields: [],
  },
};
