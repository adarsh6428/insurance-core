/**
 * WorkspaceList - List container with loading and empty states
 */
import { Inbox, Loader2 } from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';
import { clsx } from 'clsx';
import type { WorkspaceListProps, WorkspaceItem } from './types';

export function WorkspaceList<T extends WorkspaceItem>({
  items,
  isLoading,
  renderItem,
  emptyState,
  className,
}: WorkspaceListProps<T>) {
  const { t } = useTranslation();

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
      </div>
    );
  }

  // Empty state
  if (items.length === 0) {
    const icon = emptyState?.icon || <Inbox className="w-12 h-12" />;
    const title = emptyState?.title || t('common.noItemsFound', 'No items found');
    const message = emptyState?.message;

    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="text-gray-300 dark:text-gray-600 mb-4">
          {icon}
        </div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">
          {title}
        </h3>
        {message && (
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md">
            {message}
          </p>
        )}
      </div>
    );
  }

  // List items
  return (
    <div className={clsx('divide-y divide-gray-100 dark:divide-slate-700', className)}>
      {items.map((item, index) => renderItem(item, index))}
    </div>
  );
}
