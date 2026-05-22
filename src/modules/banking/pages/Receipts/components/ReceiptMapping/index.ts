/**
 * ReceiptMapping - Reusable receipt mapping components
 *
 * Usage:
 * - Embedded mode: Use ReceiptMappingSection with mode="embedded" inside SaveReceipt form
 * - Modal mode: Use ReceiptMappingSection with mode="modal" inside ReceiptMappingModal
 */

// Main component
export { ReceiptMappingSection } from './ReceiptMappingSection';

// Sub-components (for custom compositions)
export { PurposeSelector } from './PurposeSelector';
export { AllocationTable } from './AllocationTable';
export { AllocationRow } from './AllocationRow';
export { MappingProgressCard } from './MappingProgressCard';

// Hook
export { useReceiptMapping } from './useReceiptMapping';

// Types
export type {
  ReceiptMappingSectionProps,
  PurposeSelectorProps,
  PurposeCardProps,
  AllocationRowProps,
  AllocationTableProps,
  MappingProgressCardProps,
  MappingProgress,
  MappingValidation,
  UseReceiptMappingReturn,
  MappingMode,
  PurposeOption,
} from './types';
