/**
 * Risk Item Service
 * Handles API calls for risk item master (LOB setup flow)
 */

import { API_ENDPOINTS } from '@/constants/api'
import { getUser } from '@/store/authStore'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type {
    CommonCRUDApiResponse,
    RiskFormValues,
    RiskItemBasic,
} from '@/modules/config/types/ProductGenericSetup/types'

/**
 * Save selected risk items to risk item master (SaveRiskItemMaster) — LOB setup "Add Selected" flow
 * Deletes unchecked items first (previously selected but now deselected), then saves the selected ones
 */
export async function saveRiskItemMasterSelected(
    selectedItems: RiskItemBasic[],
    existingItems: RiskItemBasic[]
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()
    const user = getUser()
    const userId = user?.email ?? ''

    // Step 1: Find unchecked items (were previously selected but now deselected) and delete them
    const selectedCodes = new Set(
        selectedItems.map((item) => item?.riskitemcode)
    )
    const uidsToDelete = existingItems
        .filter(
            (item) =>
                item?.riskitemmasteruid &&
                !selectedCodes.has(item?.riskitemcode)
        )
        .map((item) => item.riskitemmasteruid)
        .filter((uid): uid is string => !!uid)

    if (uidsToDelete.length > 0) {
        await deleteRiskItemMasterBulk(uidsToDelete)
    }

    // Step 2: Send all selected items to SaveRiskItemMaster (including existing ones with riskitemmasteruid)
    if (selectedItems.length === 0) {
        return {
            statusCode: 200,
            statusMsg: 'Success',
            response: [],
        } as unknown as CommonCRUDApiResponse<unknown>
    }

    const riskitemmasterlist = selectedItems.map((item) => ({
        lob: config.lob || null,
        regcode: config.regcode || config.companycode,
        companycode: config.companycode,
        riskitemcode: item?.riskitemcode,
        riskitemname: item?.riskitemname || null,
        parentriskitem: item?.parentriskitemcode || null,
        coveragescope: item?.coveragescope || null,
        addedby: userId,
        updatedby: userId,
        fromversionid: null,
        ...(item?.riskitemmasteruid && {
            riskitemmasteruid: item.riskitemmasteruid,
        }),
    }))

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob || null,
        sublob: config.sublob || null,
        riskitemmasterlist,
        param: {
            riskitemmasterlist,
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.RISK.SAVE_MASTER,
        requestBody
    )

    return response?.data
}

/**
 * Bulk delete risk item master entries via CommonCRUDOperation DeleteData
 */
async function deleteRiskItemMasterBulk(
    riskitemmasteruids: string[]
): Promise<unknown> {
    const uidsString = riskitemmasteruids.map((uid) => `'${uid}'`).join(', ')
    const condition = `riskitemmasteruid IN (${uidsString})`

    const requestBody = {
        req: {
            tablename: 'riskitemmaster',
            conditions: condition,
            databasename: 'productconfig',
        },
        methodname: 'DeleteData',
        param: {
            servicecode: 'PRODUCTCONFIG',
            wherecondition: ` ${condition}`,
        },
    }

    const response = await apiClient.post<{
        Item1: { result: number; status: string; message: string[] } | string
        Item2: unknown[]
        Item3: number
    }>(API_ENDPOINTS.PRODUCT_CONFIG.FUNCTIONS.DELETE_FUNCTION, requestBody)

    const item1 = response.data?.Item1
    if (typeof item1 === 'string') {
        throw new Error(item1)
    }
    if (item1?.status !== 'Success') {
        throw new Error(
            item1?.message?.[0] || 'Failed to delete risk item master'
        )
    }
    return item1
}

/**
 * Save a single risk item to risk item master (SaveRiskItemMaster) — LOB setup Create/Edit flow
 */
export async function saveRiskItemMaster(
    formData: RiskFormValues & { riskitemmasteruid?: string }
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()
    const user = getUser()
    const userId = user?.email ?? ''

    const riskItem = {
        lob: config.lob || null,
        sublob: config.sublob || null,
        regcode: config.regcode || config.companycode,
        companycode: config.companycode,
        riskitemcode: formData.riskitemcode,
        riskitemname: formData.riskitemname || null,
        parentriskitem: formData.parentriskitem || null,
        coveragescope: formData.coveragescope || null,
        addedby: userId,
        updatedby: userId,
        fromversionid: null,
        ...(formData.riskitemmasteruid && {
            riskitemmasteruid: formData.riskitemmasteruid,
        }),
    }

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob || null,
        sublob: config.sublob || null,
        riskitemmasterlist: [riskItem],
        param: {
            riskitemmasterlist: [riskItem],
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.RISK.SAVE_MASTER,
        requestBody
    )

    return response?.data
}

/**
 * Delete a risk item master entry via CommonCRUDOperation DeleteData (LOB setup flow)
 */
export async function deleteRiskItemMaster(
    riskitemmasteruid: string
): Promise<unknown> {
    const condition = `riskitemmasteruid IN ('${riskitemmasteruid}')`

    const requestBody = {
        req: {
            tablename: 'riskitemmaster',
            conditions: condition,
            databasename: 'productconfig',
        },
        methodname: 'DeleteData',
        param: {
            servicecode: 'PRODUCTCONFIG',
            wherecondition: ` ${condition}`,
        },
    }

    const response = await apiClient.post<{
        Item1: { result: number; status: string; message: string[] } | string
        Item2: unknown[]
        Item3: number
    }>(API_ENDPOINTS.PRODUCT_CONFIG.FUNCTIONS.DELETE_FUNCTION, requestBody)

    const item1 = response.data?.Item1
    if (typeof item1 === 'string') {
        throw new Error(item1)
    }
    if (item1?.status !== 'Success') {
        throw new Error(
            item1?.message?.[0] || 'Failed to delete risk item master'
        )
    }
    return item1
}
