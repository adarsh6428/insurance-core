import React, { useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Card } from '@/components/ui/Card'
import { formatCurrency } from '@/constants/currency'

interface LimitVisualizationProps {
    totalLimit: number
    balanceAmount: number
    className?: string
}

export const LimitVisualization: React.FC<LimitVisualizationProps> = ({
    totalLimit,
    balanceAmount,
    className = '',
}) => {
    const { t } = useTranslation()

    const metrics = useMemo(() => {
        const total = totalLimit || 0
        const balance = balanceAmount || 0

        const balancePercent = total > 0 ? (balance / total) * 100 : 0

        return {
            total,
            balance,
            balancePercent,
        }
    }, [totalLimit, balanceAmount])

    return (
        <div className={`${className}`}>
            {/* Limit Breakdown */}
            <Card className="w-full">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">
                    {t('finance.limits.breakdown')}
                </h3>
                <div className="space-y-4">
                    {/* Total Limit */}
                    <div>
                        <div className="flex justify-between text-sm mb-1">
                            <span className="text-slate-600 dark:text-slate-400">
                                {t('finance.limits.total')}
                            </span>
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                                {formatCurrency(metrics.total)}
                            </span>
                        </div>
                        <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: '100%' }}
                            />
                        </div>
                    </div>

                    {/* Balance */}
                    <div>
                        <div className="flex justify-between text-sm mb-2">
                            <span className="text-slate-600 dark:text-slate-400 font-medium">
                                {t('finance.limits.balance')}
                            </span>
                            <span className="font-semibold text-primary-600 dark:text-primary-400 text-base">
                                {formatCurrency(metrics.balance)}
                            </span>
                        </div>
                        <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700">
                            <div
                                className="h-full bg-linear-to-r from-primary-500 to-primary-400 rounded-full transition-all duration-700 ease-out shadow-[0_0_10px_rgba(59,130,246,0.5)] dark:shadow-[0_0_10px_rgba(59,130,246,0.3)]"
                                style={{ width: `${metrics.balancePercent}%` }}
                            />
                        </div>
                        <div className="flex justify-end mt-1">
                            <span className="text-2xs font-bold text-primary-500 dark:text-primary-400 uppercase tracking-wider">
                                {Math.round(metrics.balancePercent)}%{' '}
                                {t('finance.limits.available')}
                            </span>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    )
}
