/**
 * Table cell for program name with icon
 */
import type { ReinsuranceProgram } from '@/types/reinsurance'
import { FolderKanban } from 'lucide-react'

interface ProgramNameCellProps {
    program: ReinsuranceProgram
}

export function ProgramNameCell({ program }: ProgramNameCellProps) {
    return (
        <div className="flex items-start gap-3">
            <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg shrink-0">
                <FolderKanban className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
                <div className="font-medium text-gray-900 dark:text-white">
                    {program.programName}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                    FY: {program.financialYear}
                </div>
            </div>
        </div>
    )
}
