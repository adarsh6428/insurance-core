/**
 * Table cell for XL arrangements count
 */
import { useTranslation } from '@/context/LanguageContext'
import type { ReinsuranceProgram } from '@/types/reinsurance'
import { Layers } from 'lucide-react'

interface XlArrangementsCellProps {
    program: ReinsuranceProgram
}

export function XlArrangementsCell({ program }: XlArrangementsCellProps) {
    const { t } = useTranslation()

    return (
        <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-purple-500" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">
                {t(
                    'reinsurance.pages.programs.arrangementCount',
                    '{{count}} arrangement(s)',
                    { count: program.xlArrangements.length }
                )}
            </span>
        </div>
    )
}
