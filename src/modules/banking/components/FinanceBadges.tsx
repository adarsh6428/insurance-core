/**
 * Shared Finance Badge Components
 * Consolidated from Finance listing pages to avoid duplication
 */
import React from 'react';
import { AlertTriangle, Briefcase, User, Building2 } from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from '@/context/LanguageContext';

/**
 * Calculate days until expiry from a date string
 */
export const calculateDaysUntilExpiry = (expiryDate: string): number => {
  const expiry = new Date(expiryDate);
  const today = new Date();
  return Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

/**
 * ExpiryBadge - Shows expiry warning for financial instruments
 * Used in: BankGuarantees, CreditLines
 */
export const ExpiryBadge: React.FC<{ expiryDate: string }> = ({ expiryDate }) => {
  const { t } = useTranslation();
  const daysUntilExpiry = calculateDaysUntilExpiry(expiryDate);

  if (daysUntilExpiry < 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-body font-medium text-red-600 dark:text-red-400">
        <AlertTriangle className="w-3 h-3" />
        {t('common.expired', 'Expired')}
      </span>
    );
  }

  if (daysUntilExpiry <= 30) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-body font-medium text-amber-600 dark:text-amber-400">
        <AlertTriangle className="w-3 h-3" />
        {t('common.daysRemaining', '{{count}} days', { count: daysUntilExpiry })}
      </span>
    );
  }

  return null;
};

/**
 * CustomerTypeBadge - Shows Individual/Corporate badge
 * Used in: BankGuarantees, CreditLines
 */
export const CustomerTypeBadge: React.FC<{ type: string }> = ({ type }) => {
  const { t } = useTranslation();
  const colorMap: Record<string, string> = {
    INDI: 'bg-sky-100 text-sky-700 dark:bg-slate-700 dark:text-sky-400',
    CORP: 'bg-primary-100 text-primary-700 dark:bg-slate-700 dark:text-primary-400',
  };

  const labelMap: Record<string, string> = {
    INDI: t('common.individual', 'Individual'),
    CORP: t('common.corporate', 'Corporate'),
  };

  return (
    <span className={clsx(
      'inline-flex items-center px-1.5 py-0.5 rounded text-2xs font-body font-semibold uppercase tracking-wide',
      colorMap[type] || 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-400'
    )}>
      {labelMap[type] || type}
    </span>
  );
};

/**
 * AccountTypeBadge - Shows Agent/Customer/Financier badge with icons
 * Used in: CashDeposits
 */
export type AccountType = 'ACD' | 'CCD' | 'FCD';

export const AccountTypeBadge: React.FC<{ type: AccountType; label?: string }> = ({ type, label }) => {
  const { t } = useTranslation();
  const icons: Record<AccountType, React.ReactNode> = {
    ACD: <Briefcase className="w-3 h-3" />,
    CCD: <User className="w-3 h-3" />,
    FCD: <Building2 className="w-3 h-3" />,
  };

  // Subtle, muted colors to not overwhelm the listing
  const colors: Record<AccountType, string> = {
    ACD: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    CCD: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    FCD: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  };

  const defaultLabels: Record<AccountType, string> = {
    ACD: t('common.agent', 'Agent'),
    CCD: t('common.customer', 'Customer'),
    FCD: t('common.financier', 'Financier'),
  };

  return (
    <span className={clsx(
      'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-2xs font-body font-medium',
      colors[type]
    )}>
      {icons[type]}
      {label || defaultLabels[type]}
    </span>
  );
};

/**
 * Map finance instrument status to StatusBadge status prop
 * Used across all Finance listing pages
 */
export const getFinanceStatus = (status?: string): string => {
  if (!status) return 'draft';

  const statusMap: Record<string, string> = {
    // Active statuses
    'ACTV': 'approved',
    'RLSD': 'issued',
    'ACPT': 'approved',
    // Pending/Processing statuses
    'INACTV': 'pending_documents',
    'SUBM': 'pending_documents',
    'DEPS': 'in_progress',
    'PEND': 'pending_documents',
    // Closed/Cancelled statuses
    'CLSD': 'cancelled',
    'CNCL': 'cancelled',
    'REJT': 'rejected',
    'BNCD': 'rejected',
    // Default
    'DRFT': 'draft',
  };

  return statusMap[status.toUpperCase()] || 'draft';
};
