/**
 * Hook to fetch reinsurers mapped to a specific treaty
 */
import { treatyService } from '@/services/reinsurance'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { useCallback, useEffect, useState } from 'react'

export interface ReinsurerOption {
    value: string
    label: string
}

export function useReinsurersByTreaty(treatyCode: string | null) {
    const [reinsurers, setReinsurers] = useState<ReinsurerOption[]>([])
    const [isLoading, setIsLoading] = useState(false)

    const loadReinsurers = useCallback(async () => {
        if (!treatyCode) {
            setReinsurers([])
            return
        }

        setIsLoading(true)
        try {
            const { companycode, regcode } = getSelectedConfig()

            // Step 1: Get reinsurer distribution for this treaty
            const distributionResponse = await treatyService.getReinsurerDistribution({
                treatycode: treatyCode
            })

            if (!distributionResponse || !distributionResponse.data || distributionResponse.data.length === 0) {
                setReinsurers([])
                return
            }

            // Step 2: Get reinsurer master to get names
            const masterResponse = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_REINSURER_MASTER,
                { companycode, regcode }
            )

            if (masterResponse.data?.statusCode === 200 && masterResponse.data?.response) {
                const reinsurerMasterList = masterResponse.data.response || []

                // Step 3: Match distribution with master data to get names
                const options = distributionResponse.data.map((dist: any) => {
                    const master = reinsurerMasterList.find((m: any) =>
                        m.reinsurercode === dist.reinsurercode
                    )
                    return {
                        value: dist.reinsurercode,
                        label: master?.reinsurername || dist.reinsurercode,
                    }
                })
                setReinsurers(options)
            } else {
                setReinsurers([])
            }
        } catch (error) {
            console.error('Failed to load reinsurers for treaty:', error)
            setReinsurers([])
        } finally {
            setIsLoading(false)
        }
    }, [treatyCode])

    useEffect(() => {
        loadReinsurers()
    }, [loadReinsurers])

    return {
        reinsurers,
        isLoading,
        refresh: loadReinsurers,
    }
}
