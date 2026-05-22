/**
 * Shared Listing UI Components
 * Consolidated from Finance listing pages to avoid duplication
 */
import React from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { clsx } from 'clsx';

/**
 * RefreshingOverlay - Shows loading overlay during refresh
 * Used in all listing pages when isRefreshing is true
 */
export const RefreshingOverlay: React.FC<{ show: boolean }> = ({ show }) => {
  const { t } = useTranslation();

  if (!show) return null;

  return (
    <div className="absolute inset-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-[1px] z-10 flex items-center justify-center pointer-events-none">
      <div className="flex items-center gap-3 px-4 py-2 bg-white dark:bg-slate-800 rounded-full shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="w-4 h-4 rounded-full border-2 border-primary-200 dark:border-primary-800 border-t-primary-600 dark:border-t-primary-400 animate-spin" />
        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {t('common.refreshing', 'Refreshing...')}
        </span>
      </div>
    </div>
  );
};

/**
 * ListingLoadingState - Shows centered spinner during initial load
 * Used in all listing pages when loading is true
 */
export const ListingLoadingState: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation();

  return (
    <div className={clsx(
      'flex flex-col items-center justify-center py-12 gap-4 animate-fade-in',
      className
    )}>
      <div className="relative">
        <div className="absolute inset-0 bg-primary-500-20 rounded-full blur-xl animate-pulse pointer-events-none" />
        <div className="relative w-10 h-10 rounded-full border-3 border-primary-200 dark:border-primary-800 border-t-primary-600 dark:border-t-primary-400 animate-spin" />
      </div>
      <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
        {t('common.loading', 'Loading...')}
      </p>
    </div>
  );
};
