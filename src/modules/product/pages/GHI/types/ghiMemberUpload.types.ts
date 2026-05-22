/**
 * GHI Smart Member Data Upload Types
 *
 * Types for the smart Excel upload flow that accepts any format,
 * auto-detects column/value mappings via fuzzy matching,
 * and transforms data to the backend-expected format.
 */

import type {
    ProductKeyword,
    ProductKeywordValue,
} from '@/services/productConfig/types'

// ============================================================================
// Keyword Metadata
// ============================================================================

/** Keyword metadata extracted from ProductConfig for MEMBERDATA fields */
export interface IMemberDataKeyword {
    /** UPPERCASE keyword name (e.g., 'EMPLOYEEID', 'INSUREDGENDER') */
    keyword: string
    /** Human-readable caption (e.g., 'Employee ID', 'Gender') */
    caption: string
    /** Data type: 'List', 'Date', 'String', 'Integer', 'Decimal' */
    type: string
    /** Whether this field is mandatory */
    isMandatory: boolean
    /** Keyword sequence for ordering */
    sequence: number
    /** For List-type keywords: available option values */
    options: IKeywordOption[]
    /** For keywords with numbered variants: collapsed base options for UI display */
    groupedOptions?: IKeywordOption[]
    /** Original ProductKeyword reference */
    raw: ProductKeyword
}

/** A single option for a List-type keyword */
export interface IKeywordOption {
    /** Backend value (e.g., 'MALE', 'SELF') */
    value: string
    /** Display label (e.g., 'Male', 'Self') */
    display: string
}

// ============================================================================
// Column Mapping
// ============================================================================

/** Mapping from a source Excel column to a target MEMBERDATA keyword */
export interface IColumnMapping {
    /** Original column header from uploaded Excel */
    sourceColumn: string
    /** Column index in the Excel (0-based) */
    sourceIndex: number
    /** Matched target keyword (empty string if unmapped) */
    targetKeyword: string
    /** Confidence score 0.0–1.0 */
    confidence: number
    /** Whether this mapping was auto-detected (vs manually set) */
    isAutoDetected: boolean
}

// ============================================================================
// Value Mapping
// ============================================================================

/** Value mappings for a single List-type keyword */
export interface IValueMapping {
    /** Target keyword name (e.g., 'INSUREDGENDER') */
    keyword: string
    /** Map of source value → target option value */
    mappings: Record<string, string>
    /** Source values that could not be auto-mapped */
    unmappedValues: string[]
}

// ============================================================================
// Persisted Mapping Config
// ============================================================================

/** Persisted mapping configuration stored in quotation group metadata */
export interface IMemberMappingConfig {
    /** Schema version for forward compatibility */
    version: number
    /** Saved column mappings (sourceColumn → targetKeyword) */
    columnMappings: Array<{
        sourceColumn: string
        targetKeyword: string
    }>
    /** Saved value mappings per keyword */
    valueMappings: Array<{
        keyword: string
        mappings: Record<string, string>
    }>
    /** ISO timestamp of when this config was saved */
    savedAt: string
}

// ============================================================================
// Raw Excel Data
// ============================================================================

/** Raw parsed Excel data before any transformation */
export interface IRawExcelData {
    /** Column headers from row 1 */
    headers: string[]
    /** Data rows keyed by header name */
    rows: Array<Record<string, string>>
    /** Original file name */
    fileName: string
    /** Total number of data rows (excluding header) */
    rowCount: number
}

// ============================================================================
// Fuzzy Match Result
// ============================================================================

/** Result of fuzzy matching a column header to a keyword */
export interface IFuzzyMatchResult {
    /** Matched target keyword */
    targetKeyword: string
    /** Match confidence score 0.0–1.0 */
    score: number
    /** How the match was determined */
    matchType: 'exact' | 'caption' | 'synonym' | 'token' | 'abbreviation'
}

// ============================================================================
// Upload Step
// ============================================================================

/** Steps in the member upload wizard */
export type MemberUploadStep =
    | 'upload'
    | 'columnMapping'
    | 'valueMapping'
    | 'preview'

// ============================================================================
// Transformed Data
// ============================================================================

/** A single transformed member record with UPPERCASE keyword keys */
export type TransformedMemberRecord = Record<string, string | number>

/** Validation error for a transformed member record */
export interface ITransformValidationError {
    /** 0-based row index in the transformed data */
    rowIndex: number
    /** Keyword with the error */
    keyword: string
    /** Human-readable error message */
    message: string
    /** 'hard' = blocks save, 'warning' = user can proceed */
    severity: 'hard' | 'warning'
}

// ============================================================================
// Transform Result
// ============================================================================

/** Result of transforming raw Excel data using mappings */
export interface ITransformResult {
    /** Transformed member records */
    data: TransformedMemberRecord[]
    /** Validation errors found during transformation */
    errors: ITransformValidationError[]
}

// ============================================================================
// Upload Summary Stats
// ============================================================================

/** Summary statistics after upload and transformation */
export interface IUploadSummary {
    /** Total member records */
    totalMembers: number
    /** Breakdown by relationship */
    relationshipBreakdown: Record<string, number>
    /** Count of validation errors by severity */
    errorCount: { hard: number; warning: number }
    /** Whether demography was auto-generated */
    demographyGenerated: boolean
}

// ============================================================================
// Re-exports for convenience
// ============================================================================

export type { ProductKeyword, ProductKeywordValue }
