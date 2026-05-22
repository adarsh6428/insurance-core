/**
 * HRKPICards Component (GTL)
 *
 * KPI row with trend indicators for the GTL HR dashboard.
 */
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// Types
// ============================================================================

interface IKPICard {
    key: string
    label: string
    value: string
    trend?: 'up' | 'down' | 'neutral'
    trendValue?: string
    color: string
}

interface IHRKPICardsProps {
    cards: IKPICard[]
}

// ============================================================================
// Component
// ============================================================================

export const HRKPICards: React.FC<IHRKPICardsProps> = ({ cards }) => {
    const { t } = useTranslation()

    return (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {cards.map((card) => (
                <div
                    key={card.key}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800"
                >
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {card.label}
                    </p>
                    <p className={`mt-1 text-xl font-bold ${card.color}`}>
                        {card.value}
                    </p>
                    {card.trend && card.trendValue && (
                        <div className="mt-1.5 flex items-center gap-1">
                            {card.trend === 'up' && (
                                <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                            )}
                            {card.trend === 'down' && (
                                <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
                            )}
                            {card.trend === 'neutral' && (
                                <Minus className="h-3.5 w-3.5 text-slate-400" />
                            )}
                            <span
                                className={
                                    'text-[10px] font-semibold ' +
                                    (card.trend === 'up'
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : card.trend === 'down'
                                          ? 'text-rose-600 dark:text-rose-400'
                                          : 'text-slate-500 dark:text-slate-400')
                                }
                            >
                                {card.trendValue}
                            </span>
                        </div>
                    )}
                </div>
            ))}
        </div>
    )
}
