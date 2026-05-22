/**
 * Table cell for program code
 */
import type { ReinsuranceProgram } from '@/types/reinsurance'

interface ProgramCodeCellProps {
    program: ReinsuranceProgram
}

export function ProgramCodeCell({ program }: ProgramCodeCellProps) {
    return (
        <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
            {program.programCode}
        </span>
    )
}
