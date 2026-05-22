/**
 * DataQualityDashboard — Dual-panel DQ: Member Data + Claims Data.
 *
 * Full view for UW Review tab. Grid on desktop, stacked on mobile.
 */
import React from 'react'
import type { IDQKeywordInfo } from '../../services/ghiDataQualityService'
import { DataQualityPanel } from './DataQualityPanel'

interface DataQualityDashboardProps {
    memberData: Record<string, string | number>[]
    memberKeywords: IDQKeywordInfo[]
    claimsData: Record<string, string | number>[]
    claimsKeywords: IDQKeywordInfo[]
}

export const DataQualityDashboard: React.FC<DataQualityDashboardProps> = ({
    memberData,
    memberKeywords,
    claimsData,
    claimsKeywords,
}) => {
    const hasMember = memberData.length > 0
    const hasClaims = claimsData.length > 0

    if (!hasMember && !hasClaims) {
        return (
            <div className="text-center py-12 text-sm text-gray-500 dark:text-gray-400">
                No member or claims data uploaded yet. Upload data to see
                quality metrics.
            </div>
        )
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
                {hasMember ? (
                    <DataQualityPanel
                        title="Member Data Quality"
                        data={memberData}
                        keywords={memberKeywords}
                    />
                ) : (
                    <div className="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center text-sm text-gray-500 dark:text-gray-400">
                        No member data available. Upload member data to see
                        quality metrics.
                    </div>
                )}
            </div>
            <div>
                {hasClaims ? (
                    <DataQualityPanel
                        title="Claims Data Quality"
                        data={claimsData}
                        keywords={claimsKeywords}
                    />
                ) : (
                    <div className="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center text-sm text-gray-500 dark:text-gray-400">
                        No claims data available. Upload claims data to see
                        quality metrics.
                    </div>
                )}
            </div>
        </div>
    )
}
