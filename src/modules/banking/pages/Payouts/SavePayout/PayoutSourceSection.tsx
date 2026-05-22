/**
 * PayoutSourceSection - Simple payout source selection (without reference fields)
 * Uses InlineSelectionField for centralized selection UX
 */
import React, { useMemo } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import {
  CircleDollarSign,
  Wallet,
  XCircle,
  TrendingDown,
  Shield,
  Users,
  Building2,
  Banknote,
  HelpCircle,
  type LucideIcon,
} from 'lucide-react';
import { FormSection } from '@/components/ui';
import { InlineSelectionField, type SelectionOption } from '@/modules/banking/components/shared/InlineSelectionField';
import type { EntityColorConfig } from '@/modules/banking/constants/entityColors';
import type { PayoutSource, FormErrors } from './types';
import type { KeywordOption } from '@/services/masterKeywordService';

// Icon mapping for payout source values
const PAYOUT_SOURCE_ICONS: Record<string, LucideIcon> = {
  SUSP: Wallet,
  CANC: XCircle,
  NGEN: TrendingDown,
  CLAI: Shield,
  COMM: Users,
  REIN: Building2,
  ACLO: Banknote,
  OTHR: HelpCircle,
};

// Color mapping for icons
const PAYOUT_SOURCE_COLORS: Record<string, EntityColorConfig> = {
  SUSP: { icon: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800' },
  CANC: { icon: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-900/20', border: 'border-rose-200 dark:border-rose-800' },
  NGEN: { icon: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-900/20', border: 'border-orange-200 dark:border-orange-800' },
  CLAI: { icon: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-800' },
  COMM: { icon: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-900/20', border: 'border-purple-200 dark:border-purple-800' },
  REIN: { icon: 'text-cyan-600 dark:text-cyan-400', bg: 'bg-cyan-50 dark:bg-cyan-900/20', border: 'border-cyan-200 dark:border-cyan-800' },
  ACLO: { icon: 'text-slate-600 dark:text-slate-400', bg: 'bg-slate-50 dark:bg-slate-700/30', border: 'border-slate-200 dark:border-slate-700' },
  OTHR: { icon: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-900/20', border: 'border-indigo-200 dark:border-indigo-800' },
};

// Exclude RFND - has dedicated Refunds page
const EXCLUDED_SOURCES = ['RFND'];

interface PayoutSourceSectionProps {
  selectedSource: PayoutSource | '';
  onSourceChange: (source: PayoutSource) => void;
  sources: KeywordOption[];
  isLoading?: boolean;
  errors: FormErrors;
}

export const PayoutSourceSection: React.FC<PayoutSourceSectionProps> = ({
  selectedSource,
  onSourceChange,
  sources,
  isLoading,
  errors,
}) => {
  const { t } = useTranslation();

  // Convert and filter KeywordOption[] to SelectionOption[]
  const sourceOptions: SelectionOption[] = useMemo(() =>
    sources
      .filter((s) => !EXCLUDED_SOURCES.includes(s.value))
      .map((s) => ({
        value: s.value,
        label: s.label,
        description: s.metadata?.description as string | undefined,
      })),
    [sources]
  );

  return (
    <FormSection
      icon={<CircleDollarSign />}
      title={t('payouts.payoutSource', 'Payout Source')}
      subtitle={t('payouts.payoutSourceDesc', 'Select the type of payout transaction')}
      theme="blue"
    >
      <InlineSelectionField
        name="payoutsource"
        required
        value={selectedSource}
        onChange={(value) => onSourceChange(value as PayoutSource)}
        options={sourceOptions}
        icons={PAYOUT_SOURCE_ICONS}
        colors={PAYOUT_SOURCE_COLORS}
        fallbackIcon={HelpCircle}
        isLoading={isLoading}
        error={errors.payoutsource}
      />
    </FormSection>
  );
};
