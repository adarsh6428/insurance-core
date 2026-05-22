import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { PATHS } from '@/routes/paths'

import type { RateTableConfig } from '../../../types'
import RateTableList from '../../RateTable/RateTableList'

export function UWRateTable() {
    const navigate = useNavigate()

    const handleViewOverride = useCallback(
        (item: RateTableConfig) => {
            const params = new URLSearchParams({
                ratetablename: item.ratetablename,
            })
            navigate(
                `${PATHS.CONFIG.UW_RATES_ACCOUNT_VERIFICATION}?${params.toString()}`,
                {
                    state: {
                        ratetabletypeuid: String(item.ratetabletypeuid),
                        ratetabledetailuid: String(item.ratetabledetailuid),
                    },
                }
            )
        },
        [navigate]
    )

    return (
        <div className="space-y-5">
            <RateTableList
                hideHeaderActions={true}
                editableby="UW"
                onViewOverride={handleViewOverride}
            />
        </div>
    )
}
