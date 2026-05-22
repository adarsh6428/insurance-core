import { Users } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { SectionCard } from '@/components/ui/SectionCard'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import { GTL_OCCUPATION_CLASS_LABELS } from '../constants/gtl'
import type {
    IGTLUWDemographyRow,
    GTLEditDrawerType,
} from '../types/gtlUW.types'

// =============================================================================
// Types
// =============================================================================

interface IUWDemographySubTabProps {
    demography: IGTLUWDemographyRow[]
    totalLives: number
    onOpenEditDrawer: (type: GTLEditDrawerType) => void
}

// =============================================================================
// Component
// =============================================================================

export const UWDemographySubTab: React.FC<IUWDemographySubTabProps> = ({
    demography,
    totalLives,
    onOpenEditDrawer,
}) => {
    const { t } = useTranslation()

    const hasOccupationClass = demography.some((d) => !!d.occupationClass)

    if (demography.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500">
                <p className="text-sm">
                    {t('gtl.uw.noDemography', 'No demography data available')}
                </p>
            </div>
        )
    }

    return (
        <SectionCard
            icon={Users}
            title={t('gtl.uw.demographyTitle', 'Demography')}
            subtitle={`${totalLives} total lives`}
            headerAction={
                <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => onOpenEditDrawer('demography')}
                >
                    {t('common.edit', 'Edit')}
                </Button>
            }
        >
            <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-primary-600 to-primary-700 dark:from-primary-600 dark:to-primary-700">
                            <th className="px-4 py-3">Age Band</th>
                            <th className="px-4 py-3 text-right">
                                Sum Assured
                            </th>
                            {hasOccupationClass && (
                                <th className="px-4 py-3">Occupation Class</th>
                            )}
                            <th className="px-4 py-3 text-right">Count</th>
                        </tr>
                    </thead>
                    <tbody>
                        {demography.map((row, idx) => (
                            <tr
                                key={`${row.fromAge}-${row.toAge}-${row.sumAssured}-${idx}`}
                                className="border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition-colors"
                            >
                                <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                                    {row.fromAge} \u2013 {row.toAge} yrs
                                </td>
                                <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-400">
                                    {formatCurrency(row.sumAssured)}
                                </td>
                                {hasOccupationClass && (
                                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400 text-xs">
                                        {row.occupationClass
                                            ? (GTL_OCCUPATION_CLASS_LABELS[
                                                  row.occupationClass
                                              ] ?? row.occupationClass)
                                            : '\u2014'}
                                    </td>
                                )}
                                <td className="px-4 py-2.5 text-right font-semibold text-slate-800 dark:text-slate-200">
                                    {row.count}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10 font-bold text-slate-800 dark:text-slate-100">
                            <td className="px-4 py-3">Total</td>
                            <td className="px-4 py-3" />
                            {hasOccupationClass && <td className="px-4 py-3" />}
                            <td className="px-4 py-3 text-right text-primary-700 dark:text-primary-400">
                                {totalLives}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </SectionCard>
    )
}
