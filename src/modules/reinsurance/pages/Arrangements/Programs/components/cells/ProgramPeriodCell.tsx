/**
 * Table cell for program period dates
 */
import type { ReinsuranceProgram } from '@/types/reinsurance'
import { Calendar } from 'lucide-react'

interface ProgramPeriodCellProps {
    program: ReinsuranceProgram
}

function formatDate(dateString: string | undefined): string {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

export function ProgramPeriodCell({ program }: ProgramPeriodCellProps) {
    if (!program.programPeriod) {
        return <div className="text-sm text-gray-500">-</div>
    }

    return (
        <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
            <div className="text-sm">
                <div className="text-gray-900 dark:text-white">
                    {formatDate(program.programPeriod.effectiveFrom)}
                </div>
                <div className="text-gray-500 dark:text-gray-400">
                    to {formatDate(program.programPeriod.effectiveTo)}
                </div>
            </div>
        </div>
    )
}
