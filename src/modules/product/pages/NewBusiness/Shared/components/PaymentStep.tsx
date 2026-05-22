/**
 * PaymentStep - Re-export from modular structure
 *
 * This file maintains backward compatibility with existing imports.
 * The component has been split into smaller, maintainable modules:
 * - types.ts - Type definitions
 * - constants.ts - Payment methods and configuration
 * - usePaymentLogic.ts - Business logic hook
 * - PaymentSuccessCard.tsx - Success state display
 * - PremiumAmountDisplay.tsx - Premium header
 * - PaymentMethodSelector.tsx - Method selection grid
 * - PaymentMethodFields.tsx - Method-specific form fields
 * - index.tsx - Main orchestrating component
 */
export { PaymentStep } from './PaymentStep/index'
export type { PaymentDetails, PaymentStepProps } from './PaymentStep/types'
