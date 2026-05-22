/**
 * Common API Types - Mirrors backend DTOs
 * These types match the backend genericsearchrequest and related DTOs
 */

/**
 * Sort rule for listing APIs
 * Example: { field: "receiptid", descending: true }
 */
export interface SortByRule {
  field: string;
  descending: boolean;
}

/**
 * Generic search request - mirrors backend genericsearchrequest DTO
 * Used for all listing/search APIs in banking module
 */
export interface GenericSearchRequest<
  TFilter = Record<string, unknown>,
  TInfo = Record<string, unknown>
> {
  filterparam: TFilter;
  inforequired?: TInfo;
  filterdataquery?: string;
  param?: Record<string, unknown>;
  prioritisekeysifexist?: string[];
  /** Optional sort rules. If not provided, default sorting is applied. */
  sortby?: SortByRule[];
}

/**
 * Generic API response wrapper
 */
export interface ApiResponse<T> {
  statusCode: number;
  statusMsg: string;
  message: Array<{
    key: string;
    value: string;
    type?: string;
  }>;
  response: T;
}

/**
 * Pagination parameters - commonly used in filter params
 */
export interface PaginationParams {
  STARTFROM?: number;
  NOOFRECORD?: number;
}

/**
 * Default sort configurations for different entities
 */
export const DEFAULT_SORT = {
  RECEIPT: [{ field: 'addeddate', descending: true }] as SortByRule[],
  CASH_DEPOSIT: [{ field: 'addeddate', descending: true }] as SortByRule[],
  BANK_GUARANTEE: [{ field: 'addeddate', descending: true }] as SortByRule[],
  CREDIT_LINE: [{ field: 'addeddate', descending: true }] as SortByRule[],
  POLICY: [{ field: 'addeddate', descending: true }] as SortByRule[],
  ACCOUNTING: [{ field: 'addeddate', descending: true }] as SortByRule[],
  STAMP_DUTY: [{ field: 'addeddate', descending: true }] as SortByRule[],
  PAYOUT: [{ field: 'addeddate', descending: true }] as SortByRule[],
  ENDORSEMENT: [{ field: 'addeddate', descending: true }] as SortByRule[],
};
