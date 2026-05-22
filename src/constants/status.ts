/**
 * Shared record status and stage code constants
 * Used across multiple products (not GHI-specific)
 */

/** Record status codes used across quotations, proposals, policies */
export const RECORD_STATUS = {
  ACTIVE: 'ACTV',
  INACTIVE: 'INACTV',
  DRAFT: 'DRAFT',
} as const;

/** Stage codes for quotation workflow transitions */
export const STAGE_CODES = {
  SUBMIT_QUOTE: 'SUBMITQUOTE',
  FINALIZE_QUOTE: 'FINALIZEQUOTE',
} as const;
