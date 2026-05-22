/**
 * Table cell for treaty type - plain text type name from Treaty Type Master
 */
import type { Treaty } from '@/types/reinsurance'
import type { TreatyTypeMaster } from '@/types/reinsurance/masters.types'

interface TreatyTypeCellProps {
    treaty: Treaty
    treatyTypeMasters?: TreatyTypeMaster[]
}

export function TreatyTypeCell({ treaty, treatyTypeMasters = [] }: TreatyTypeCellProps) {
    // Get the treaty type code from proportional or non-proportional type
    const treatyTypeCode = treaty.proportionalType || treaty.nonProportionalType || ''

    // Look up the treaty type name from masters
    const treatyType = treatyTypeMasters.find((tt) => {
        const masterCode = tt.treatytypecode.toLowerCase().replace(/_/g, '')
        const typeCode = treatyTypeCode.toLowerCase().replace(/_/g, '')
        return masterCode === typeCode || tt.treatytypecode === treatyTypeCode.toUpperCase()
    })

    const displayName = treatyType?.treatytypename ||
        treatyTypeCode.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

    return (
        <div className="text-sm text-gray-900 dark:text-white">
            {displayName}
        </div>
    )
}
