/**
 * FeedbackModalProvider - Renders global feedback modals from store
 *
 * Place this component once at the app root (in App.tsx).
 * Then use feedbackModal.success() or feedbackModal.error() from anywhere.
 *
 * Usage:
 *   // In App.tsx:
 *   <FeedbackModalProvider />
 *
 *   // In any hook/component:
 *   import { feedbackModal } from '@/store/feedbackModalStore';
 *   feedbackModal.success({
 *     title: '...',
 *     entityId: '123',
 *     primaryAction: { label: 'View', path: '/banking/receipts', useEntityId: true },
 *     secondaryAction: { label: 'Back to List', path: '/banking/receipts' },
 *   });
 */
import React, { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/context/LanguageContext';
import { useFeedbackModalStore } from '@/store/feedbackModalStore';
import { useSecureNavigate } from '@/hooks/useSecureUrl';
import { SuccessModal, ErrorModal } from './FeedbackModals';

export const FeedbackModalProvider: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { navigateSecure } = useSecureNavigate();

  const {
    successOpen,
    successConfig,
    errorOpen,
    errorConfig,
    hideSuccess,
    hideError,
  } = useFeedbackModalStore();

  // Handle success modal close (navigates to secondary action path)
  // Uses replace: true to remove the add/create page from history
  const handleSuccessClose = useCallback(() => {
    const secondaryPath = successConfig?.secondaryAction?.path;
    hideSuccess();
    if (secondaryPath) {
      navigate(secondaryPath, { replace: true });
    }
  }, [successConfig, hideSuccess, navigate]);

  // Handle primary action click (e.g., View Details)
  // Uses replace: true to remove the add/create page from history
  // so back button on detail page goes to listing, not back to add page
  const handlePrimaryAction = useCallback(() => {
    const primaryAction = successConfig?.primaryAction;
    const entityId = successConfig?.entityId;
    hideSuccess();
    if (primaryAction) {
      if (primaryAction.useEntityId && entityId) {
        navigateSecure(primaryAction.path, entityId, {
          queryParams: primaryAction.context,
          replace: true,
        });
      } else {
        navigate(primaryAction.path, { replace: true });
      }
    }
  }, [successConfig, hideSuccess, navigate, navigateSecure]);

  // Handle secondary action click (e.g., Back to List)
  // Uses replace: true to remove the add/create page from history
  const handleSecondaryAction = useCallback(() => {
    const secondaryAction = successConfig?.secondaryAction;
    hideSuccess();
    if (secondaryAction?.path) {
      navigate(secondaryAction.path, { replace: true });
    }
  }, [successConfig, hideSuccess, navigate]);

  // Handle error modal close
  const handleErrorClose = useCallback(() => {
    hideError();
  }, [hideError]);

  // Handle retry click
  const handleRetry = useCallback(() => {
    const onRetry = errorConfig?.onRetry;
    hideError();
    onRetry?.();
  }, [errorConfig, hideError]);

  // Build details array for success modal
  const successDetails = successConfig?.entityId && successConfig?.entityLabel
    ? [`${successConfig.entityLabel}: ${successConfig.entityId}`]
    : successConfig?.entityId
      ? [`ID: ${successConfig.entityId}`]
      : undefined;

  return (
    <>
      {/* Global Success Modal */}
      <SuccessModal
        isOpen={successOpen}
        onClose={handleSuccessClose}
        title={successConfig?.title || t('common.success', 'Success')}
        message={successConfig?.message}
        details={successDetails}
        primaryAction={successConfig?.primaryAction ? {
          label: successConfig.primaryAction.label,
          onClick: handlePrimaryAction,
        } : undefined}
        secondaryAction={{
          label: successConfig?.secondaryAction?.label || t('common.backToList', 'Back to List'),
          onClick: handleSecondaryAction,
        }}
      />

      {/* Global Error Modal */}
      <ErrorModal
        isOpen={errorOpen}
        onClose={handleErrorClose}
        title={errorConfig?.title || t('common.error', 'Error')}
        message={errorConfig?.message || t('common.errorOccurred', 'An error occurred. Please try again.')}
        details={errorConfig?.details}
        onRetry={errorConfig?.onRetry ? handleRetry : undefined}
      />
    </>
  );
};

export default FeedbackModalProvider;
