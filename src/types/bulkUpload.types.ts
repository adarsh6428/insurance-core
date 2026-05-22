/**
 * Bulk Upload Types
 * Types for bulk upload operations (receipts, etc.)
 */

// Upload type codes for different bulk upload operations
export type BulkUploadTypeCode =
  | 'savereceipt'
  | 'receiptmapping'
  | 'savecashdeposit'
  | 'savebankguarantee'
  | 'savecreditline'
  | 'savepayout';

// Template codes mapping to upload types
export type BulkUploadTemplateCode =
  | 'tm_savereceipt'
  | 'tm_receiptmapping'
  | 'tm_savecashdeposit'
  | 'tm_savebankguarantee'
  | 'tm_savecreditline'
  | 'tm_savepayout';

// Request for downloading upload template
export interface BulkUploadTemplateRequest {
  productid: number | null;
  riderid: number | null;
  lob: string | null;
  sublob: string | null;
  regcode: string;
  transactioncode: string | null;
  calcstep: string | null;
  prodtype: string | null;
  companycode: string;
  versionid: number;
  uploadtypecode: BulkUploadTypeCode;
  uploadtemplatecode: BulkUploadTemplateCode;
  extraparams: Record<string, unknown> | null;
}

// Request for validating uploaded file
export interface BulkUploadValidateRequest {
  productid: number | null;
  lob: string | null;
  sublob: string | null;
  transactioncode: string | null;
  calcstep: string | null;
  companycode: string;
  keywordgroupid: string;
  filebase64: string;
  uploadtypecode: BulkUploadTypeCode;
  uploadtemplateid: number;
  fileextension: '.xlsx' | '.xls';
  istargettable: boolean;
  addedby: string;
  prodtype: string | null;
  riderid: number | null;
  versionid: number | null;
}

// Individual validation error
export interface BulkUploadError {
  row: number;
  column: string;
  field: string;
  value: string;
  message: string;
  errorCode?: string;
}

// Individual record result
export interface BulkUploadRecordResult {
  row: number;
  status: 'success' | 'error';
  receiptId?: string;
  errors?: BulkUploadError[];
}

// Validation/Upload API response - returns batch ID for async processing
export interface BulkUploadBatchResponse {
  statusCode: number;
  statusMsg: string;
  message: Array<{
    key: string;
    value: string;
    type?: string;
  }>;
  response: string; // Batch ID (e.g., "3259")
}

// Upload status response from CheckUploadStatus API
// Handles both response formats from the API
export interface BulkUploadStatusResponse {
  statusCode: number;
  statusMsg: string;
  message: Array<{
    key: string;
    value: string;
    type?: string;
  }>;
  response: {
    // Status can be lowercase or capitalized depending on API version
    status: 'Processing' | 'In process' | 'In Progress' | 'Completed' | 'Completed with Errors' | 'Failed' | 'success' | 'error';
    // Batch ID (may not be present in all responses)
    uploaddatabatchid?: number;
    // Record counts - API may use different field names
    totalrecorduploaded?: number;
    successfulrecorduploaded?: number;
    failedrecorduploaded?: number;
    // Alternative field names
    totalrecords?: number;
    successrecords?: number;
    failedrecords?: number;
    // Action type (may not be present in all responses)
    actiontype?: string;
  };
}

// Legacy type alias for backward compatibility
export type BulkUploadValidationResponse = BulkUploadBatchResponse;

// Template download response
export interface BulkUploadTemplateResponse {
  statusCode: number;
  statusMsg: string;
  message: Array<{
    key: string;
    value: string;
    type?: string;
  }>;
  response: {
    filebase64?: string;      // API returns lowercase
    fileBase64?: string;      // Alternative casing
    filename?: string;        // API returns lowercase
    fileName?: string;        // Alternative casing
    fileextension?: string;   // API returns lowercase
    fileExtension?: string;   // Alternative casing
    templateId?: number;
  };
}

// Stats for display in UI
export interface BulkUploadStats {
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  successRate: number;
}

// Upload response from API (after validation passes)
export interface BulkUploadUploadResponse {
  statusCode: number;
  statusMsg: string;
  message: Array<{
    key: string;
    value: string;
    type?: string;
  }>;
  response: {
    success: boolean;
    totalProcessed: number;
    successCount: number;
    failureCount: number;
    createdIds?: string[];
    errors?: BulkUploadError[];
  };
}

// Upload status for UI state
export type BulkUploadStatus =
  | 'idle'
  | 'downloading_template'
  | 'uploading'
  | 'validating'
  | 'processing'
  | 'completed'
  | 'error';

// Wizard step configuration
export interface BulkUploadStep {
  id: string;
  label: string;
  description?: string;
}

// File info for UI display
export interface BulkUploadFileInfo {
  name: string;
  size: number;
  type: string;
  lastModified: Date;
}
