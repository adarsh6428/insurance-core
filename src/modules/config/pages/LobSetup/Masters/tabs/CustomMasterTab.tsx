import { useAuthStore } from '@/store/authStore'

import RateTableList from '../../../RateTable/RateTableList'
import type { MasterTabProps } from '../types'

export function CustomMasterTab({ searchTerm: _searchTerm }: MasterTabProps) {
    const { selectedConfig } = useAuthStore()

    const configApiParams = {
        productid: selectedConfig?.productid ?? null,
        riderid: selectedConfig?.riderid ?? null,
        lob: selectedConfig?.lob || null,
        sublob: selectedConfig?.sublob || null,
        transactioncode: selectedConfig?.transactioncode || null,
        calcstep: selectedConfig?.calcstep || null,
        effectivedate: null,
        prodtype: selectedConfig?.prodtype || null,
        companycode: selectedConfig?.companycode || '',
        versionid: selectedConfig?.versionid || null,
        fieldsToMatch: ['productid', 'riderid', 'calcstep', 'transactioncode'],
        ratetype: 'MASTER',
        fromEffectiveDate: '',
        toEffectiveDate: '',
        skipDateFilter: true,
    }

    return <RateTableList configApiParams={configApiParams} />
}
