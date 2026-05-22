/**
 * JsonPanel
 * Displays JSON content in a read-only code editor with copy functionality.
 */

import { clsx } from 'clsx'
import { CopyButton } from '@/components/ui/CopyButton'
import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// Types
// ============================================================================

interface JsonPanelProps {
    title: string
    json: string
    className?: string
}

// ============================================================================
// Component
// ============================================================================

export function JsonPanel({ title, json, className }: JsonPanelProps) {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'flex flex-col border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden',
                className
            )}
        >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    {title}
                </span>
                {json ? (
                    <CopyButton
                        text={json}
                        size="md"
                        title={t('common.copy', 'Copy')}
                    />
                ) : null}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto bg-slate-900 dark:bg-slate-950">
                {json ? (
                    <pre className="p-4 text-xs font-mono text-emerald-400 whitespace-pre-wrap wrap-break-word leading-relaxed">
                        {json}
                    </pre>
                ) : (
                    <div className="flex items-center justify-center h-full min-h-50 text-slate-500 text-sm">
                        {t(
                            'config.testing.noDataToDisplay',
                            'No data to display'
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}
