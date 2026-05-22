/**
 * Feedback System - Unified Toast & Modal feedback
 *
 * Usage:
 *
 * 1. Wrap app with FeedbackProvider (in App.tsx):
 *    <FeedbackProvider>
 *      <App />
 *    </FeedbackProvider>
 *
 * 2. Use in components:
 *    const { showSuccess, showError, showWarning, showInfo } = useFeedbackContext();
 *
 *    // Quick feedback → Toast (default)
 *    showSuccess('Saved successfully!');
 *
 *    // Important feedback → Modal
 *    showError('Failed to save', {
 *      variant: 'modal',
 *      title: 'Save Error',
 *      details: ['Network error', 'Please try again'],
 *      onRetry: () => handleRetry(),
 *    });
 *
 * 3. Or use individual modal components directly:
 *    <SuccessModal isOpen={...} onClose={...} title="..." message="..." />
 */

// Provider & Context Hook (for global feedback)
export { FeedbackProvider, useFeedbackContext } from './FeedbackProvider';

// Hook for local feedback state (when not using provider)
export { useFeedback } from './useFeedback';
export type { FeedbackType, FeedbackVariant, FeedbackOptions, ModalState } from './useFeedback';

// Individual modal components (for direct usage)
export {
  SuccessModal,
  ErrorModal,
  WarningModal,
  InfoModal,
} from './FeedbackModals';
export type {
  SuccessModalProps,
  ErrorModalProps,
  WarningModalProps,
  InfoModalProps,
} from './FeedbackModals';

// Toast component (for global rendering in App.tsx)
export { Toast } from './Toast';

// Toast Stack (for multiple simultaneous notifications)
export { ToastStack, useToastStack, toastStack } from './ToastStack';
export type { ToastType, ToastItem, ToastAction, ToastStackProps } from './ToastStack';

// Global Feedback Modal Provider (renders modals from store)
export { FeedbackModalProvider } from './FeedbackModalProvider';
