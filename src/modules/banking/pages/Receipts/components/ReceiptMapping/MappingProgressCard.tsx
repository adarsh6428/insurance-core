/**
 * MappingProgressCard - Summary sidebar showing mapping allocation progress
 */
import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { GitBranch } from 'lucide-react';
import { ProgressSummaryCard } from '@/components/ui/ProgressSummaryCard';
import type { MappingProgressCardProps } from './types';

export const MappingProgressCard: React.FC<MappingProgressCardProps> = ({
  total,
  previouslyMapped,
  newlyAllocated,
  remaining,
}) => {
  const { t } = useTranslation();

  return (
    <ProgressSummaryCard
      title={t('receipts.mappingSummary', 'Mapping Summary')}
      icon={<GitBranch className="w-5 h-5" />}
      total={total}
      segments={[
        { value: previouslyMapped, color: 'success' },
        { value: newlyAllocated, color: 'primary' },
      ]}
      stats={[
        {
          label: t('receipts.totalFunds', 'Total Funds'),
          value: total,
          variant: 'default',
        },
        {
          label: t('receipts.allocated', 'Allocated'),
          value: newlyAllocated,
          variant: 'primary',
          prefix: '+',
        },
        {
          label: t('receipts.available', 'Available Balance'),
          value: remaining,
          variant: remaining < 0 ? 'danger' : 'warning',
        },
      ]}
    />
  );
};

export default MappingProgressCard;
