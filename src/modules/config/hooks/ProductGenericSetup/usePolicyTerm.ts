import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { CACHE_TIMES } from '@/lib/queryClient'
import { getUser } from '@/store/authStore'
import { getSelectedConfig } from '@/utils/apiClient'
import toast from '@/utils/toast'
import { PolicyTermService } from '../../services/ProductGenericSetup/policyTermService'
import { IMasterData } from '../../types/ProductGenericSetup/types'

const POLICY_TERM_KEYWORD = 'PR_PT'

const policyTermKeys = {
    productKeyword: (productid: string) =>
        ['policyTerm', 'productKeyword', productid] as const,
    masterValues: () =>
        ['policyTerm', 'masterValues', POLICY_TERM_KEYWORD] as const,
    productValues: (productid: string) =>
        ['policyTerm', 'productValues', productid] as const,
}

export const usePolicyTerm = () => {
    const {
        productid,
        transactioncode,
        calcstep,
        companycode,
        lob,
        sublob,
        regcode,
    } = getSelectedConfig()

    const pid = String(productid ?? '')
    const queryClient = useQueryClient()

    const [selections, setSelections] = useState<Record<string, boolean>>({})
    const initializedRef = useRef(false)

    const { data: productKeyword = [], isLoading: isProductKeywordLoading } =
        useQuery({
            queryKey: policyTermKeys.productKeyword(pid),
            queryFn: () =>
                PolicyTermService.getProductKeyword({
                    productid: pid,
                    fieldsToMatch: ['productid'],
                    riderid: null,
                    lob: lob ?? '',
                    transactioncode: transactioncode ?? 'ISSU',
                    calcstep: calcstep ?? 'NBQUOTE',
                    sublob: sublob ?? '',
                    prodtype: 'PRODUCT',
                    companycode: companycode ?? 'DEFAULT',
                    versionid: '1',
                    keywordsection: '',
                    keywordgroupid: [],
                    isdependacy: false,
                    keyword: POLICY_TERM_KEYWORD,
                }),
            select: (response) => {
                if (response?.statusCode !== 200) {
                    toast.error(response?.statusMsg)
                    return []
                }
                return response?.data
            },
            enabled: !!productid,
            ...CACHE_TIMES.STANDARD,
        })

    const { data: masterKeywordValues = [], isLoading: isMasterLoading } =
        useQuery({
            queryKey: policyTermKeys.masterValues(),
            queryFn: () =>
                PolicyTermService.getMasterKeywordValues([POLICY_TERM_KEYWORD]),
            select: (response) => {
                if (response?.statusCode !== 200) {
                    toast.error(response?.statusMsg)
                    return []
                }
                return response?.data
            },
            ...CACHE_TIMES.STANDARD,
        })

    const {
        data: productKeywordValues = [],
        isLoading: isProductValueLoading,
        isSuccess: isProductValueSuccess,
    } = useQuery({
        queryKey: policyTermKeys.productValues(pid),
        queryFn: () =>
            PolicyTermService.getProductKeywordValue({
                productId: Number(productid),
                transactioncode: transactioncode ?? 'ISSU',
                calcstep: calcstep ?? 'NBQUOTE',
                companycode: companycode ?? 'DEFAULT',
                keyword: POLICY_TERM_KEYWORD,
            }),
        select: (response) => {
            if (response?.statusCode !== 200) {
                toast.error(response?.statusMsg)
                return []
            }
            return response?.data
        },
        enabled: !!productid,
        ...CACHE_TIMES.STANDARD,
    })

    // Build product value lookup
    const productMap = useMemo(() => {
        const map: Record<string, (typeof productKeywordValues)[number]> = {}
        productKeywordValues?.forEach((item) => {
            if (item?.keywordvalue) {
                map[item.keywordvalue] = item
            }
        })
        return map
    }, [productKeywordValues])

    // Initialize selections from server data on first load
    useEffect(() => {
        if (initializedRef.current) return
        if (!isProductValueSuccess) return

        const initial: Record<string, boolean> = {}

        masterKeywordValues.forEach((master) => {
            const key = master?.keywordvalue ?? ''
            initial[key] = !!productMap[key]
        })

        initializedRef.current = true
        setSelections(initial)
    }, [isProductValueSuccess, masterKeywordValues, productMap])

    const mergedData = useMemo<IMasterData[]>(() => {
        if (!masterKeywordValues?.length) return []

        return masterKeywordValues.map((master) => {
            const key = master?.keywordvalue ?? ''
            const isSelected =
                key in selections ? selections[key] : !!productMap[key]
            return {
                ...master,
                isSelected,
                keyworddisplay: master?.keyworddisplay ?? '',
                keywordvalue: master?.keywordvalue ?? '',
                keywordvalueId: productMap[key]?.keywordvalueid ?? null,
            }
        })
    }, [masterKeywordValues, productMap, selections])

    const toggleSelection = useCallback((keywordvalue: string) => {
        setSelections((prev) => ({
            ...prev,
            [keywordvalue]: !prev[keywordvalue],
        }))
    }, [])

    const { mutate: savePolicyTerm, isPending: isSaving } = useMutation({
        mutationFn: async () => {
            const user = getUser()
            const addedby = user?.email ?? ''
            const currentLob = lob ?? ''
            const currentSublob = sublob ?? ''
            const currentTransactioncode = transactioncode ?? 'ISSU'
            const currentCalcstep = calcstep ?? 'NBQUOTE'
            const currentCompanycode = companycode ?? 'DEFAULT'
            const currentRegcode = regcode ?? currentCompanycode

            const selectedItems = mergedData.filter((item) => item.isSelected)

            // 1. Upsert keyword values
            await PolicyTermService.upsertProductKeywordValue({
                lob: currentLob,
                sublob: currentSublob,
                productid: productid ?? null,
                transactioncode: currentTransactioncode,
                companycode: currentCompanycode,
                productkeywordvalues: selectedItems.map((item) => ({
                    keyword: POLICY_TERM_KEYWORD,
                    keyworddisplay: item.keyworddisplay,
                    keywordvalue: item.keywordvalue,
                    keywordvalueId: item.keywordvalueId ?? null,
                    isdeleted: false,
                    regcode: currentRegcode,
                    addedby,
                })),
            })

            // 2. Upsert product keyword (skip if keyword already exists)
            if (productKeyword?.length) return

            const today = new Date().toISOString().split('T')[0]
            await PolicyTermService.upsertProductKeyword({
                productid: productid ?? null,
                riderid: null,
                lob: currentLob,
                sublob: currentSublob,
                transactioncode: currentTransactioncode,
                calcstep: currentCalcstep,
                prodtype: 'PRODUCT',
                companycode: currentCompanycode,
                versionid: '1',
                productkeywords: [
                    {
                        keywordid: null,
                        lob: currentLob,
                        sublob: currentSublob,
                        productid: productid ?? null,
                        riderid: null,
                        transactioncode: currentTransactioncode,
                        calcstep: currentCalcstep,
                        keyword: POLICY_TERM_KEYWORD,
                        keywordcaption: 'Tenure',
                        keywordtype: 'List',
                        keyworddatatype: 'Integer',
                        parentkeyword: null,
                        keysequence: null,
                        defaultvalue: '',
                        ismandatory: false,
                        inputoroutput: 'Input',
                        reversecalctype: null,
                        addonstype: null,
                        controlgivento: null,
                        seporagg: null,
                        defaultuibehavior: 'SHOW',
                        maxrepeatercount: null,
                        keyminvalue: null,
                        keymaxvalue: null,
                        minlength: null,
                        maxlength: null,
                        regex: null,
                        lookupccondition: null,
                        addlcondition: null,
                        addedby: null,
                        updatedby: null,
                        isdeleted: !selectedItems.length,
                        regcode: currentRegcode,
                        defaultadditionstep: null,
                        fromeffectivedate: today,
                        toeffectivedate: null,
                        companycode: currentCompanycode,
                        prodtype: 'PRODUCT',
                        versionid: '1',
                        toversionid: null,
                        fkkeywordgroupid: '',
                    },
                ],
            })
        },
        onSuccess: () => {
            toast.success('Policy term saved successfully')
            queryClient.invalidateQueries({
                queryKey: policyTermKeys.productValues(pid),
            })
            queryClient.invalidateQueries({
                queryKey: policyTermKeys.productKeyword(pid),
            })
        },
        onError: () => {
            toast.error('Failed to save policy term')
        },
    })

    return {
        productKeyword,
        masterKeywordValues,
        productKeywordValues,
        mergedData,
        isLoading:
            isProductKeywordLoading || isMasterLoading || isProductValueLoading,
        toggleSelection,
        savePolicyTerm,
        isSaving,
    }
}
