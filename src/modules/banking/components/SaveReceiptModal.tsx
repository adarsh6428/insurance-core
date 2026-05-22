/**
 * SaveReceiptModal - Opens SaveReceipt form in a modal for Add Funds or Utilise flow
 * Used when adding funds to CD, BG, or CL accounts (targetAccount)
 * Or when utilising funds from CD, BG, or CL accounts (sourceInstrument)
 */
import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { Receipt } from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';
import { SaveReceipt } from '../pages/Receipts/SaveReceipt';
import type { SaveReceiptProps } from '../pages/Receipts/SaveReceipt/index';

export interface SaveReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Target account to allocate the receipt to (Add Funds flow) */
  targetAccount?: {
    accountType: string;
    accountId: string;
    accountLabel?: string;
  };
  /** Source instrument for Utilise flow - prefills instrument type and account number */
  sourceInstrument?: SaveReceiptProps['sourceInstrument'];
  /** Callback after successful receipt creation */
  onSuccess?: () => void;
}

export const SaveReceiptModal: React.FC<SaveReceiptModalProps> = ({
  isOpen,
  onClose,
  targetAccount,
  sourceInstrument,
  onSuccess,
}) => {
  const { t } = useTranslation();

  // Determine title and subtitle based on flow
  const isUtiliseFlow = !!sourceInstrument;
  const title = isUtiliseFlow
    ? t('finance.utilise', 'Utilise')
    : t('finance.addFunds', 'Add Funds');
  const subtitle = isUtiliseFlow
    ? sourceInstrument?.accountLabel || `${sourceInstrument?.instrumentType} - ${sourceInstrument?.accountNo}`
    : targetAccount
      ? `${targetAccount.accountLabel || targetAccount.accountType} - ${targetAccount.accountId}`
      : undefined;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={<Receipt className="w-5 h-5" />}
      size="full"
    >
      <div className="p-4">
        <SaveReceipt
          mode="modal"
          targetAllocation={targetAccount}
          sourceInstrument={sourceInstrument}
          onSuccess={() => {
            onSuccess?.();
            onClose();
          }}
          onCancel={onClose}
        />
      </div>
    </Modal>
  );
};

export default SaveReceiptModal;
