import { memo } from 'react'
import { clsx } from 'clsx'
import { Inbox } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import type { ITableEmptyStateProps } from './types/TableEmptyState.types'

// ============================================================================
// TableEmptyState
// ============================================================================

/**
 * Renders the empty state of the DraggableTable:
 * toolbar + an empty-state box with icon and message.
 */
export const TableEmptyState: React.FC<ITableEmptyStateProps> = memo(
    ({ toolbar, className, emptyMessage, emptyIcon }) => {
        const { t } = useTranslation()

        return (
            <div>
                {toolbar}
                <div
                    className={clsx(
                        'overflow-hidden rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-xs p-12 text-center',
                        className
                    )}
                >
                    <div className="flex justify-center mb-3">
                        {emptyIcon || (
                            <Inbox className="w-12 h-12 text-slate-300 dark:text-slate-600" />
                        )}
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        {emptyMessage ||
                            t('common.noResults', 'No results found')}
                    </p>
                </div>
            </div>
        )
    }
)
TableEmptyState.displayName = 'TableEmptyState'
