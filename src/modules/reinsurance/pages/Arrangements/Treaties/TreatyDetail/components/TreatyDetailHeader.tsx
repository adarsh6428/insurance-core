/**
 * Treaty Detail Header Component
 * Premium header card with back navigation, icon, title, status, and actions
 */
import { useGoBack } from '@/hooks'
import type { Treaty } from '@/types/reinsurance'
import { IconButton } from '@/components/ui/Button'
import { ArrowLeft, Edit2, Layers, RefreshCw, TrendingUp } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigate } from 'react-router-dom'
import { RiStatusBadge } from '../../../../shared'
import { getTreatyTypeLabel } from '../../utils'

interface TreatyDetailHeaderProps {
    treaty: Treaty
    onRefresh: () => void
    isRefreshing?: boolean
}

export function TreatyDetailHeader({
    treaty,
    onRefresh,
    isRefreshing,
}: TreatyDetailHeaderProps) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const goBack = useGoBack('/reinsurance/treaties')

    const isProportional = treaty.treatyType === 'proportional'
    const Icon = isProportional ? Layers : TrendingUp
    const iconBgGradient = isProportional
        ? 'from-blue-500 to-blue-600'
        : 'from-purple-500 to-purple-600'

    const handleEdit = () => {
        navigate(`/reinsurance/treaties/${treaty.id}/edit`)
    }

    return (
        <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
            {/* Top gradient line */}
            <div
                className={`absolute top-0 inset-x-0 h-1 bg-linear-to-r ${
                    isProportional
                        ? 'from-blue-400 via-blue-500 to-blue-600'
                        : 'from-purple-400 via-purple-500 to-purple-600'
                } pointer-events-none`}
            />

            {/* Subtle dot pattern overlay */}
            <div
                className="absolute inset-0 opacity-[0.015] dark:opacity-[0.03] pointer-events-none"
                style={{
                    backgroundImage: `radial-gradient(circle, currentColor 1px, transparent 1px)`,
                    backgroundSize: '24px 24px',
                }}
            />

            {/* Decorative blur effect */}
            <div
                className={`absolute -top-20 -right-20 w-40 h-40 bg-linear-to-br ${
                    isProportional ? 'from-blue-400/10' : 'from-purple-400/10'
                } to-transparent rounded-full blur-2xl pointer-events-none`}
            />

            {/* Content */}
            <div className="relative p-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    {/* Left side: Back button + Icon + Title */}
                    <div className="flex items-start gap-4">
                        {/* Back button */}
                        <button
                            onClick={goBack}
                            className="w-11 h-11 rounded-xl flex items-center justify-center bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors shadow-xs"
                            title={t('common.back', 'Back')}
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>

                        {/* Icon badge */}
                        <div
                            className={`w-14 h-14 rounded-xl flex items-center justify-center bg-linear-to-br ${iconBgGradient} shadow-lg`}
                        >
                            <Icon className="w-7 h-7 text-white" />
                        </div>

                        {/* Title + Details */}
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">
                                    {treaty.treatyName}
                                </h1>
                                <RiStatusBadge status={treaty.status} />
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                                <span className="font-mono bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                                    {treaty.treatyCode}
                                </span>
                                <span>•</span>
                                <span>{getTreatyTypeLabel(treaty)}</span>
                                <span>•</span>
                                <span>{treaty.financialYear}</span>
                            </div>
                        </div>
                    </div>

                    {/* Right side: Action buttons */}
                    <div className="flex items-center gap-2 sm:shrink-0">
                        <IconButton
                            icon={
                                <RefreshCw
                                    className={
                                        isRefreshing ? 'animate-spin' : ''
                                    }
                                />
                            }
                            variant="ghost"
                            size="md"
                            onClick={onRefresh}
                            disabled={isRefreshing}
                            className="border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-50! dark:hover:bg-slate-700!"
                            aria-label={t('common.refresh', 'Refresh')}
                        />
                        <button
                            onClick={handleEdit}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg text-white transition-colors ${
                                isProportional
                                    ? 'bg-blue-600 hover:bg-blue-700'
                                    : 'bg-purple-600 hover:bg-purple-700'
                            }`}
                        >
                            <Edit2 className="w-4 h-4" />
                            {t('common.edit', 'Edit')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
