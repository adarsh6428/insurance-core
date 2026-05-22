/**
 * ListState - Centralized loading/error/empty state handler for lists and tables
 *
 * Consolidates common patterns for data display:
 * - Loading spinner while fetching
 * - Error state with retry option
 * - Empty state with customizable icon/message
 * - Renders children when data is available
 */
import React, { ReactNode } from 'react';
import { clsx } from 'clsx';
import { useTranslation } from '@/context/LanguageContext';
import { RefreshCw, AlertCircle, Inbox } from 'lucide-react';
import { Button } from './Button';

interface ListStateProps {
  /** Whether data is currently loading */
  isLoading?: boolean;
  /** Error message to display (null/undefined = no error) */
  error?: string | null;
  /** Whether the data set is empty */
  isEmpty?: boolean;
  /** Icon to show in empty state */
  emptyIcon?: ReactNode;
  /** Message to show in empty state */
  emptyMessage?: string;
  /** Secondary message for empty state */
  emptyDescription?: string;
  /** Callback for retry button (shown in error state) */
  onRetry?: () => void;
  /** Children to render when data is available */
  children: ReactNode;
  /** Additional class for the container */
  className?: string;
  /** Size variant for the state displays */
  size?: 'sm' | 'md' | 'lg';
}

const sizeConfig = {
  sm: {
    container: 'p-6',
    iconWrapper: 'w-12 h-12 rounded-xl',
    icon: 'w-6 h-6',
    title: 'text-sm',
    description: 'text-xs',
  },
  md: {
    container: 'p-12',
    iconWrapper: 'w-16 h-16 rounded-2xl',
    icon: 'w-8 h-8',
    title: 'text-base',
    description: 'text-sm',
  },
  lg: {
    container: 'p-16',
    iconWrapper: 'w-20 h-20 rounded-2xl',
    icon: 'w-10 h-10',
    title: 'text-lg',
    description: 'text-base',
  },
};

export const ListState: React.FC<ListStateProps> = ({
  isLoading = false,
  error = null,
  isEmpty = false,
  emptyIcon,
  emptyMessage,
  emptyDescription,
  onRetry,
  children,
  className,
  size = 'md',
}) => {
  const { t } = useTranslation();
  const config = sizeConfig[size];

  // Loading state
  if (isLoading) {
    return (
      <div className={clsx(config.container, 'text-center', className)}>
        <div
          className={clsx(
            'inline-flex items-center justify-center',
            config.iconWrapper,
            'bg-gray-100 dark:bg-slate-700 mb-4 animate-pulse'
          )}
        >
          <RefreshCw
            className={clsx(config.icon, 'text-gray-500 dark:text-gray-400 animate-spin')}
          />
        </div>
        <p className={clsx(config.title, 'text-gray-500 dark:text-gray-400 font-medium')}>
          {t('common.loading', 'Loading...')}
        </p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className={clsx(config.container, 'text-center', className)}>
        <div
          className={clsx(
            'inline-flex items-center justify-center',
            config.iconWrapper,
            'bg-rose-100 dark:bg-rose-900/30 mb-4'
          )}
        >
          <AlertCircle className={clsx(config.icon, 'text-rose-500 dark:text-rose-400')} />
        </div>
        <p className={clsx(config.title, 'text-gray-700 dark:text-gray-300 font-medium mb-2')}>
          {error}
        </p>
        <p className={clsx(config.description, 'text-gray-500 dark:text-gray-400 mb-4')}>
          {t('errors.tryAgainLater')}
        </p>
        {onRetry && (
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={onRetry}
          >
            {t('common.retry')}
          </Button>
        )}
      </div>
    );
  }

  // Empty state
  if (isEmpty) {
    return (
      <div className={clsx(config.container, 'text-center', className)}>
        <div
          className={clsx(
            'inline-flex items-center justify-center',
            config.iconWrapper,
            'bg-gray-100 dark:bg-slate-700 mb-4'
          )}
        >
          {emptyIcon ? (
            <span className={clsx(config.icon, 'text-gray-500 dark:text-gray-400 flex items-center justify-center')}>
              {emptyIcon}
            </span>
          ) : (
            <Inbox className={clsx(config.icon, 'text-gray-500 dark:text-gray-400')} />
          )}
        </div>
        <p className={clsx(config.title, 'text-gray-500 dark:text-gray-400 font-medium')}>
          {emptyMessage || t('common.noData')}
        </p>
        {emptyDescription && (
          <p className={clsx(config.description, 'text-gray-500 dark:text-gray-400 mt-1')}>
            {emptyDescription}
          </p>
        )}
      </div>
    );
  }

  // Data available - render children
  return <>{children}</>;
};

ListState.displayName = 'ListState';

export default ListState;
