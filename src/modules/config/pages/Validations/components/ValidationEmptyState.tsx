import { useTranslation } from '@/context/LanguageContext'

import type { ValidationEmptyStateProps } from '../../../types'

export function ValidationEmptyState({
    icon: Icon,
    messageKey,
    messageDefault,
}: ValidationEmptyStateProps) {
    const { t } = useTranslation()

    return (
        <div className="text-center py-10 sm:py-16">
            <Icon className="w-10 h-10 sm:w-12 sm:h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500 dark:text-slate-400 text-sm">
                {t(messageKey, messageDefault)}
            </p>
        </div>
    )
}
