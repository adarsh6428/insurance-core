/**
 * Field Type Detection Utilities
 * Centralized logic for detecting field types, Yes/No values, currency fields, etc.
 * Replaces 6+ duplicate implementations across components
 */

import type { ProductKeyword } from '@/types';

// ============================================
// YES/NO VALUE DETECTION
// ============================================

/**
 * Checks if a value represents "Yes"
 */
export function isYesValue(value?: string | null): boolean {
  if (!value) return false;
  const normalized = String(value).toUpperCase().trim();
  return normalized === 'Y' || normalized === 'YES';
}

/**
 * Checks if a value represents "No"
 */
export function isNoValue(value?: string | null): boolean {
  if (!value) return false;
  const normalized = String(value).toUpperCase().trim();
  return normalized === 'N' || normalized === 'NO';
}

/**
 * Checks if a field is a Yes/No toggle field
 */
export function isYesNoField(
  value?: string | null,
  options?: Array<{ keywordvalue: string }>
): boolean {
  if (isYesValue(value) || isNoValue(value)) return true;

  if (options?.length) {
    return options.some(
      (o) => isYesValue(o.keywordvalue) || isNoValue(o.keywordvalue)
    );
  }

  return false;
}

// ============================================
// CURRENCY FIELD DETECTION
// ============================================

const CURRENCY_KEYWORDS = [
  '_SI', '_AMOUNT', '_VALUE', '_PREMIUM', '_SUM', '_COST', '_PRICE',
  'SUMINSURED', 'PREMIUM', 'AMOUNT', 'VALUE', 'LIMIT'
];

const CURRENCY_DATATYPES = ['CURRENCY', 'DECIMAL', 'MONEY'];

/**
 * Checks if a field should display as currency
 */
export function isCurrencyField(field: ProductKeyword): boolean {
  const keyword = field.keyword?.toUpperCase() || '';
  const dataType = field.keyworddatatype?.toUpperCase() || '';

  // Check by datatype
  if (CURRENCY_DATATYPES.includes(dataType)) return true;

  // Check by keyword pattern
  return CURRENCY_KEYWORDS.some(
    (suffix) => keyword.includes(suffix) || keyword.endsWith(suffix)
  );
}

/**
 * Checks if field should have rupee prefix
 */
export function hasRupeePrefix(field: ProductKeyword): boolean {
  const keyword = field.keyword?.toUpperCase() || '';
  return (
    keyword.includes('AMOUNT') ||
    keyword.includes('VALUE') ||
    keyword.includes('_SI') ||
    keyword.includes('PREMIUM') ||
    keyword.includes('SUMINSURED') ||
    keyword.includes('LIMIT') ||
    keyword.includes('DEDUCTIBLE')
  );
}

// ============================================
// DATE FIELD DETECTION
// ============================================

const DATE_KEYWORDS = ['_DATE', 'DATE_', 'DOB', 'BIRTHDATE', 'STARTDATE', 'ENDDATE', 'EXPIRYDATE'];
const DATE_TYPES = ['Date', 'DOB', 'DateRange'];
const DATE_DATATYPES = ['DATE', 'DATETIME'];

/**
 * Checks if a field is a date field
 */
export function isDateField(field: ProductKeyword): boolean {
  const keyword = field.keyword?.toUpperCase() || '';
  const keywordType = field.keywordtype || '';
  const dataType = field.keyworddatatype?.toUpperCase() || '';

  // Check by type
  if (DATE_TYPES.includes(keywordType)) return true;
  if (DATE_DATATYPES.includes(dataType)) return true;

  // Check by keyword pattern
  return DATE_KEYWORDS.some((pattern) => keyword.includes(pattern));
}

/**
 * Checks if a field is a date range field
 */
export function isDateRangeField(field: ProductKeyword): boolean {
  return field.keywordtype === 'DateRange';
}

// ============================================
// NUMBER FIELD DETECTION
// ============================================

const NUMBER_TYPES = ['Integer', 'Number', 'Decimal', 'Float'];
const NUMBER_DATATYPES = ['INTEGER', 'INT', 'NUMBER', 'DECIMAL', 'FLOAT', 'NUMERIC'];

/**
 * Checks if a field is a numeric field
 */
export function isNumberField(field: ProductKeyword): boolean {
  // Date ranges are not number fields
  if (isDateRangeField(field)) return false;

  const keywordType = field.keywordtype || '';
  const dataType = field.keyworddatatype?.toUpperCase() || '';

  if (NUMBER_TYPES.includes(keywordType)) return true;
  if (NUMBER_DATATYPES.includes(dataType)) return true;

  return false;
}

// ============================================
// FIELD TYPE FLAGS (Combined Detection)
// ============================================

export interface FieldTypeFlags {
  isDateField: boolean;
  isDateRangeField: boolean;
  isNumberField: boolean;
  isCurrencyField: boolean;
  isYesNoField: boolean;
  hasRupeePrefix: boolean;
}

/**
 * Gets all field type flags in one call
 * Use this for memoization in components
 */
export function getFieldTypeFlags(
  field: ProductKeyword,
  value?: string | null,
  options?: Array<{ keywordvalue: string }>
): FieldTypeFlags {
  return {
    isDateField: isDateField(field),
    isDateRangeField: isDateRangeField(field),
    isNumberField: isNumberField(field),
    isCurrencyField: isCurrencyField(field),
    isYesNoField: isYesNoField(value, options),
    hasRupeePrefix: hasRupeePrefix(field),
  };
}
