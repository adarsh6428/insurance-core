/**
 * PT/PPT Master Hooks
 * Fetches config list, filters for ptpptmaster, then fetches table data
 */

import { useQuery } from '@tanstack/react-query'
import { getSelectedConfig } from '@/utils/apiClient'

import { ptPptMasterService } from '../../services/ProductGenericSetup/ptPptMasterService'
import { CACHE_TIMES } from '@/lib/queryClient'

/**
 * Hook to fetch PT/PPT config list (filtered by validationratetype = 'ptpptmaster')
 */
export function usePtPptConfigList(enabled = true) {
    const {
        productid,
        riderid,
        lob,
        sublob,
        transactioncode,
        calcstep,
        prodtype,
        companycode,
        versionid,
    } = getSelectedConfig()

    const params = {
        productid: Number(productid) || null,
        riderid: Number(riderid) || null,
        lob: lob || null,
        sublob: sublob || null,
        transactioncode: transactioncode || null,
        calcstep: calcstep || null,
        prodtype: prodtype || null,
        companycode: companycode || '',
        versionid: versionid || null,
        fieldsToMatch: null,
    }

    return useQuery({
        queryKey: ['config', 'ptPptMaster', 'configList', params],
        queryFn: () => ptPptMasterService.getConfigList(params),
        enabled,
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to fetch PT/PPT table data based on config list response
 * Only enabled when a valid ratetabletypeuid is provided
 */
export function usePtPptTableData(
    ratetabletypeuid: string | number | null,
    ratetabledetailuid?: string | number | null,
    enabled = true
) {
    return useQuery({
        queryKey: [
            'config',
            'ptPptMaster',
            'tableData',
            ratetabletypeuid,
            ratetabledetailuid,
        ],
        queryFn: () =>
            ptPptMasterService.getTableData(
                ratetabletypeuid!,
                ratetabledetailuid
            ),
        enabled: enabled && !!ratetabletypeuid,
        ...CACHE_TIMES.STANDARD,
    })
}
