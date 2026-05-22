/**
 * HRStatCards Component (GTL)
 *
 * Simple stat cards grid for the HR dashboard.
 */
import React from 'react'

// ============================================================================
// Types
// ============================================================================

interface IStatCard {
    key: string
    label: string
    value: string
    icon: React.ReactNode
    bgColor: string
    darkBgColor: string
}

interface IHRStatCardsProps {
    cards: IStatCard[]
}

// ============================================================================
// Component
// ============================================================================

export const HRStatCards: React.FC<IHRStatCardsProps> = ({ cards }) => {
    return (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {cards.map((card) => (
                <div
                    key={card.key}
                    className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800"
                >
                    <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.bgColor} ${card.darkBgColor}`}
                    >
                        {card.icon}
                    </div>
                    <div>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {card.label}
                        </p>
                        <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                            {card.value}
                        </p>
                    </div>
                </div>
            ))}
        </div>
    )
}
