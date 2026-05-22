/**
 * Table cell for cession patterns count
 */
import { useTranslation } from '@/context/LanguageContext'
import type { ReinsuranceProgram } from '@/types/reinsurance'
import { GitBranch } from 'lucide-react'

interface CessionPatternsCellProps {
    program: ReinsuranceProgram
}

export function CessionPatternsCell({ program }: CessionPatternsCellProps) {
    const { t } = useTranslation()

    return (
        <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-cyan-500" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">
                {t(
                    'reinsurance.pages.programs.patternCount',
                    '{{count}} pattern(s)',
                    { count: program.cessionPatterns.length }
                )}
            </span>
        </div>
    )
}
