/**
 * useFeedback - Unified feedback hook for toasts and modals
 *
 * Provides a single API for showing feedback to users, with smart defaults:
 * - Quick feedback → Toast (auto-dismiss)
 * - Important feedback → Modal (requires acknowledgment)
 *
 * Usage:
 * const { showSuccess, showError, showWarning, showInfo } = useFeedback();
 *
 * // Toast (default for quick feedback)
 * showSuccess('Saved successfully!');
 *
 * // Modal (for important feedback)
 * showSuccess('Quote submitted!', {
 *   variant: 'modal',
 *   title: 'Success',
 *   details: ['Quote ID: Q123']
 * });
 */
import { useState, useCallback } from 'react';
import { useUIStore } from '../../../store';

// Feedback types
export type FeedbackType = 'success' | 'error' | 'warning' | 'info';
export type FeedbackVariant = 'toast' | 'modal';

// Options for showing feedback
export interface FeedbackOptions {
  /** Display as toast or modal. Default: 'toast' */
  variant?: FeedbackVariant;
  /** Modal title (only for modal variant) */
  title?: string;
  /** Array of detail messages (only for modal variant) */
  details?: string[];
  /** For error modal: retry callback */
  onRetry?: () => void;
  /** For warning modal: confirm callback */
  onConfirm?: () => void;
  /** Custom action for success/info modals */
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
  /** Secondary action for success modals */
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

// Modal state for the hook
export interface ModalState {
  isOpen: boolean;
  type: FeedbackType;
  title: string;
  message: string;
  details?: string[];
  onRetry?: () => void;
  onConfirm?: () => void;
  primaryAction?: FeedbackOptions['primaryAction'];
  secondaryAction?: FeedbackOptions['secondaryAction'];
}

// Initial modal state
const initialModalState: ModalState = {
  isOpen: false,
  type: 'info',
  title: '',
  message: '',
};

/**
 * Unified feedback hook
 * Returns methods to show feedback (toast or modal) and modal state
 */
export function useFeedback() {
  const { showToast } = useUIStore();
  const [modalState, setModalState] = useState<ModalState>(initialModalState);

  // Close modal
  const closeModal = useCallback(() => {
    setModalState(prev => ({ ...prev, isOpen: false }));
  }, []);

  // Generic show feedback function
  const showFeedback = useCallback(
    (type: FeedbackType, message: string, options: FeedbackOptions = {}) => {
      const { variant = 'toast', title, details, onRetry, onConfirm, primaryAction, secondaryAction } = options;

      if (variant === 'toast') {
        // Use global toast from store (takes message, type)
        showToast(message, type);
      } else {
        // Show modal with local state
        setModalState({
          isOpen: true,
          type,
          title: title || getDefaultTitle(type),
          message,
          details,
          onRetry,
          onConfirm,
          primaryAction,
          secondaryAction,
        });
      }
    },
    [showToast]
  );

  // Convenience methods
  const showSuccess = useCallback(
    (message: string, options?: FeedbackOptions) => showFeedback('success', message, options),
    [showFeedback]
  );

  const showError = useCallback(
    (message: string, options?: FeedbackOptions) => showFeedback('error', message, options),
    [showFeedback]
  );

  const showWarning = useCallback(
    (message: string, options?: FeedbackOptions) => showFeedback('warning', message, options),
    [showFeedback]
  );

  const showInfo = useCallback(
    (message: string, options?: FeedbackOptions) => showFeedback('info', message, options),
    [showFeedback]
  );

  return {
    // Methods
    showSuccess,
    showError,
    showWarning,
    showInfo,
    showFeedback,
    closeModal,
    // Modal state (for rendering FeedbackModal)
    modalState,
  };
}

// Helper to get default titles
function getDefaultTitle(type: FeedbackType): string {
  const titles: Record<FeedbackType, string> = {
    success: 'Success',
    error: 'Error',
    warning: 'Warning',
    info: 'Information',
  };
  return titles[type];
}

export default useFeedback;
