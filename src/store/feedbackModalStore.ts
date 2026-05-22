/**
 * Feedback Modal Store - Global state for form submission feedback modals
 *
 * Usage:
 *   import { feedbackModal } from '@/store/feedbackModalStore';
 *
 *   // On success:
 *   feedbackModal.success({
 *     title: 'Receipt Created',
 *     message: 'Receipt has been created successfully.',
 *     entityId: response.receiptid,
 *     entityLabel: 'Receipt ID',
 *     primaryAction: {
 *       label: 'View Receipt',
 *       path: '/banking/receipts',
 *       useEntityId: true,
 *     },
 *     secondaryAction: {
 *       label: 'Back to List',
 *       path: '/banking/receipts',
 *     },
 *   });
 *
 *   // On error:
 *   feedbackModal.error({ onRetry: handleSubmit });
 */
import { create } from 'zustand';
import { useUIStore } from '@/store';
import { extractApiErrorMessages } from '@/utils';

// ============================================================================
// Types
// ============================================================================

/** Action configuration for modal buttons */
export interface ModalAction {
  /** Button label */
  label: string;
  /** Navigation path */
  path: string;
  /** Append entityId to path for secure navigation (default: false) */
  useEntityId?: boolean;
  /** Query params for navigation */
  context?: Record<string, string | number | boolean>;
}

export interface SuccessModalConfig {
  /** Modal title */
  title: string;
  /** Modal message/description */
  message?: string;
  /** Entity ID for display (shown in modal body) */
  entityId?: string;
  /** Label for entity ID display */
  entityLabel?: string;
  /** Primary action button (e.g., View Details) - optional */
  primaryAction?: ModalAction;
  /** Secondary action button (e.g., Back to List) - required */
  secondaryAction: ModalAction;
  /** Callback when modal closes */
  onClose?: () => void;
}

export interface ErrorModalConfig {
  /** Title for error modal */
  title?: string;
  /** Error message */
  message?: string;
  /** Detail items (list of error details from API) */
  details?: string[];
  /** Retry callback */
  onRetry?: () => void;
  /** Callback when modal closes */
  onClose?: () => void;
}

interface FeedbackModalState {
  // Success modal state
  successOpen: boolean;
  successConfig: SuccessModalConfig | null;

  // Error modal state
  errorOpen: boolean;
  errorConfig: ErrorModalConfig | null;

  // Actions
  showSuccess: (config: SuccessModalConfig) => void;
  hideSuccess: () => void;
  showError: (config?: ErrorModalConfig) => void;
  hideError: () => void;
  reset: () => void;
}

// ============================================================================
// Store
// ============================================================================

export const useFeedbackModalStore = create<FeedbackModalState>((set, get) => ({
  successOpen: false,
  successConfig: null,
  errorOpen: false,
  errorConfig: null,

  showSuccess: (config) => set({
    successOpen: true,
    successConfig: config,
    errorOpen: false,
    errorConfig: null,
  }),

  hideSuccess: () => {
    const { successConfig } = get();
    successConfig?.onClose?.();
    set({ successOpen: false, successConfig: null });
  },

  showError: (config) => set({
    errorOpen: true,
    errorConfig: config || {},
    successOpen: false,
    successConfig: null,
  }),

  hideError: () => {
    const { errorConfig } = get();
    errorConfig?.onClose?.();
    set({ errorOpen: false, errorConfig: null });
  },

  reset: () => set({
    successOpen: false,
    successConfig: null,
    errorOpen: false,
    errorConfig: null,
  }),
}));

// ============================================================================
// Convenience API (like toast)
// ============================================================================

/**
 * Global feedback modal API
 * Call from anywhere (hooks, components, services)
 */
export const feedbackModal = {
  /**
   * Show success modal with navigation options
   */
  success: (config: SuccessModalConfig) => {
    useFeedbackModalStore.getState().showSuccess(config);
  },

  /**
   * Show error modal with retry option
   * Automatically hides any active toast to prevent duplicate notifications
   */
  error: (config?: ErrorModalConfig) => {
    // Hide any active toast - only show one error notification at a time
    useUIStore.getState().hideToast();
    useFeedbackModalStore.getState().showError(config);
  },

  /**
   * Show error modal from API error (axios catch block)
   * Automatically extracts error messages from GenericAPIResponse
   * Hides any active toast to prevent duplicate notifications
   *
   * @param error - The caught error from axios
   * @param config - Modal configuration (title, message for fallback, onRetry)
   *
   * @example
   * try {
   *   await apiClient.post(endpoint, data, { suppressToast: true });
   * } catch (error) {
   *   feedbackModal.apiError(error, {
   *     title: 'Error',
   *     message: 'Failed to save record',
   *     onRetry: handleSave,
   *   });
   * }
   */
  apiError: (error: unknown, config?: ErrorModalConfig) => {
    // Hide any active toast - only show one error notification at a time
    useUIStore.getState().hideToast();

    // Extract error details from API response
    const errorDetails = extractApiErrorMessages(error);

    useFeedbackModalStore.getState().showError({
      ...config,
      details: errorDetails.length > 0 ? errorDetails : config?.details,
    });
  },

  /**
   * Hide success modal
   */
  hideSuccess: () => {
    useFeedbackModalStore.getState().hideSuccess();
  },

  /**
   * Hide error modal
   */
  hideError: () => {
    useFeedbackModalStore.getState().hideError();
  },

  /**
   * Reset all modal state
   */
  reset: () => {
    useFeedbackModalStore.getState().reset();
  },
};

export default feedbackModal;
