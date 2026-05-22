/**
 * GHI Claims Data Upload Types
 *
 * Types for the claims Excel upload flow that accepts any format,
 * auto-detects column/value mappings via fuzzy matching,
 * and transforms data to the backend-expected format.
 */

// ============================================================================
// Claims Keyword Metadata
// ============================================================================

/** Keyword metadata for claims data fields (constant-driven, not from ProductConfig) */
export interface IClaimsDataKeyword {
    /** UPPERCASE keyword name (e.g., 'CLAIMID', 'CLAIMSTATUS') */
    keyword: string
    /** Human-readable caption (e.g., 'Claim ID', 'Claim Status') */
    caption: string
    /** Data type: 'List', 'Date', 'String', 'Integer', 'Decimal', 'YesNo' */
    type: string
    /** Whether this field is mandatory */
    isMandatory: boolean
    /** Display sequence for ordering */
    sequence: number
    /** For List-type keywords: available option values */
    options: IClaimsKeywordOption[]
}

/** A single option for a List-type claims keyword */
export interface IClaimsKeywordOption {
    /** Backend value (e.g., 'PAID', 'CASHLESS') */
    value: string
    /** Display label */
    display: string
}

// ============================================================================
// Upload Step
// ============================================================================

/** Steps in the claims upload wizard */
export type ClaimsUploadStep =
    | 'upload'
    | 'columnMapping'
    | 'valueMapping'
    | 'preview'

// ============================================================================
// Transformed Data
// ============================================================================

/** A single transformed claims record with UPPERCASE keyword keys */
export type TransformedClaimsRecord = Record<string, string | number>

// ============================================================================
// Upload Summary
// ============================================================================

/** Summary statistics for uploaded claims data */
export interface IClaimsUploadSummary {
    /** Total number of claims records */
    totalClaims: number
    /** Breakdown by claim status */
    statusBreakdown: Record<string, number>
    /** Breakdown by claim type (Cashless/Reimbursement) */
    claimTypeBreakdown: Record<string, number>
    /** Total claimed amount across all records */
    totalClaimedAmount: number
    /** Total paid amount across all records */
    totalPaidAmount: number
}
