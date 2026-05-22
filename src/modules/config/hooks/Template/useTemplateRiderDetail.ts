import { useMemo, useState, useCallback, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient } from '@/utils'

import { STATIC_FIELDS_TO_MATCH } from '../../constants'
import type {
    IRiderDetailNavigationState,
    IGetProductKeywordPayload,
    IRiderKeywordItem,
} from '../../types/Template/riderDetail.types'

export const useTemplateRiderDetail = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()

    // ============ NAVIGATION STATE ============
    const navState = location?.state as IRiderDetailNavigationState | null
    const templateId = navState?.templateId ?? ''
    const templateName = navState?.templateName ?? ''
    const productId = navState?.productId ?? 0
    const productName = navState?.productName ?? ''
    const riderId = navState?.riderId ?? 0
    const riderName = navState?.riderName ?? ''
    const lob = navState?.lob ?? ''
    const sublob = navState?.sublob ?? ''
    const companycode = navState?.companycode ?? ''

    // ============ STATE ============
    const [keywords, setKeywords] = useState<IRiderKeywordItem[]>([])
    const [isLoading, setIsLoading] = useState(false)

    // ============ FETCH DATA ============
    const fetchKeywords = useCallback(async () => {
        if (!riderId || !companycode || !lob || !sublob) return
        setIsLoading(true)
        try {
            const payload: IGetProductKeywordPayload = {
                productid: null,
                riderid: riderId,
                keywordgroupid: [],
                lob,
                sublob,
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
                fieldsToMatch: STATIC_FIELDS_TO_MATCH,
                prodtype: 'RIDER',
                companycode,
                versionid: null,
            }

            const res = await apiClient.post<{
                response: IRiderKeywordItem[]
            }>(API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_LIST, payload)

            setKeywords(
                Array.isArray(res?.data?.response) ? res.data.response : []
            )
        } catch {
            toast.error(
                t(
                    'config.template.riderDetail.loadError',
                    'Failed to load rider keywords'
                )
            )
            setKeywords([])
        } finally {
            setIsLoading(false)
        }
    }, [riderId, companycode, lob, sublob, t])

    useEffect(() => {
        fetchKeywords()
    }, [fetchKeywords])

    // ============ SEARCH ============
    const searchKeys = useMemo<string[]>(
        () => ['keywordcaption', 'keyword', 'keywordtype'],
        []
    )

    // ============ NAVIGATION ============
    const handleBack = useCallback(() => navigate(-1), [navigate])

    return {
        t,
        templateId,
        templateName,
        productId,
        productName,
        riderId,
        riderName,
        companycode,
        keywords,
        isLoading,
        searchKeys,
        handleBack,
        refetch: fetchKeywords,
    }
}
