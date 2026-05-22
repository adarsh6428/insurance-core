import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { FileText, Receipt, Shield, Building2, Wallet, Hash } from 'lucide-react';
import { FormSection, Select, Input } from '@/components/ui';
import { Badge } from '@/components/ui/Badge';
import { SUSPENSE_TYPES, ACCOUNT_TYPES, PAYOUT_SOURCES } from './constants';
import type { FormData, FormErrors, SuspenseAccountType, AccountType } from './types';

interface ReferenceFieldsSectionProps {
  formData: FormData;
  onFieldChange: (field: keyof FormData, value: string) => void;
  errors: FormErrors;
}

export const ReferenceFieldsSection: React.FC<ReferenceFieldsSectionProps> = ({
  formData,
  onFieldChange,
  errors,
}) => {
  const { t } = useTranslation();

  if (!formData.payoutsource) return null;

  const selectedSource = PAYOUT_SOURCES.find(s => s.value === formData.payoutsource);

  return (
    <FormSection
      icon={<FileText />}
      title={t('payouts.referenceDetails', 'Reference Details')}
      subtitle={t('payouts.referenceDetailsDesc', 'Link to source transaction')}
      theme="rose"
      action={selectedSource && <Badge variant="primary">{selectedSource.label}</Badge>}
    >

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {/* Suspense fields */}
        {formData.payoutsource === 'SUSP' && (
          <>
            <Select
              label={t('payouts.suspenseType', 'Suspense Type')}
              required
              value={formData.suspenseaccounttype}
              onChange={(value) => onFieldChange('suspenseaccounttype', value as SuspenseAccountType)}
              options={SUSPENSE_TYPES}
              placeholder={t('common.select', 'Select...')}
              size="md"
              clearable
              error={errors.suspenseaccounttype}
            />

            {formData.suspenseaccounttype === 'RECEIPT' && (
              <Input
                label={t('payouts.receiptId', 'Receipt ID')}
                required
                value={formData.receiptid}
                onChange={(e) => onFieldChange('receiptid', e.target.value)}
                placeholder={t('payouts.receiptIdPlaceholder', 'e.g., RCP-2024-001')}
                leftIcon={<Receipt />}
                error={errors.receiptid}
              />
            )}

            {formData.suspenseaccounttype === 'POLICY' && (
              <Input
                label={t('payouts.policyId', 'Policy ID')}
                required
                value={formData.policyid}
                onChange={(e) => onFieldChange('policyid', e.target.value)}
                placeholder={t('payouts.policyIdPlaceholder', 'e.g., POL-2024-001')}
                leftIcon={<FileText />}
                error={errors.policyid}
              />
            )}

            {formData.suspenseaccounttype === 'PROPOSAL' && (
              <Input
                label={t('payouts.proposalId', 'Proposal ID')}
                required
                value={formData.proposalid}
                onChange={(e) => onFieldChange('proposalid', e.target.value)}
                placeholder={t('payouts.proposalIdPlaceholder', 'e.g., PROP-2024-001')}
                leftIcon={<FileText />}
                error={errors.proposalid}
              />
            )}
          </>
        )}

        {/* Cancellation / Negative Endorsement fields */}
        {(formData.payoutsource === 'CANC' || formData.payoutsource === 'NGEN') && (
          <>
            <Input
              label={t('payouts.policyId', 'Policy ID')}
              required
              value={formData.policyid}
              onChange={(e) => onFieldChange('policyid', e.target.value)}
              placeholder={t('payouts.policyIdPlaceholder', 'e.g., POL-2024-001')}
              leftIcon={<FileText />}
              error={errors.policyid}
            />
            <Input
              label={t('payouts.endorsementId', 'Endorsement ID')}
              value={formData.endorsementid}
              onChange={(e) => onFieldChange('endorsementid', e.target.value)}
              placeholder={t('payouts.endorsementIdPlaceholder', 'e.g., END-2024-001')}
              leftIcon={<Hash />}
              error={errors.endorsementid}
            />
          </>
        )}

        {/* Claim fields */}
        {formData.payoutsource === 'CLAI' && (
          <>
            <Input
              label={t('payouts.policyId', 'Policy ID')}
              required
              value={formData.policyid}
              onChange={(e) => onFieldChange('policyid', e.target.value)}
              placeholder={t('payouts.policyIdPlaceholder', 'e.g., POL-2024-001')}
              leftIcon={<FileText />}
              error={errors.policyid}
            />
            <Input
              label={t('payouts.claimId', 'Claim ID')}
              required
              value={formData.claimid}
              onChange={(e) => onFieldChange('claimid', e.target.value)}
              placeholder={t('payouts.claimIdPlaceholder', 'e.g., CLM-2024-001')}
              leftIcon={<Shield />}
              error={errors.claimid}
            />
          </>
        )}

        {/* Commission fields */}
        {formData.payoutsource === 'COMM' && (
          <Input
            label={t('payouts.policyId', 'Policy ID (Optional)')}
            value={formData.policyid}
            onChange={(e) => onFieldChange('policyid', e.target.value)}
            placeholder={t('payouts.policyIdPlaceholder', 'e.g., POL-2024-001')}
            leftIcon={<FileText />}
          />
        )}

        {/* Reinsurance fields */}
        {formData.payoutsource === 'REIN' && (
          <>
            <Input
              label={t('payouts.reinsurerCode', 'Reinsurer Code')}
              required
              value={formData.reinsurercode}
              onChange={(e) => onFieldChange('reinsurercode', e.target.value)}
              placeholder={t('payouts.reinsurerCodePlaceholder', 'e.g., REIN-001')}
              leftIcon={<Building2 />}
              error={errors.reinsurercode}
            />
            <Input
              label={t('payouts.treatyId', 'Treaty ID')}
              value={formData.treatyid}
              onChange={(e) => onFieldChange('treatyid', e.target.value)}
              placeholder={t('payouts.treatyIdPlaceholder', 'e.g., TRT-2024-001')}
              leftIcon={<FileText />}
            />
          </>
        )}

        {/* Account Closure fields */}
        {formData.payoutsource === 'ACLO' && (
          <>
            <Select
              label={t('payouts.accountType', 'Account Type')}
              required
              value={formData.accounttype}
              onChange={(value) => onFieldChange('accounttype', value as AccountType)}
              options={ACCOUNT_TYPES}
              placeholder={t('common.select', 'Select...')}
              size="md"
              clearable
              error={errors.accounttype}
            />
            <Input
              label={t('payouts.cdAccountNo', 'CD Account No')}
              required
              value={formData.cashdepositaccountno}
              onChange={(e) => onFieldChange('cashdepositaccountno', e.target.value)}
              placeholder={t('payouts.cdAccountNoPlaceholder', 'e.g., CD-2024-001')}
              leftIcon={<Wallet />}
              error={errors.cashdepositaccountno}
            />
          </>
        )}

        {/* Refund - minimal reference needed */}
        {formData.payoutsource === 'RFND' && (
          <Input
            label={t('payouts.policyId', 'Policy ID')}
            value={formData.policyid}
            onChange={(e) => onFieldChange('policyid', e.target.value)}
            placeholder={t('payouts.policyIdPlaceholder', 'e.g., POL-2024-001')}
            leftIcon={<FileText />}
            helperText={t('payouts.optionalForRefund', 'Optional for refund')}
          />
        )}
      </div>
    </FormSection>
  );
};
