import { useMutation, useQueryClient } from '@tanstack/react-query'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { useAuthStore } from '@/store/authStore'
import type { MasterEditFormData } from '../schemas/masterEdit.schema'

interface UpsertLobMasterKeywordParams {
    formData: MasterEditFormData
    editItemId?: number | null
    /** Original item's regcode/companycode for update */
    originalRegcode?: string
    originalCompanycode?: string
}

export function useUpsertLobMasterKeyword() {
    const queryClient = useQueryClient()
    const { selectedConfig } = useAuthStore()

    return useMutation({
        mutationFn: async ({
            formData,
            editItemId,
            originalRegcode,
            originalCompanycode,
        }: UpsertLobMasterKeywordParams) => {
            const config = getSelectedConfig()
            const isEdit = !!editItemId

            const masterkeywordvaluedtoList = formData.entries.map(
                (entry, index) => ({
                    id: editItemId ? Number(editItemId) : 0,
                    keyword: entry.keyword,
                    keyworddisplay: entry.keyworddisplay,
                    keywordvalue: entry.keywordvalue,
                    keywordvaluedescription: entry.keyworddescription || null,
                    keyworddescription: entry.keyworddescription || null,
                    status: 'ACTV',
                    metadata: null,
                    addeddate: null,
                    addedby: null,
                    regcode: isEdit
                        ? originalRegcode || config.regcode
                        : config.regcode,
                    companycode: isEdit
                        ? originalCompanycode || config.companycode
                        : config.companycode,
                    lob: selectedConfig?.lob || null,
                    sublob: selectedConfig?.sublob || null,
                    isdeleted: false,
                    defaultselected: entry.defaultselected,
                    displaysequence: index + 1,
                })
            )

            const response = await apiClient.post<{
                statusCode: number
                statusMsg: string
            }>(API_ENDPOINTS.COMMON.UPSERT_MASTER_KEYWORD_VALUE, {
                lob: selectedConfig?.lob || null,
                sublob: selectedConfig?.sublob || null,
                transactioncode: selectedConfig?.transactioncode || null,
                calcstep: selectedConfig?.calcstep || null,
                prodtype: selectedConfig?.prodtype || 'PRODUCT',
                companycode: config.companycode,
                regcode: config.regcode,
                ignoreNullKeys: null,
                formulasetcode: null,
                masterkeywordvaluedtoList,
            })

            return response.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({
                predicate: (query) => query.queryKey[0] === 'lobMasterKeywords',
            })
        },
    })
}
