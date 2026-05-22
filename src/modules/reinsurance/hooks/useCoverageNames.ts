/**
 * useCoverageNames
 * Fetches coverage names for a given policyid by:
 * 1. Getting productid from GetRIPolicyDetail
 * 2. Getting coverage names from GetProductCoverageMap
 *
 * Returns a getCoverageName(code) lookup function.
 */
import { useQuery } from '@tanstack/react-query'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { CACHE_TIMES } from '@/lib/queryClient'

export function useCoverageNames(policyid: string | null | undefined) {
    // Step 1: Fetch policy detail to get productid + lob/sublob
    const { data: policyDetail } = useQuery({
        queryKey: ['reinsurance', 'policyDetail', policyid],
        queryFn: async () => {
            const res = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_RI_POLICY_DETAIL,
                { policyid }
            )
            const rows = res.data?.statusCode === 200 ? res.data.response : []
            if (!Array.isArray(rows) || rows.length === 0) return null

            const row = rows[0]
            // Parse LOB/SUBLOB from policyinputjson
            let lob = ''
            let sublob = ''
            try {
                const inputJson =
                    typeof row.policyinputjson === 'string'
                        ? JSON.parse(row.policyinputjson)
                        : row.policyinputjson
                lob = inputJson?.LOB ?? ''
                sublob = inputJson?.SUBLOB ?? ''
            } catch {
                // ignore parse errors
            }

            return { ...row, lob, sublob }
        },
        enabled: !!policyid,
        ...CACHE_TIMES.LONG,
    })

    // Step 2: Fetch coverage names using productid + lob/sublob
    const { data: coverageNameMap } = useQuery({
        queryKey: ['reinsurance', 'coverageNames', policyDetail?.productid],
        queryFn: async () => {
            const { companycode, regcode } = getSelectedConfig()
            const res = await apiClient.post(
                API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_PRODUCT_MAP,
                {
                    productid: Number(policyDetail!.productid),
                    companycode,
                    regcode,
                    riderid: '0',
                    transactioncode: 'ISSU',
                    calcstep: 'NBQUOTE',
                    prodtype: 'PRODUCT',
                    lob: policyDetail!.lob,
                    sublob: policyDetail!.sublob,
                }
            )
            const map = new Map<string, string>()
            if (res.data?.statusCode === 200 && res.data?.response) {
                const items = Array.isArray(res.data.response)
                    ? res.data.response
                    : [res.data.response]
                items.forEach(
                    (item: {
                        coveragecode?: string
                        coveragename?: string
                    }) => {
                        if (item.coveragecode) {
                            map.set(
                                item.coveragecode.toUpperCase(),
                                item.coveragename ?? item.coveragecode
                            )
                        }
                    }
                )
            }
            return map
        },
        enabled: !!policyDetail?.productid,
        ...CACHE_TIMES.LONG,
    })

    const getCoverageName = (code: string | null): string => {
        if (!code) return '—'
        const name = coverageNameMap?.get(code.toUpperCase())
        if (name && name.toUpperCase() !== code.toUpperCase()) {
            return `${name} (${code})`
        }
        return code
    }

    /** Returns { name, code } separately for two-line display */
    const getCoverageNameAndCode = (
        code: string | null
    ): { name: string; code: string } => {
        if (!code) return { name: '—', code: '' }
        const name = coverageNameMap?.get(code.toUpperCase())
        return {
            name:
                name && name.toUpperCase() !== code.toUpperCase() ? name : code,
            code: name && name.toUpperCase() !== code.toUpperCase() ? code : '',
        }
    }

    return { getCoverageName, getCoverageNameAndCode, coverageNameMap }
}
