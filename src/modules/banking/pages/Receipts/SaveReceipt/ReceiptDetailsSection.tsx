/**
 * ReceiptDetailsSection - Receipt date, currency, and amount
 */
import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Receipt, Calendar } from 'lucide-react';
import { Select, CurrencyInput } from '@/components/ui';
import { TrackedFormSection } from '@/components/ui/form-inputs/TrackedFormSection';
import { Input } from '@/components/ui/form-inputs/Input';
import type { FormData, FormErrors } from './types';

// Simple option type that works with both KeywordOption and CurrencyOption
interface SelectOption {
  value: string;
  label: string;
}

interface DateRange {
  min: string;
  max: string;
  futureDays?: number;
  backdateDays?: number;
}

interface ReceiptDetailsSectionProps {
  formData: Pick<FormData, 'effectivedate' | 'currencycode' | 'receivedamount'>;
  onFieldChange: (field: keyof FormData, value: string) => void;
  currencyOptions: SelectOption[];
  errors: FormErrors;
  isFieldEditable?: (field: string) => boolean;
  /** Allowed date range for effective date */
  effectiveDateRange?: DateRange;
  /** Max decimal places for amount */
  maxDecimalPlaces?: number;
}

export const ReceiptDetailsSection: React.FC<ReceiptDetailsSectionProps> = ({
  formData,
  onFieldChange,
  currencyOptions,
  errors,
  isFieldEditable = () => true,
  effectiveDateRange,
  maxDecimalPlaces = 2,
}) => {
  const { t } = useTranslation();

  return (
    <TrackedFormSection
      sectionId="receipt-details"
      icon={<Receipt />}
      title={t('receipts.receiptDetails', 'Receipt Details')}
      subtitle={t('receipts.receiptDetailsDesc', 'Amount and date information')}
      theme="emerald"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input
          name="effectivedate"
          label={t('receipts.effectiveDate', 'Receipt Date')}
          required={isFieldEditable('effectivedate')}
          type="date"
          value={formData.effectivedate}
          onChange={(e) => isFieldEditable('effectivedate') && onFieldChange('effectivedate', e.target.value)}
          min={effectiveDateRange?.min}
          max={effectiveDateRange?.max}
          leftIcon={<Calendar />}
          error={errors.effectivedate}
          locked={!isFieldEditable('effectivedate')}
        />

        <Select
          name="currencycode"
          label={t('receipts.currency', 'Currency')}
          value={formData.currencycode}
          onChange={(value) => isFieldEditable('currencycode') && onFieldChange('currencycode', value as string)}
          options={currencyOptions}
          size="md"
          locked={!isFieldEditable('currencycode')}
          lockedTooltip={t('common.fieldLocked', 'This field cannot be modified')}
        />

        <div data-field-name="receivedamount" data-required={isFieldEditable('receivedamount') ? 'true' : undefined}>
          <CurrencyInput
            name="receivedamount"
            label={t('receipts.amountReceived', 'Amount Received')}
            required={isFieldEditable('receivedamount')}
            currency={formData.currencycode}
            value={formData.receivedamount}
            onChange={(val) => isFieldEditable('receivedamount') && onFieldChange('receivedamount', val)}
            min={0}
            maxDecimals={maxDecimalPlaces}
            placeholder="0.00"
            error={errors.receivedamount}
            locked={!isFieldEditable('receivedamount')}
            lockedTooltip={t('common.fieldLocked', 'This field cannot be modified')}
            alignRight
          />
        </div>
      </div>
    </TrackedFormSection>
  );
};

export default ReceiptDetailsSection;
