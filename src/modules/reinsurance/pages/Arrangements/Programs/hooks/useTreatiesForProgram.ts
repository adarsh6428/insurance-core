/**
 * Hook for fetching treaties list for Program modal
 */
import { API_ENDPOINTS } from '@/constants/api'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import type { TreatySetup } from '@/types/reinsurance/masters.types'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { useQuery } from '@tanstack/react-query'

interface UseTreatiesForProgramReturn {
    treaties: TreatySetup[]
    isLoading: boolean
    error: string | null
    refresh: () => Promise<void>
}

// Special Retention object - represents net retention in cession sequence
const RETENTION_TREATY: TreatySetup = {
    treatyid: 'RETENTION',
    treatycode: 'RETENTION',
    treatyname: 'Net Retention',
    treatyuin: null,
    treatytypecode: 'NETRETENTION',
    businesstype: 'domestic',
    reinsurancetype: 'inward',
    isretrocession: false,
    ratebasis: 'NET',
    fromeffectivedate: '',
    toeffectivedate: '',
    underwritingyear: new Date().getFullYear(),
    accountingyearid: null,
    renewaldate: null,
    currencycode: '',
    reinsurancemethod: 'cutoff',
    noticeperiodforcancellation: null,
    treatylimit: null,
    annualaggregatetreatylimit: null,
    cashcalllimit: null,
    premiumreservepercentage: null,
    premiumreserveholdingperiod: null,
    lossreservepercentage: null,
    lossreserveholdingperiod: null,
    approvalstatus: 'approved',
    approvedby: null,
    approveddate: null,
    versionno: 1,
    parenttreatyid: null,
    remarks: 'Net Retention - Internal calculation',
    sortorder: 0,
    isactive: true,
    regcode: '',
    companycode: '',
    metadata: null,
    addeddate: new Date().toISOString(),
    updateddate: null,
    addedby: 'system',
    updatedby: null,
    isdeleted: false,
};

const EMPTY_TREATIES: TreatySetup[] = []

export function useTreatiesForProgram(): UseTreatiesForProgramReturn {
    const { data: treaties = EMPTY_TREATIES, isLoading, error } = useQuery({
        queryKey: queryKeys.reinsurance.treaties.forProgram(),
        queryFn: async () => {
            const { companycode } = getSelectedConfig()
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_TREATY_SETUP,
                {
                    companycode,
                }
            )

            if (response.data?.statusCode === 200 && response.data?.response) {
                const activeTreaties = response.data.response.filter(
                    (t: TreatySetup) => t.isactive !== false
                )
                return [RETENTION_TREATY, ...activeTreaties]
            }
            return [RETENTION_TREATY]
        },
        ...CACHE_TIMES.STANDARD,
    })

    return {
        treaties,
        isLoading,
        error: error ? 'Failed to load treaties' : null,
        refresh: async () => { /* refetch handled by React Query */ },
    }
}
