/**
 * Shared Payment Components
 *
 * Unified payment system for:
 * - Quote payment (NBWS)
 * - Financial account deposits (ADD_FUNDS)
 * - Receipt creation (RECEIPT)
 */

// Main container component
export { PaymentContainer } from "./PaymentContainer";

// Building block components (for custom layouts)
export { PaymentMethodSelector } from "./PaymentMethodSelector";
export { PaymentMethodFields } from "./PaymentMethodFields";

// Constants
export {
  PAYMENT_METHODS,
  PAYMENT_MODE_MAP,
  CASH_LIMIT,
  DEFAULT_METHODS_BY_PURPOSE,
  SAMPLE_ACD_ACCOUNTS,
  SAMPLE_CCD_ACCOUNTS,
} from "./constants";

// Types
export type {
  PaymentMethodType,
  PaymentPurpose,
  PaymentMode,
  PaymentMethodConfig,
  PaymentDetails,
  DepositAccount,
  PaymentContainerProps,
  PaymentResult,
} from "./types";
