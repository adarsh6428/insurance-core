/**
 * ReceiptBankDetailsFields - Bank details for Cheque/DD/EFT instruments
 *
 * Override methods:
 * 1. File-based: Create same file path in client (src/components/shared/ReceiptBankDetailsFields.tsx)
 * 2. Registry-based: Call override('ReceiptBankDetailsFields', YourComponent) in client's overrides.tsx
 *
 * Default fields: IFSC Code, Bank Name*, Branch Name, Account Number*, MICR Number
 *
 * UX Pattern: Auto-filled fields from IFSC lookup are locked with single "Edit" button to unlock all
 * (Matches Payout bank details UX)
 */
import React, { useCallback } from 'react';
import { Building2, Hash, Loader2, Search, Pencil, CheckCircle2 } from 'lucide-react';
import { Input } from '@/components/ui/form-inputs/Input';
import { Select } from '@/components/ui';
import { overridable } from '@/lib/overridable';
import { useIfscAutoFill, useBankNames } from '@/hooks';

export interface ReceiptBankDetailsFieldsProps {
  formData: {
    ifsccode: string;
    bankname: string;
    branchname: string;
    accountnumber: string;
    micrno: string;
  };
  onFieldChange: (field: string, value: string) => void;
  errors?: Record<string, string>;
  isFieldEditable?: (field: string) => boolean;
  isLookingUpIfsc?: boolean;
  /** Hide account number field (e.g., for EFT which doesn't need it) */
  hideAccountNumber?: boolean;
  /** Fields that were auto-filled from IFSC lookup (deprecated - now managed internally) */
  autoFilledFields?: string[];
  t: (key: string, fallback: string) => string;
}

/**
 * Default implementation - 5 fields: IFSC, Bank Name, Branch, Account Number, MICR
 * Auto-filled fields from IFSC lookup are locked with single "Edit" button (matches Payout UX)
 */
