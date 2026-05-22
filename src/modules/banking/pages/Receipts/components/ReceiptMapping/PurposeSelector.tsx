/**
 * PurposeSelector - Purpose selection using centralized InlineSelectionField
 * Supports both single and multi-select modes
 * Groups purposes into Policy Operations and Account Deposits (from ReceiptConfig)
 */
import React, { useMemo } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import {
  FileText,
  RefreshCw,
  PenLine,
  Wallet,
  Shield,
  TrendingUp,
  RotateCcw,
  FileStack,
  Landmark,
  type LucideIcon,
} from 'lucide-react';
import { useConfigSettings } from '@/services/configService';
import {
  InlineSelectionField,
  type SelectionOption,
  type OptionGroup,
} from '@/modules/banking/components/shared/InlineSelectionField';
import type { EntityColorConfig } from '@/modules/banking/constants/entityColors';
import type { PurposeSelectorProps } from './types';

// Icon mapping for purpose values
const PURPOSE_ICONS: Record<string, LucideIcon> = {
  NWBS: FileText,      // New Business
  RNWL: RefreshCw,     // Renewal
  ENDR: PenLine,       // Endorsement
  CHDP: Wallet,        // Cash Deposit
  BKGT: Shield,        // Bank Guarantee
  CRLN: TrendingUp,    // Credit Line
  REIN: RotateCcw,     // Reinstatement
};

// Color mapping for purposes (using EntityColorConfig format)
const PURPOSE_COLORS: Record<string, EntityColorConfig> = {
  // Policy purposes - blue/purple tones
  NWBS: { icon: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-slate-700', border: 'border-blue-200 dark:border-blue-800' },
  RNWL: { icon: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-slate-700', border: 'border-emerald-200 dark:border-emerald-800' },
  ENDR: { icon: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-slate-700', border: 'border-purple-200 dark:border-purple-800' },
  REIN: { icon: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-slate-700', border: 'border-orange-200 dark:border-orange-800' },
  // Account purposes - amber/teal tones
  CHDP: { icon: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-slate-700', border: 'border-amber-200 dark:border-amber-800' },
  BKGT: { icon: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-slate-700', border: 'border-rose-200 dark:border-rose-800' },
  CRLN: { icon: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-slate-700', border: 'border-violet-200 dark:border-violet-800' },
};

// Purpose descriptions
const PURPOSE_DESCRIPTIONS: Record<string, string> = {
  NWBS: 'New policy proposals',
  RNWL: 'Policy renewals',
  ENDR: 'Policy endorsements',
  CHDP: 'Cash deposits',
  BKGT: 'Bank guarantees',
  CRLN: 'Credit lines',
  REIN: 'Reinstatements',
};

export const PurposeSelector: React.FC<PurposeSelectorProps> = ({
  options,
  selectedPurpose,
  selectedPurposes = [],
  allowMultiple = false,
  onSelect,
  onToggle,
  isLoading = false,
  disabled = false,
}) => {
  const { t } = useTranslation();

  // Get purpose groupings from ReceiptConfig
  const { data: receiptConfig } = useConfigSettings('ReceiptConfig');
  const policyPurposes = receiptConfig?.getValueAsJson<string[]>('PolicyPurposes') || [];
  const accountPurposes = receiptConfig?.getValueAsJson<string[]>('AccountPurposes') || [];

  // Convert PurposeOption[] to SelectionOption[]
  const selectionOptions: SelectionOption[] = useMemo(() =>
    options.map((opt) => ({
      value: opt.value,
      label: opt.label,
      description: PURPOSE_DESCRIPTIONS[opt.value],
    })),
    [options]
  );

  // Create groups for Policy Operations and Account Deposits
  const groups: OptionGroup[] = useMemo(() => [
    {
      key: 'policy',
      label: t('receipts.policyOperations', 'Policy Operations'),
      icon: FileStack,
      iconColor: 'text-blue-500 dark:text-blue-400',
      filter: (opt) => policyPurposes.includes(opt.value) || (!accountPurposes.includes(opt.value) && !policyPurposes.length),
    },
    {
      key: 'account',
      label: t('receipts.accountDeposits', 'Account Deposits'),
      icon: Landmark,
      iconColor: 'text-amber-500 dark:text-amber-400',
      filter: (opt) => accountPurposes.includes(opt.value),
    },
  ], [policyPurposes, accountPurposes, t]);

  // Empty state
  if (!isLoading && options.length === 0) {
    return (
      <div className="text-center py-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
        {t('common.noOptions', 'No purposes available')}
      </div>
    );
  }

  // Render based on mode
  if (allowMultiple && onToggle) {
    return (
      <InlineSelectionField
        multiSelect
        values={selectedPurposes}
        onToggle={onToggle}
        options={selectionOptions}
        icons={PURPOSE_ICONS}
        colors={PURPOSE_COLORS}
        descriptions={PURPOSE_DESCRIPTIONS}
        fallbackIcon={FileText}
        groups={groups}
        isLoading={isLoading}
        disabled={disabled}
        hintText={t('receipts.selectPurposesHint', 'Select one or more purposes to find matching references')}
      />
    );
  }

  return (
    <InlineSelectionField
      value={selectedPurpose || ''}
      onChange={onSelect}
      options={selectionOptions}
      icons={PURPOSE_ICONS}
      colors={PURPOSE_COLORS}
      descriptions={PURPOSE_DESCRIPTIONS}
      fallbackIcon={FileText}
      groups={groups}
      isLoading={isLoading}
      disabled={disabled}
      hintText={t('receipts.selectPurposeHint', 'Select a purpose to find matching references')}
    />
  );
};

export default PurposeSelector;
