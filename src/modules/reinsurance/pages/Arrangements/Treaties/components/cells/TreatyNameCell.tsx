/**
 * Table cell for treaty name
 */
import type { Treaty } from '@/types/reinsurance'

interface TreatyNameCellProps {
    treaty: Treaty
}

export function TreatyNameCell({ treaty }: TreatyNameCellProps) {
    return (
        <div>
            <div className="font-medium text-gray-900 dark:text-white">
                {treaty.treatyName}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
                {[treaty.treatyShortName, treaty.financialYear]
                    .filter(Boolean)
                    .join(' • ')}
            </div>
        </div>
    )
}
