/**
 * SaveReceipt - Re-export from modular structure
 *
 * This file maintains backward compatibility with existing imports.
 * The component has been split into smaller, maintainable modules:
 * - types.ts - Type definitions
 * - constants.tsx - Options and styling constants
 * - useSaveReceiptForm.ts - Form state and handlers hook
 * - FormField.tsx - Form field wrapper component
 * - SectionHeader.tsx - Section header component
 * - ReferenceTypeBadge.tsx - Reference type badge component
 * - index.tsx - Main orchestrating component
 */
export { SaveReceipt, SaveReceiptBase, default } from './SaveReceipt/index'
