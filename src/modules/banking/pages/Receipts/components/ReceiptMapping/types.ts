/**
 * ReceiptMapping - Type definitions for receipt mapping components
 */
import type { DueReferenceType, AllocationEntry, SelectedMappingEntry, PayerType } from '@/types/receipt.types';

// Mode for ReceiptMappingSection
export type MappingMode = 'embedded' | 'modal';

// Purpose option from master keywords
export interface PurposeOption {
  value: string;
  label: string;
}

// Props for main ReceiptMappingSection component
export interface ReceiptMappingSectionProps {
  /** Display mode - embedded in form or standalone modal */
  mode: MappingMode;
  /** Payer ID to fetch due references for */
  payerId: string | null;
  /** Payer type (CUST, AGNT, etc.) */
  payerType: PayerType | '';
  /** Available amount to allocate */
  availableAmount: number;
  /** Whether mapping is required before save */
  isMandatory: boolean;
  /** Currency code for display */
  currencyCode?: string;
  /** Initial mappings (for edit mode) */
  initialMappings?: SelectedMappingEntry[];
  /** Initial purpose selection (single or multiple) */
  initialPurpose?: string | null;
  /** Initial purposes for multi-select mode */
  initialPurposes?: string[];
  /** Whether multiple purposes can be selected */
  allowMultiplePurposes?: boolean;
  /** Payment instrument type - used to fetch allowed purposes from config */
  instrument?: string;
  /** Filter purposes to only these values (overrides config lookup) */
  allowedPurposes?: string[];
  /** Callback when allocations change */
  onAllocationsChange?: (entries: SelectedMappingEntry[]) => void;
  /** Callback when purpose changes (single mode) */
  onPurposeChange?: (purpose: string | null) => void;
  /** Callback when purposes change (multi mode) */
  onPurposesChange?: (purposes: string[]) => void;
  /** Callback when validation state changes */
  onValidationChange?: (isValid: boolean, error?: string) => void;
  /** Reference ID to exclude from the list (e.g., the selected account number) */
  excludeReferenceId?: string;
  /** Whether editing is allowed */
  isEditable?: boolean;
  /** For modal mode: save handler */
  onSave?: (mappings: SelectedMappingEntry[]) => Promise<void>;
  /** For modal mode: cancel handler */
  onCancel?: () => void;
}

// Props for PurposeSelector component
export interface PurposeSelectorProps {
  /** Available purpose options */
  options: PurposeOption[];
  /** Currently selected purpose (single mode) */
  selectedPurpose: string | null;
  /** Currently selected purposes (multi mode) */
  selectedPurposes?: string[];
  /** Whether multiple purposes can be selected */
  allowMultiple?: boolean;
  /** Handler for purpose selection (single mode) */
  onSelect: (purpose: string) => void;
  /** Handler for purpose toggle (multi mode) */
  onToggle?: (purpose: string) => void;
  /** Whether loading purpose options */
  isLoading?: boolean;
  /** Whether selector is disabled */
  disabled?: boolean;
}

// Props for PurposeCard sub-component
export interface PurposeCardProps {
  value: string;
  label: string;
  selected: boolean;
  onSelect: (value: string) => void;
  disabled?: boolean;
}

// Props for AllocationRow component
export interface AllocationRowProps {
  /** Allocation entry data */
  allocation: AllocationEntry;
  /** Reference type for display formatting */
  referenceType: string;
  /** Handler for toggling selection */
  onToggle: (referenceid: string) => void;
  /** Handler for amount change */
  onAmountChange: (referenceid: string, amount: number) => void;
  /** Whether row is editable */
  disabled?: boolean;
}

// Props for AllocationTable component
export interface AllocationTableProps {
  /** Reference type for grouping header */
  type: string;
  /** Allocations for this group */
  allocations: AllocationEntry[];
  /** Handler for toggling selection */
  onToggle: (referenceid: string) => void;
  /** Handler for amount change */
  onAmountChange: (referenceid: string, amount: number) => void;
  /** Whether table is editable */
  disabled?: boolean;
  /** Whether accordion is expanded (for multi-purpose mode) */
  isExpanded?: boolean;
  /** Handler for toggling accordion expand/collapse */
  onToggleExpand?: () => void;
  /** Currency code for collapsed summary display */
  currencyCode?: string;
}

// Props for MappingProgressCard component
export interface MappingProgressCardProps {
  /** Total receipt amount */
  total: number;
  /** Amount previously mapped (for existing receipts) */
  previouslyMapped: number;
  /** Amount newly allocated in current session */
  newlyAllocated: number;
  /** Remaining available balance */
  remaining: number;
  /** Currency code */
  currencyCode?: string;
}

// Mapping progress calculation result
export interface MappingProgress {
  total: number;
  previouslyMapped: number;
  newlyAllocated: number;
  remaining: number;
}

// Validation result from useReceiptMapping hook
export interface MappingValidation {
  isValid: boolean;
  error?: string;
}

// Return type for useReceiptMapping hook
export interface UseReceiptMappingReturn {
  // State
  selectedPurpose: string | null;
  selectedPurposes: string[];
  allocations: AllocationEntry[];
  purposeOptions: PurposeOption[];
  isLoading: boolean;
  loadingReferences: boolean;

  // Handlers
  setSelectedPurpose: (purpose: string | null) => void;
  togglePurpose: (purpose: string) => void;
  handleAllocationToggle: (referenceid: string) => void;
  handleAmountChange: (referenceid: string, amount: number) => void;
  resetAllocations: () => void;

  // Calculations
  totalAllocated: number;
  mappingProgress: MappingProgress;
  groupedReferences: Record<string, AllocationEntry[]>;

  // Validation
  validation: MappingValidation;
  validateMappings: () => MappingValidation;

  // Build output
  buildMappingEntries: () => SelectedMappingEntry[];
}

// Re-export common types used from receipt.types
export type { DueReferenceType, AllocationEntry, SelectedMappingEntry, PayerType };
