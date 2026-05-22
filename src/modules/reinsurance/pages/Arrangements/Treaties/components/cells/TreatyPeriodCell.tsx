/**
 * Table cell for treaty effective and underwriting period
 */
import type { Treaty } from '@/types/reinsurance'
import { Calendar } from 'lucide-react'
import { formatTreatyDate } from '../../utils'

interface TreatyPeriodCellProps {
    treaty: Treaty
}

export function TreatyPeriodCell({ treaty }: TreatyPeriodCellProps) {
    const fromDate = treaty.duration?.effectiveFrom || treaty.effectiveFrom
    const toDate = treaty.duration?.effectiveTo || treaty.effectiveTo
    if (!fromDate) {
        return <div className="text-sm text-gray-400 dark:text-gray-500">-</div>
    }

    return (
        <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500 shrink-0" />
            <div className="text-sm">
                <div className="text-gray-900 dark:text-white">
                    {formatTreatyDate(fromDate)}
                </div>
                <div className="text-gray-500 dark:text-gray-400">
                    to {toDate ? formatTreatyDate(toDate) : ''}
                </div>
            </div>
        </div>
    )
}
