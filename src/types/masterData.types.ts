/**
 * Master Data Types
 * Types for master keyword values API
 *
 * NOTE: These types are defined here (not in masterDataService) to avoid
 * circular dependency: types → masterDataService → apiClient → authStore → types
 */

/**
 * Master Keyword Value from API
 */
export interface MasterKeywordValue {
  keyword: string;
  keywordvalue: string;
  keyworddisplay: string;
  keyvalsequence?: number;
  displaysequence?: number | null;
  defaultselected?: boolean;
  isenum?: boolean;
}

/**
 * Master data grouped by keyword
 */
export interface MasterDataMap {
  [keyword: string]: MasterKeywordValue[];
}

/**
 * Finance Module Master Keywords
 * All keywords used across finance components
 */
export const FINANCE_MASTER_KEYWORDS = {
  // Limits
  LIMIT_UTILISATION_TYPE: 'LIMITUTILISATIONTYPE',

  // Accounts
  ACCOUNT_STATUS: 'ACCOUNTSTATUS',

  // Blocks
  BLOCK_STATUS: 'BLOCKSTATUS',

  // Currency
  CURRENCY_CODE: 'CURRENCYCODE',

  // Payments & Receipts
  PAYER_TYPE: 'PAYERTYPE',
  PAYMENT_SOURCE: 'PAYMENTSOURCE',
  PAYMENT_INSTRUMENT: 'PAYMENTINSTRUMENT',
  PAYMENT_METHOD: 'PAYMENTMETHOD',

  // Party Type (for credit lines, refunds)
  PARTY_TYPE: 'PARTYTYPE',

  // Payee Type (for refunds)
  PAYEE_TYPE: 'PAYEETYPE',
} as const;
