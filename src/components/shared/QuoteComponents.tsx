/**
 * Shared Quote Components
 *
 * Re-exports components from the Quote wizard that are shared with other parts of the app.
 * This allows components outside @/pages to import from @/components/shared instead of @/pages.
 *
 * Usage:
 * import { DynamicSectionRenderer, Section } from '@/components/shared/QuoteComponents';
 */

// Re-export components that are shared with other parts of the app
export { DynamicSectionRenderer } from '@/pages/NewBusiness/Shared/components/DynamicSectionRenderer'
export { Section } from '@/pages/NewBusiness/Shared/components/Section'
