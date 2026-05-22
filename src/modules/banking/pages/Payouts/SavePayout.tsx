/**
 * SavePayout - Re-export from modular structure
 *
 * This file maintains backward compatibility with existing imports.
 * The component has been split into smaller, maintainable modules:
 * - types.ts - Type definitions
 * - constants.ts - Payout sources, payee types, payment methods
 * - useSavePayoutForm.ts - Form state and handlers hook
 * - FormField.tsx - Form field wrapper component
 * - SectionHeader.tsx - Section header component
 * - PayoutSourceSection.tsx - Payout source selection
 * - PayoutDetailsSection.tsx - Date, currency, amount fields
 * - ReferenceFieldsSection.tsx - Dynamic reference fields
 * - PayeeSection.tsx - Payee type and details
 * - PaymentMethodSection.tsx - Payment method selection
 * - AmountBreakdownSection.tsx - TDS, GST, deductions
 * - PayoutSummary.tsx - Right sidebar summary
 * - index.tsx - Main orchestrating component
 */
export { default } from './SavePayout/index';
export type { PayoutSource } from './SavePayout/index';
