import { useState, useMemo, useCallback } from 'react'
import {
    useMasterKeywordsList,
    useMasterKeywordsListForLob,
    useUpsertExistingKeywords,
    useUpsertMasterKeyword,
    keywordQueryKeys,
} from '../../../hooks/useKeywords'
import { useQueryClient } from '@tanstack/react-query'
import toast from '@/utils/toast'
import { getSelectedConfig } from '@/utils/apiClient'
import { getUser } from '@/store/authStore'
import type { IProductKeywordFilter, ProductKeyword } from '../../../types'
import type {
    IExistingInputKeywordPayload,
    IUpsertExistingKeywordPayload,
} from '../../../types/inputKeywords/NewKeywordListV1Types'

interface UseExistingInputLogicProps {
    apiFilter: IProductKeywordFilter
    existingKeywords: ProductKeyword[]
    onSaveSuccess: () => void
    isLobFlow?: boolean
}

export function useExistingInputLogic({
    apiFilter,
    existingKeywords,
    onSaveSuccess,
    isLobFlow = false,
}: UseExistingInputLogicProps) {
    const queryClient = useQueryClient()
    const [searchTerm, setSearchTerm] = useState('')
    const [isSaving, setIsSaving] = useState(false)

    // LOB flow: fetch master keywords WITHOUT lob, with param.COMPANYCODE
    const lobExistingParams = useMemo(
        () => ({
            transactioncode: apiFilter.transactioncode || undefined,
            calcstep: apiFilter.calcstep || undefined,
            sublob: apiFilter.sublob || undefined,
            companycode: apiFilter.companycode,
            regcode: apiFilter.regcode || '',
            param: { COMPANYCODE: apiFilter.companycode },
        }),
        [apiFilter]
    )
    const lobQuery = useMasterKeywordsListForLob(lobExistingParams, isLobFlow)

    // Product flow: fetch all master keywords
    const productQuery = useMasterKeywordsList(
        apiFilter.companycode,
        !isLobFlow
    )

    const { data: allKeywords = [], isLoading } = isLobFlow
        ? lobQuery
        : productQuery

    const upsertExistingMutation = useUpsertExistingKeywords()
    const upsertMasterMutation = useUpsertMasterKeyword()

    // Build a set of existing keyword names for fast lookup
    const existingKeywordNames = useMemo(() => {
        const names = new Set<string>()
        existingKeywords.forEach((kw) => {
            if (kw.keyword) names.add(kw.keyword.toLowerCase())
        })
        return names
    }, [existingKeywords])

    // Pre-selected keys: master keywords whose keyword name matches an existing keyword
    const preSelectedKeys = useMemo(() => {
        const keys = new Set<string | number>()
        allKeywords.forEach((kw) => {
            if (
                kw.keyword &&
                existingKeywordNames.has(kw.keyword.toLowerCase())
            ) {
                keys.add(String(kw.keywordid))
            }
        })
        return keys
    }, [allKeywords, existingKeywordNames])

    // Filter by search term
    const filteredKeywords = useMemo(() => {
        if (!searchTerm.trim()) return allKeywords
        const lower = searchTerm.toLowerCase()
        return allKeywords.filter(
            (kw) =>
                kw.keyword?.toLowerCase().includes(lower) ||
                kw.keywordcaption?.toLowerCase().includes(lower) ||
                kw.keywordsection?.toLowerCase().includes(lower)
        )
    }, [allKeywords, searchTerm])

    const handleSave = useCallback(
        async (selectedKeys: Set<string | number>) => {
            // Find newly selected keywords (not in pre-selected)
            const newSelections = allKeywords.filter(
                (kw) =>
                    selectedKeys.has(String(kw.keywordid)) &&
                    !preSelectedKeys.has(String(kw.keywordid))
            )

            if (newSelections.length === 0) {
                toast.info('No new keywords selected.')
                return
            }

            setIsSaving(true)
            try {
                const { regcode } = getSelectedConfig()
                const user = getUser()
                const addedby = user?.id || ''

                if (isLobFlow) {
                    // LOB flow: use UpsertMasterKeyword with masterkeywords[]
                    const masterkeywords = newSelections.map((kw) => ({
                        lob: apiFilter.lob || null,
                        sublob: apiFilter.sublob || null,
                        keyword: kw.keyword,
                        keywordcaption: kw.keywordcaption || '',
                        keywordtype: kw.keywordtype || kw.keyworddatatype,
                        keyworddatatype: kw.keyworddatatype,
                        defaultvalue: null,
                        ismandatory: kw.ismandatory ?? false,
                        defaultuibehavior: kw.defaultuibehavior || 'SHOW',
                        maxrepeatercount: null,
                        keyminvalue: null,
                        keymaxvalue: null,
                        minlength: null,
                        maxlength: null,
                        regex: null,
                        lookupccondition: null,
                        addlcondition: null,
                        addedby,
                        regcode: regcode,
                        companycode: apiFilter.companycode,
                        keywordid: kw.keywordid || 0,
                        coverageriskcategory: null,
                        coveragecode: null,
                        riskitemcode: null,
                    }))

                    await upsertMasterMutation.mutateAsync({
                        productid: null,
                        riderid: null,
                        lob: apiFilter.lob || null,
                        sublob: apiFilter.sublob || null,
                        transactioncode: null,
                        calcstep: apiFilter.calcstep,
                        versionid: null,
                        fieldsToMatch: [null],
                        prodtype: null,
                        companycode: apiFilter.companycode,
                        masterkeywords,
                    })
                } else {
                    // Product flow: use UpsertExistingKeywords with productkeywords[]
                    const productkeywords: IExistingInputKeywordPayload[] =
                        newSelections.map((kw) => ({
                            productid: apiFilter.productid
                                ? Number(apiFilter.productid)
                                : null,
                            riderid: apiFilter.riderid || null,
                            lob: apiFilter.lob,
                            transactioncode: apiFilter.transactioncode,
                            calcstep: apiFilter.calcstep,
                            sublob: apiFilter.sublob,
                            prodtype: apiFilter.prodtype,
                            companycode: apiFilter.companycode,
                            versionid: apiFilter.versionid,
                            inputoroutput: kw.inputoroutput || 'Input',
                            keyword: kw.keyword,
                            keywordcaption: kw.keywordcaption || '',
                            keywordtype: kw.keywordtype || kw.keyworddatatype,
                            keyworddatatype: kw.keyworddatatype,
                            addedby,
                            fkkeywordgroupid: kw.fkkeywordgroupid || null,
                            keywordsetcode: apiFilter.keywordsetcode || null,
                        }))

                    const payload: IUpsertExistingKeywordPayload = {
                        productid: apiFilter.productid,
                        riderid: apiFilter.riderid || null,
                        lob: apiFilter.lob,
                        transactioncode: apiFilter.transactioncode,
                        calcstep: apiFilter.calcstep,
                        sublob: apiFilter.sublob,
                        prodtype: apiFilter.prodtype,
                        companycode: apiFilter.companycode,
                        versionid: apiFilter.versionid,
                        regcode: regcode,
                        fieldsToMatch: ['productid'],
                        productkeywords,
                        param: {
                            productkeywords,
                            fieldsToMatch: 'productid',
                        },
                    }

                    await upsertExistingMutation.mutateAsync(payload)
                }
                toast.success(
                    `${newSelections.length} keyword(s) added successfully.`
                )
                queryClient.invalidateQueries({
                    queryKey: keywordQueryKeys.all,
                })
                onSaveSuccess()
            } catch {
                toast.error('Failed to save keywords. Please try again.')
            } finally {
                setIsSaving(false)
            }
        },
        [
            allKeywords,
            preSelectedKeys,
            apiFilter,
            upsertExistingMutation,
            upsertMasterMutation,
            queryClient,
            onSaveSuccess,
            isLobFlow,
        ]
    )

    return {
        allKeywords,
        filteredKeywords,
        isLoading,
        searchTerm,
        setSearchTerm,
        preSelectedKeys,
        isSaving,
        handleSave,
    }
}
