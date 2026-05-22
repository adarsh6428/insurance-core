import {
    ArrowLeft,
    User,
    Users,
    Layers,
    MessageSquare,
    Eye,
    Shield,
} from 'lucide-react'
import React from 'react'

import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

// =============================================================================
// Types
// =============================================================================

interface IUWReviewHeaderProps {
    quotationGroupId: string
    status: string
    proposerName: string
    totalLives: number
    totalSA: number
    sublob: string
    onBack: () => void
    onOpenComments: () => void
    onOpenViewQuote: () => void
}

// =============================================================================
// Constants
// =============================================================================

const STATUS_VARIANT: Record<string, 'warning' | 'success' | 'danger'> = {
    'UW-PENDING': 'warning',
    APPROVED: 'success',
    REJECTED: 'danger',
}

// =============================================================================
// Component
// =============================================================================

export const UWReviewHeader: React.FC<IUWReviewHeaderProps> = ({
    quotationGroupId,
    status,
    proposerName,
    totalLives,
    totalSA,
    sublob,
    onBack,
    onOpenComments,
    onOpenViewQuote,
}) => {
    const { t } = useTranslation()

    return (
        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)] mb-6">
            {/* Gradient accent bar */}
            <div className="h-1 bg-gradient-to-r from-primary-400 via-secondary-400 to-primary-500" />

            {/* Dot pattern decoration */}
            <div className="absolute top-2 right-4 grid grid-cols-4 gap-1.5 opacity-[0.04] dark:opacity-[0.06] pointer-events-none">
                {Array.from({ length: 16 }).map((_, i) => (
                    <div
                        key={`dot-${i}`}
                        className="w-1.5 h-1.5 rounded-full bg-slate-900 dark:bg-white"
                    />
                ))}
            </div>

            {/* Decorative orb */}
            <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-gradient-to-br from-primary-400/10 to-secondary-400/10 dark:from-primary-400/5 dark:to-secondary-400/5 blur-2xl pointer-events-none" />

            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6">
                <div className="flex items-center gap-4">
                    <IconButton
                        variant="ghost"
                        icon={<ArrowLeft />}
                        onClick={onBack}
                        aria-label={t('common.back', 'Back')}
                    />
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-3">
                            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight font-display">
                                {quotationGroupId}
                            </h1>
                            <Badge
                                variant={STATUS_VARIANT[status] ?? 'default'}
                                dot
                                pulse={status === 'UW-PENDING'}
                                size="md"
                            >
                                {status}
                            </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5" />
                                {proposerName}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <Users className="w-3.5 h-3.5" />
                                {totalLives} {t('gtl.uw.lives', 'Lives')}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <Shield className="w-3.5 h-3.5" />
                                {t('gtl.uw.totalSA', 'SA')}:{' '}
                                {formatCurrency(totalSA)}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <Layers className="w-3.5 h-3.5" />
                                {sublob}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        icon={<MessageSquare />}
                        onClick={onOpenComments}
                    >
                        {t('gtl.uw.comments', 'Comments')}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        icon={<Eye />}
                        onClick={onOpenViewQuote}
                    >
                        {t('gtl.uw.viewQuote', 'View Quote')}
                    </Button>
                </div>
            </div>
        </div>
    )
}