const ReceiptBankDetailsFieldsDefault: React.FC<ReceiptBankDetailsFieldsProps> = ({
  formData,
  onFieldChange,
  errors = {},
  isFieldEditable = () => true,
  hideAccountNumber = false,
  t,
}) => {
  // Bank names dropdown
  const { bankNames, isLoading: bankNamesLoading } = useBankNames();
  const bankNameOptions = bankNames.map((name) => ({
    value: name,
    label: name,
  }));

  // Handle auto-fill callback
  const handleAutoFill = useCallback(
    (result: { bankname?: string; branchname?: string; micrcode?: string }) => {
      if (result.bankname) onFieldChange('bankname', result.bankname);
      if (result.branchname) onFieldChange('branchname', result.branchname);
      if (result.micrcode) onFieldChange('micrno', result.micrcode);
    },
    [onFieldChange]
  );

  // Use shared IFSC auto-fill hook
  const {
    autoFilledFields,
    isUnlocked,
    isLookingUp,
    unlock,
    isFieldLocked,
  } = useIfscAutoFill({
    ifscCode: formData.ifsccode,
    onAutoFill: handleAutoFill,
  });

  return (
    <>
      <div className="flex items-center justify-between mt-4 border-t pt-4 border-slate-100 dark:border-slate-800">
        <h4 className="text-sm font-semibold font-body tracking-wide text-slate-700 dark:text-slate-300">
          {t('receipts.bankDetails', 'Bank Details')}
        </h4>
      </div>

      {/* Auto-filled indicator and Edit button - matches Payout UX */}
      {autoFilledFields.size > 0 && (
        <div className="flex items-center justify-between mb-3 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            <span className="font-medium">
              {t('banking.autoFilledFromIfsc', 'Auto-filled from IFSC lookup')}
            </span>
          </div>
          {!isUnlocked ? (
            <button
              type="button"
              onClick={unlock}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 rounded transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              {t('common.edit', 'Edit')}
            </button>
          ) : (
            <span className="text-xs text-emerald-600 dark:text-emerald-500">
              {t('banking.editingEnabled', 'Editing enabled')}
            </span>
          )}
        </div>
      )}

      {/* IFSC first - triggers auto-fill */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input
          label={t('receipts.ifscCode', 'IFSC Code')}
          value={formData.ifsccode}
          onChange={(e) => isFieldEditable('instrumentdetails.ifsccode') && onFieldChange('ifsccode', e.target.value.toUpperCase())}
          placeholder="e.g., HDFC0001234"
          leftIcon={<Search />}
          rightIcon={isLookingUp ? <Loader2 className="animate-spin" /> : undefined}
          locked={!isFieldEditable('instrumentdetails.ifsccode')}
          maxLength={11}
          inputClassName="font-mono uppercase"
          helperText={isFieldEditable('instrumentdetails.ifsccode') ? t('receipts.ifscHelperText', 'Enter 11-character IFSC to auto-fill bank details') : undefined}
        />

        <Select
          name="bankname"
          label={t('receipts.bankName', 'Bank Name')}
          required={isFieldEditable('instrumentdetails.bankname') && !isFieldLocked('bankname')}
          value={formData.bankname}
          onChange={(val) => !isFieldLocked('bankname') && isFieldEditable('instrumentdetails.bankname') && onFieldChange('bankname', val as string)}
          options={bankNameOptions}
          placeholder={bankNamesLoading ? t('common.loading', 'Loading...') : t('receipts.bankNamePlaceholder', 'Select or type bank name')}
          error={errors.bankname}
          disabled={isFieldLocked('bankname') || bankNamesLoading}
          locked={!isFieldEditable('instrumentdetails.bankname')}
          searchable
          clearable
          allowFreeText
        />

        <Input
          name="branchname"
          label={t('receipts.branchName', 'Branch Name')}
          value={formData.branchname}
          onChange={(e) => !isFieldLocked('branchname') && isFieldEditable('instrumentdetails.branchname') && onFieldChange('branchname', e.target.value)}
          placeholder={t('receipts.branchNamePlaceholder', 'Enter branch name')}
          leftIcon={<Building2 />}
          disabled={isFieldLocked('branchname')}
          locked={!isFieldEditable('instrumentdetails.branchname')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {!hideAccountNumber && (
          <Input
            name="accountnumber"
            label={t('receipts.accountNumber', 'Account Number')}
            required={isFieldEditable('instrumentdetails.accountnumber')}
            value={formData.accountnumber}
            onChange={(e) => isFieldEditable('instrumentdetails.accountnumber') && onFieldChange('accountnumber', e.target.value)}
            placeholder={t('receipts.accountNumberPlaceholder', 'Enter account number')}
            leftIcon={<Hash />}
            error={errors.accountnumber}
            locked={!isFieldEditable('instrumentdetails.accountnumber')}
            inputClassName="font-mono"
          />
        )}

        <Input
          name="micrno"
          label={t('receipts.micrNo', 'MICR Number')}
          value={formData.micrno}
          onChange={(e) => !isFieldLocked('micrno') && isFieldEditable('instrumentdetails.micrno') && onFieldChange('micrno', e.target.value)}
          placeholder={t('receipts.micrNoPlaceholder', 'Enter MICR number')}
          leftIcon={<Hash />}
          disabled={isFieldLocked('micrno')}
          locked={!isFieldEditable('instrumentdetails.micrno')}
          inputClassName="font-mono"
        />
      </div>
    </>
  );
};

/**
 * Overridable export - clients can override via:
 * - override('ReceiptBankDetailsFields', CustomComponent) in overrides.tsx
 * - Or create same file path in client (file-based override)
 */
export const ReceiptBankDetailsFields = overridable(
  'ReceiptBankDetailsFields',
  ReceiptBankDetailsFieldsDefault
);

export default ReceiptBankDetailsFields;
