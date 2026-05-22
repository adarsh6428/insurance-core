/**
 * Treaty Detail Sidebar Component
 * Sticky sidebar with treaty summary and quick actions
 */
import { Card } from '@/components/ui'
import type { Treaty } from '@/types/reinsurance'
import {
    Calendar,
    DollarSign,
    Globe,
    Layers,
    TrendingUp,
    Users,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import {
    calculateTotalPremium,
    formatCurrency,
    formatTreatyDate,
} from '../../utils'

interface TreatyDetailSidebarProps {
    treaty: Treaty
}

export function TreatyDetailSidebar({ treaty }: TreatyDetailSidebarProps) {
    const { t } = useTranslation()

    const isProportional = treaty.treatyType === 'proportional'
    const Icon = isProportional ? Layers : TrendingUp
    const { total: totalPremium, currency } = calculateTotalPremium(treaty)

    const categoryLabel = isProportional
        ? t('reinsurance.pages.treaties.proportional', 'Proportional')
        : t('reinsurance.pages.treaties.nonProportional', 'Non-Proportional')

    return (
        <div className="space-y-4">
            {/* Treaty Summary Card */}
            <Card variant="elevated" padding="lg">
                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-4">
                    <Icon
                        className={`w-5 h-5 ${
                            isProportional
                                ? 'text-blue-500'
                                : 'text-purple-500'
                        }`}
                    />
                    {t('reinsurance.pages.treaties.treatySummary', 'Treaty Summary')}
                </h3>

                <div className="space-y-3">
                    {/* Category */}
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                            {t('reinsurance.pages.treaties.category', 'Category')}
                        </span>
                        <span
                            className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                                isProportional
                                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                    : 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                            }`}
                        >
                            {categoryLabel}
                        </span>
                    </div>

                    {/* Financial Year */}
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            {t('reinsurance.pages.treaties.financialYear', 'Financial Year')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {treaty.financialYear}
                        </span>
                    </div>

                    {/* Reinsurers */}
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            {t('reinsurance.pages.treaties.reinsurers', 'Reinsurers')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {treaty.reinsurers.length}
                        </span>
                    </div>

                    {/* Territories */}
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5" />
                            {t('reinsurance.pages.treaties.territories', 'Territories')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {treaty.territoryCoverage.length}
                        </span>
                    </div>
                </div>
            </Card>

            {/* Financial Summary Card */}
            <Card variant="elevated" padding="lg">
                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-4">
                    <DollarSign className="w-5 h-5 text-emerald-500" />
                    {t(
                        'reinsurance.pages.treaties.financialSummary',
                        'Financial Summary'
                    )}
                </h3>

                <div className="space-y-3">
                    {/* Estimated Premium */}
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                            {t(
                                'reinsurance.pages.treaties.estimatedPremium',
                                'Est. Premium'
                            )}
                        </span>
                        <span className="text-base font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                            {formatCurrency(totalPremium, currency)}
                        </span>
                    </div>

                    {/* Departments */}
                    {treaty.estimatedPremiums.length > 0 && (
                        <div className="pt-2">
                            <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                {t(
                                    'reinsurance.pages.treaties.byDepartment',
                                    'By Department'
                                )}
                            </span>
                            <div className="mt-2 space-y-2">
                                {treaty.estimatedPremiums.map((ep, idx) => (
                                    <div
                                        key={idx}
                                        className="flex items-center justify-between text-sm"
                                    >
                                        <span className="text-slate-600 dark:text-slate-400 truncate">
                                            {ep.departmentName}
                                        </span>
                                        <span className="text-slate-800 dark:text-slate-200 tabular-nums">
                                            {formatCurrency(ep.estimatedPremium, ep.currency)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </Card>

            {/* Duration Card */}
            <Card variant="elevated" padding="lg">
                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-4">
                    <Calendar className="w-5 h-5 text-amber-500" />
                    {t('reinsurance.pages.treaties.duration', 'Duration')}
                </h3>

                <div className="space-y-3">
                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                            {t('reinsurance.pages.treaties.effectiveFrom', 'From')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {formatTreatyDate(treaty.duration.effectiveFrom)}
                        </span>
                    </div>

                    <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                            {t('reinsurance.pages.treaties.effectiveTo', 'To')}
                        </span>
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {formatTreatyDate(treaty.duration.effectiveTo)}
                        </span>
                    </div>

                    <div className="flex items-center justify-between py-2">
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                            {t('reinsurance.pages.treaties.autoRenewal', 'Auto Renewal')}
                        </span>
                        <span
                            className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                                treaty.duration.automaticRenewal
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                            }`}
                        >
                            {treaty.duration.automaticRenewal
                                ? t('common.yes', 'Yes')
                                : t('common.no', 'No')}
                        </span>
                    </div>
                </div>
            </Card>
        </div>
    )
}
