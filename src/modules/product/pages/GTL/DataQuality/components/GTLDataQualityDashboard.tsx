/**
 * GTLDataQualityDashboard — Dual-panel DQ: Member Data + Claims Data.
 *
 * Full view for UW Review tab. Grid on desktop, stacked on mobile.
 */
import React from 'react'

import type { IDQKeywordInfo } from '../../services/gtlDataQualityService'

import { GTLDataQualityPanel } from './GTLDataQualityPanel'

interface GTLDataQualityDashboardProps {
    memberData: Record<string, string | number>[]
    memberKeywords: IDQKeywordInfo[]
    claimsData: Record<string, string | number>[]
    claimsKeywords: IDQKeywordInfo[]
}

export const GTLDataQualityDashboard: React.FC<
    GTLDataQualityDashboardProps
> = ({ memberData, memberKeywords, claimsData, claimsKeywords }) => {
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
                <GTLDataQualityPanel
                    title="Member Data Quality"
                    data={memberData}
                    keywords={memberKeywords}
                />
            </div>
            <div>
                <GTLDataQualityPanel
                    title="Claims Data Quality"
                    data={claimsData}
                    keywords={claimsKeywords}
                />
            </div>
        </div>
    )
}
