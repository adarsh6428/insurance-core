/**
 * FeedbackProvider - Global feedback context provider
 *
 * Wraps the app to provide:
 * 1. Global feedback context via useFeedbackContext()
 * 2. Automatic modal rendering (no need to add modals to each component)
 *
 * Usage in App.tsx:
 * <FeedbackProvider>
 *   <App />
 * </FeedbackProvider>
 *
 * Usage in components:
 * const { showSuccess, showError } = useFeedbackContext();
 * showSuccess('Saved!'); // Toast
 * showError('Failed', { variant: 'modal', title: 'Error' }); // Modal
 */
import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { useUIStore, type MessageModalData } from '../../../store';
import { SuccessModal, ErrorModal, WarningModal, InfoModal } from './FeedbackModals';
import type { FeedbackType, FeedbackOptions, ModalState } from './useFeedback';

/**
 * GlobalStoreModal - Renders modals from useUIStore().modal
 * This handles modals triggered by showModal() from hooks like usePremiumCalculation
 */
const GlobalStoreModal: React.FC = () => {
  const { t } = useTranslation();
  const modal = useUIStore((state) => state.modal);
  const hideModal = useUIStore((state) => state.hideModal);

  if (!modal) return null;

  const { type, title, message, details } = modal as MessageModalData;

  // Render appropriate modal based on type
  if (type === 'success') {
    return (
      <SuccessModal
        isOpen={true}
        onClose={hideModal}
        title={title || t('common.success', 'Success')}
        message={message}
        details={details}
        primaryAction={{ label: t('common.ok', 'OK'), onClick: hideModal }}
      />
    );
  }

  if (type === 'error') {
    return (
      <ErrorModal
        isOpen={true}
        onClose={hideModal}
        title={title || t('common.error', 'Error')}
        message={message}
        details={details}
      />
    );
  }

  if (type === 'warning') {
    return (
      <WarningModal
        isOpen={true}
        onClose={hideModal}
        title={title || t('common.warning', 'Warning')}
        message={message}
        details={details}
      />
    );
  }

  // Default: info
  return (
    <InfoModal
      isOpen={true}
      onClose={hideModal}
      title={title || t('common.information', 'Information')}
      message={message}
      details={details}
    />
  );
};

// Context type
interface FeedbackContextType {
  showSuccess: (message: string, options?: FeedbackOptions) => void;
  showError: (message: string, options?: FeedbackOptions) => void;
  showWarning: (message: string, options?: FeedbackOptions) => void;
  showInfo: (message: string, options?: FeedbackOptions) => void;
}

// Create context
const FeedbackContext = createContext<FeedbackContextType | null>(null);

// Initial modal state
const initialModalState: ModalState = {
  isOpen: false,
  type: 'info',
  title: '',
  message: '',
};

// Provider component
export const FeedbackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const { showToast } = useUIStore();
  const [modalState, setModalState] = useState<ModalState>(initialModalState);

  // Close modal
  const closeModal = useCallback(() => {
    setModalState(prev => ({ ...prev, isOpen: false }));
  }, []);

  // Get default title based on type
  const getDefaultTitle = useCallback((type: FeedbackType): string => {
    const titles: Record<FeedbackType, string> = {
      success: t('common.success', 'Success'),
      error: t('common.error', 'Error'),
      warning: t('common.warning', 'Warning'),
      info: t('common.information', 'Information'),
    };
    return titles[type];
  }, [t]);

  // Generic show feedback function
  const showFeedback = useCallback(
    (type: FeedbackType, message: string, options: FeedbackOptions = {}) => {
      const { variant = 'toast', title, details, onRetry, onConfirm, primaryAction, secondaryAction } = options;

      if (variant === 'toast') {
        // Store's showToast takes (message, type)
        showToast(message, type);
      } else {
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
    [showToast, getDefaultTitle]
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

  // Memoize context value
  const contextValue = useMemo(
    () => ({ showSuccess, showError, showWarning, showInfo }),
    [showSuccess, showError, showWarning, showInfo]
  );

  // Handle retry with close
  const handleRetry = useCallback(() => {
    modalState.onRetry?.();
    closeModal();
  }, [modalState.onRetry, closeModal]);

  // Handle confirm with close
  const handleConfirm = useCallback(() => {
    modalState.onConfirm?.();
    closeModal();
  }, [modalState.onConfirm, closeModal]);

  return (
    <FeedbackContext.Provider value={contextValue}>
      {children}

      {/* Global modal from useUIStore (for usePremiumCalculation, etc.) */}
      <GlobalStoreModal />

      {/* Render appropriate modal based on type (for useFeedbackContext) */}
      {modalState.type === 'success' && (
        <SuccessModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          title={modalState.title}
          message={modalState.message}
          details={modalState.details}
          primaryAction={modalState.primaryAction || {
            label: t('common.ok', 'OK'),
            onClick: closeModal,
          }}
          secondaryAction={modalState.secondaryAction}
        />
      )}

      {modalState.type === 'error' && (
        <ErrorModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          title={modalState.title}
          message={modalState.message}
          details={modalState.details}
          onRetry={modalState.onRetry ? handleRetry : undefined}
        />
      )}

      {modalState.type === 'warning' && (
        <WarningModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          title={modalState.title}
          message={modalState.message}
          details={modalState.details}
          onConfirm={modalState.onConfirm ? handleConfirm : undefined}
        />
      )}

      {modalState.type === 'info' && (
        <InfoModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          title={modalState.title}
          message={modalState.message}
          details={modalState.details}
          primaryAction={modalState.primaryAction || {
            label: t('common.gotIt', 'Got It'),
            onClick: closeModal,
          }}
        />
      )}
    </FeedbackContext.Provider>
  );
};

// Hook to use feedback context
export function useFeedbackContext() {
  const context = useContext(FeedbackContext);
  if (!context) {
    throw new Error('useFeedbackContext must be used within a FeedbackProvider');
  }
  return context;
}

export default FeedbackProvider;
