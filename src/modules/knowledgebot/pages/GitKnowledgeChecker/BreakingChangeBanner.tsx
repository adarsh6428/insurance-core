import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { AlertTriangle } from 'lucide-react'

interface BreakingChangeBannerProps {
    count: number
    onNavigate: () => void
}

export const BreakingChangeBanner: React.FC<BreakingChangeBannerProps> = ({
    count,
    onNavigate,
}) => {
    const { t } = useTranslation()
    if (count === 0) return null

    return (
        <button
            onClick={onNavigate}
            role="alert"
            aria-label={t(
                'knowledgehub.gitChecker.banner.breakingDetected',
                `${count} Breaking Changes Detected`,
                { count, plural: count > 1 ? 's' : '' }
            )}
            className="w-full flex items-center gap-3 px-4 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-lg text-left hover:bg-red-100 dark:hover:bg-red-950/60 transition-colors mb-4"
        >
            <AlertTriangle
                size={20}
                className="text-red-600 dark:text-red-400 shrink-0"
                aria-hidden="true"
            />
            <div>
                <span className="font-semibold text-red-800 dark:text-red-300">
                    {t(
                        'knowledgehub.gitChecker.banner.breakingDetected',
                        `${count} Breaking Change${count > 1 ? 's' : ''} Detected`,
                        { count, plural: count > 1 ? 's' : '' }
                    )}
                </span>
                <span className="text-red-600 dark:text-red-400 text-sm ml-2">
                    —{' '}
                    {t(
                        'knowledgehub.gitChecker.banner.requiresReview',
                        'Requires Immediate Review'
                    )}
                </span>
            </div>
        </button>
    )
}
