/**
 * Table cell for program description
 */
import type { ReinsuranceProgram } from '@/types/reinsurance'

interface DescriptionCellProps {
    program: ReinsuranceProgram
}

export function DescriptionCell({ program }: DescriptionCellProps) {
    return (
        <span className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
            {program.description || '-'}
        </span>
    )
}
