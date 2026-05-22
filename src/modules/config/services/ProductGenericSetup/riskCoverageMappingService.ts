/**
 * Risk Coverage Mapping Service
 * Handles API calls for risk coverage, risk items, and risk coverage mappings
 * Supports both LOB and product flows
 */

import { API_ENDPOINTS } from '@/constants/api'
import { getUser } from '@/store/authStore'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type {
    IRiskCoverage,
    IRiskCoverageMapping,
    IRiskItem,
    CommonCRUDApiResponse,
    RiskItemBasic,
    CoverageGroupMasterItem,
} from '@/modules/config/types/ProductGenericSetup/types'

const RISK_ITEM_MASTER_ENDPOINT = API_ENDPOINTS.PRODUCT_CONFIG.RISK.GET_MASTER
const PRODUCT_RISK_MAP_ENDPOINT =
    API_ENDPOINTS.PRODUCT_CONFIG.RISK.GET_PRODUCT_MAP
const SAVE_PRODUCT_RISK_MAP_ENDPOINT =
    API_ENDPOINTS.PRODUCT_CONFIG.RISK.SAVE_PRODUCT_MAP
const PRODUCT_COVERAGE_RISK_MAP =
    API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_PRODUCT_COVERAGE_RISK_MAP
const COVERAGE_MASTER_LIST_ENDPOINT =
    API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_MASTER
const COVERAGE_MASTER_ENDPOINT =
    API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_PRODUCT_MAP
const SAVE_PRODUCT_COVERAGE_MAP_ENDPOINT =
    API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.SAVE_PRODUCT_MAP
const SAVE_PRODUCT_COVERAGE_RISK_MAP_ENDPOINT =
    API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.SAVE_PRODUCT_COVERAGE_RISK_MAP

export async function getProductRiskItemMap(params?: {
    productid?: string | number
    lob?: string
    sublob?: string
    calcstep?: string
    transactioncode?: string
}): Promise<CommonCRUDApiResponse<IRiskCoverageMapping>> {
    const config = getSelectedConfig()

    const requestBody = {
        productid: params?.productid ?? config.productid,
        companycode: config.companycode,
        lob: params?.lob ?? config.lob,
        sublob: params?.sublob ?? config.sublob,
        calcstep: params?.calcstep ?? config.calcstep ?? 'NBQUOTE',
        transactioncode:
            params?.transactioncode ?? config.transactioncode ?? 'ISSU',
        param: {
            companycode: config.companycode,
        },
    }

    const response = await apiClient.post<
        CommonCRUDApiResponse<IRiskCoverageMapping>
    >(PRODUCT_RISK_MAP_ENDPOINT, requestBody)

    return response?.data
}

/**
 * Fetch all risk items from master (GetRiskItemMaster with lob/sublob)
 */
export async function getRiskItemMaster(): Promise<
    CommonCRUDApiResponse<IRiskItem>
> {
    const config = getSelectedConfig()
    const requestBody = {
        companycode: config.companycode,
        lob: config.lob || null,
        sublob: config.sublob || null,
        param: {
            companycode: config.companycode,
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<IRiskItem>>(
        RISK_ITEM_MASTER_ENDPOINT,
        requestBody
    )

    return response?.data
}

/**
 * Fetch filtered risk items from master (GetRiskItemMaster with calcstep/transactioncode)
 */
export async function getRiskItemMasterFiltered(): Promise<
    CommonCRUDApiResponse<IRiskItem>
> {
    const config = getSelectedConfig()

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob,
        sublob: config.sublob,
        calcstep: config.calcstep ?? 'NBQUOTE',
        transactioncode: config.transactioncode ?? 'ISSU',
    }

    const response = await apiClient.post<CommonCRUDApiResponse<IRiskItem>>(
        RISK_ITEM_MASTER_ENDPOINT,
        requestBody
    )

    return response?.data
}

/**
 * Fetch risk coverages master data
 */
export async function getCoveragesMaster(): Promise<
    CommonCRUDApiResponse<IRiskCoverage>
> {
    const config = getSelectedConfig()

    const requestBody = {
        companycode: config.companycode,
        productid: config.productid,
        lob: config.lob,
        sublob: config.sublob,
        transactioncode: config.transactioncode,
        calcstep: config.calcstep,
        prodtype: config.prodtype,
    }

    const response = await apiClient.post<CommonCRUDApiResponse<IRiskCoverage>>(
        COVERAGE_MASTER_ENDPOINT,
        requestBody
    )

    return response?.data
}

/**
 * Fetch risk coverage mappings
 */
export async function getRiskCoverageMappings(): Promise<
    CommonCRUDApiResponse<IRiskCoverageMapping>
> {
    const config = getSelectedConfig()

    const requestBody = {
        companycode: config.companycode,
        productid: config.productid,
        lob: config.lob,
        sublob: config.sublob,
        transactioncode: config.transactioncode,
        calcstep: config.calcstep,
        prodtype: config.prodtype,
    }

    const response = await apiClient.post<
        CommonCRUDApiResponse<IRiskCoverageMapping>
    >(PRODUCT_COVERAGE_RISK_MAP, requestBody)

    return response?.data
}

/**
 * Fetch coverage-risk item mappings for LOB setup (GetCoverageRiskItemMap)
 */
export async function getCoverageRiskItemMapForLob(): Promise<
    CommonCRUDApiResponse<IRiskCoverageMapping>
> {
    const config = getSelectedConfig()

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob || null,
        sublob: config.sublob || null,
        transactioncode: null,
        calcstep: null,
        prodtype: null,
    }

    const response = await apiClient.post<
        CommonCRUDApiResponse<IRiskCoverageMapping>
    >(API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_RISK_MAP, requestBody)

    return response?.data
}

/**
 * Delete unselected product risk items via CommonCRUDOperation
 */
async function deleteUnselectedRiskItems(
    uidsToDelete: string[]
): Promise<void> {
    if (uidsToDelete.length === 0) return

    const conditions = uidsToDelete.map((uid) => `'${uid}'`).join(',')

    await apiClient.post(
        API_ENDPOINTS.PRODUCT_CONFIG.FUNCTIONS.DELETE_FUNCTION,
        {
            req: {
                tablename: 'productriskitemmap',
                conditions: `productriskitemmapuid IN (${conditions})`,
                databasename: 'productconfig',
            },
            methodname: 'DeleteData',
            param: {
                servicecode: 'PRODUCTCONFIG',
                wherecondition: `productriskitemmapuid IN (${conditions})`,
            },
        }
    )
}

/**
 * Save product risk item mapping (PRODUCT flow)
 * Matches the reference: CallAPI with apicode "SPRIMA"
 * Sends only param.productriskitemmaplist with selected rows
 * Also deletes unselected items via CommonCRUDOperation
 */
export async function saveProductRiskItemMap(
    selectedItems: RiskItemBasic[],
    existingProductRiskItems: IRiskCoverageMapping[]
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()
    const user = getUser()
    const userId = user?.email ?? ''

    // Find items to delete (exist in product but not in selected)
    const selectedCodes = new Set(
        selectedItems.map((item) => item?.riskitemcode)
    )
    const uidsToDelete = existingProductRiskItems
        .filter(
            (item) =>
                !selectedCodes.has(item?.riskitemcode) &&
                item?.productriskitemmapuid
        )
        .map((item) => item.productriskitemmapuid as string)

    // Delete unselected items first
    await deleteUnselectedRiskItems(uidsToDelete)

    if (selectedItems.length === 0) {
        return { statusCode: 200, statusMsg: 'Success' }
    }

    const existingMap = new Map(
        existingProductRiskItems?.map((item) => [item?.riskitemcode, item])
    )

    const topLevelList = selectedItems.map((item) => {
        const existing = existingMap.get(item?.riskitemcode)

        const obj: Record<string, unknown> = {
            lob: config.lob,
            regcode: config.regcode || config.companycode,
            companycode: config.companycode,
            riskitemcode: item?.riskitemcode,
            riskitemname: item?.riskitemname || null,
            addedby: userId,
            updatedby: userId,
            fromversionid: config.versionid ?? '1',
        }

        if (config.sublob) {
            obj.sublob = config.sublob
        }

        if (existing?.productriskitemmapuid) {
            obj.productriskitemmapuid = existing.productriskitemmapuid
        }

        return obj
    })

    const paramList = selectedItems.map((item) => {
        const existing = existingMap.get(item?.riskitemcode)

        const obj: Record<string, unknown> = {
            lob: config.lob,
            regcode: config.regcode || config.companycode,
            companycode: config.companycode,
            riskitemcode: item?.riskitemcode,
            riskitemname: item?.riskitemname || null,
            parentriskitem: item?.parentriskitemcode || null,
            coveragescope: item?.coveragescope || null,
            addedby: userId,
            updatedby: userId,
            fromversionid: config.versionid ?? '1',
        }

        if (config.sublob) {
            obj.sublob = config.sublob
        }

        if (existing?.productriskitemmapuid) {
            obj.productriskitemmapuid = existing.productriskitemmapuid
        }

        return obj
    })

    const requestBody = {
        lob: config.lob,
        sublob: config.sublob,
        transactioncode: config.transactioncode ?? 'ISSU',
        calcstep: config.calcstep ?? 'NBQUOTE',
        prodtype: config.prodtype ?? 'PRODUCT',
        companycode: config.companycode,
        productid: config.productid,
        productriskitemmaplist: topLevelList,
        param: {
            productriskitemmaplist: paramList,
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        SAVE_PRODUCT_RISK_MAP_ENDPOINT,
        requestBody
    )

    return response?.data
}

/**
 * Save coverage master (SaveCoverageMaster) — used in LOB setup Create New flow
 */
export async function saveCoverageMaster(formData: {
    coveragecode: string
    coveragename: string
    coveragegroup?: string
    coveragedescription?: string
    coveragetype?: string
    coverageamount?: string
    coveragemasteruid?: string
}): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()
    const user = getUser()
    const userId = user?.email ?? ''

    const coverageItem: Record<string, unknown> = {
        lob: config.lob || null,
        sublob: config.sublob || null,
        coveragegroupcode: null,
        coveragecode: formData.coveragecode,
        coveragename: formData.coveragename,
        coveragedescription: formData.coveragedescription || null,
        coveragetype: formData.coveragetype || null,
        dependentcoveragecode: null,
        coveragegroup: formData.coveragegroup || null,
        coverageflag: null,
        coverageamount: formData.coverageamount || null,
        fromeffectivedate: null,
        toeffectivedate: null,
        regcode: config.regcode || config.companycode,
        companycode: config.companycode,
        addedby: userId,
        updatedby: userId,
        covercalcdescr: null,
        covercategorybaseaddon: null,
        covercategorybenefitpremisc: null,
        refcoveramount: null,
        outputformula: null,
        iscoveragerequired: null,
    }

    if (formData.coveragemasteruid) {
        coverageItem.coveragemasteruid = formData.coveragemasteruid
    }

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob || null,
        sublob: config.sublob || null,
        coveragemasterlist: [coverageItem],
        param: {
            coveragemasterlist: [coverageItem],
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.SAVE_MASTER,
        requestBody
    )

    return response?.data
}

/**
 * Delete unselected coverage master entries via CommonCRUDOperation
 */
async function deleteUnselectedCoverageMasters(
    uidsToDelete: string[]
): Promise<void> {
    if (uidsToDelete.length === 0) return

    const conditions = uidsToDelete.map((uid) => `'${uid}'`).join(',')

    await apiClient.post(
        API_ENDPOINTS.PRODUCT_CONFIG.FUNCTIONS.DELETE_FUNCTION,
        {
            req: {
                tablename: 'coveragemaster',
                conditions: `coveragemasteruid IN (${conditions})`,
                databasename: 'productconfig',
            },
            methodname: 'DeleteData',
            param: {
                servicecode: 'PRODUCTCONFIG',
                wherecondition: `coveragemasteruid IN (${conditions})`,
            },
        }
    )
}

/**
 * Save selected coverages to coverage master (SaveCoverageMaster) — LOB setup "Add Selected" flow
 * Sends full coverage objects in coveragemasterlist at both top-level and inside param
 * Also deletes unselected coverage masters via CommonCRUDOperation
 */
export async function saveCoverageMasterSelected(
    selectedItems: IRiskCoverage[],
    existingCoverageItems?: IRiskCoverage[]
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()
    const user = getUser()
    const userId = user?.email ?? ''

    // Delete unchecked coverage masters
    if (existingCoverageItems) {
        const selectedCodes = new Set(
            selectedItems.map((item) => item?.coveragecode)
        )
        const uidsToDelete = existingCoverageItems
            .filter(
                (item) =>
                    !selectedCodes.has(item?.coveragecode) &&
                    item?.coveragemasteruid
            )
            .map((item) => item.coveragemasteruid as string)

        await deleteUnselectedCoverageMasters(uidsToDelete)
    }

    const coveragemasterlist = selectedItems.map((item) => ({
        lob: config.lob || null,
        sublob: config.sublob || null,
        regcode: config.regcode || config.companycode,
        companycode: config.companycode,
        coveragegroupcode: item?.coveragegroupcode ?? null,
        coveragecode: item?.coveragecode,
        coveragename: item?.coveragename || null,
        coveragedescription: item?.coveragedescription ?? null,
        coveragetype: item?.coveragetype ?? null,
        dependentcoveragecode: item?.dependentcoveragecode ?? null,
        coveragegroup: item?.coveragegroup || null,
        coverageflag: item?.coverageflag ?? null,
        coverageamount: item?.coverageamount ?? null,
        fromeffectivedate: item?.fromeffectivedate ?? null,
        toeffectivedate: item?.toeffectivedate ?? null,
        covercalcdescr: item?.covercalcdescr ?? null,
        covercategorybaseaddon: item?.covercategorybaseaddon ?? null,
        covercategorybenefitpremisc: item?.covercategorybenefitpremisc ?? null,
        refcoveramount: item?.refcoveramount ?? null,
        outputformula: item?.outputformula ?? null,
        iscoveragerequired: item?.iscoveragerequired ?? null,
        addedby: userId,
        updatedby: userId,
        fromversionid: null,
        ...(item?.coveragemasteruid && {
            coveragemasteruid: item.coveragemasteruid,
        }),
    }))

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob || null,
        sublob: config.sublob || null,
        coveragemasterlist,
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.SAVE_MASTER,
        requestBody
    )

    return response?.data
}

/**
 * Fetch coverage group master (GetCoverageGroupMaster)
 */
export async function getCoverageGroupMaster(): Promise<
    CommonCRUDApiResponse<CoverageGroupMasterItem>
> {
    const config = getSelectedConfig()

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob || null,
        sublob: config.sublob || null,
        param: {
            companycode: config.companycode,
        },
        filterparam: {
            skipcompanycodefilter: true,
        },
    }

    const response = await apiClient.post<
        CommonCRUDApiResponse<CoverageGroupMasterItem>
    >(API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_GROUPS, requestBody)

    return response?.data
}

/**
 * Fetch coverage master for LOB setup (GetCoverageMaster with lob/sublob only, no productid)
 */
export async function getCoverageMasterForLob(): Promise<
    CommonCRUDApiResponse<IRiskCoverage>
> {
    const config = getSelectedConfig()

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob || null,
        sublob: config.sublob || null,
        param: {
            companycode: config.companycode,
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<IRiskCoverage>>(
        COVERAGE_MASTER_LIST_ENDPOINT,
        requestBody
    )

    return response?.data
}

export async function getCoverageMasterList(): Promise<
    CommonCRUDApiResponse<IRiskCoverage>
> {
    const config = getSelectedConfig()

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob,
        sublob: config.sublob,
        param: {
            companycode: config.companycode,
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<IRiskCoverage>>(
        COVERAGE_MASTER_LIST_ENDPOINT,
        requestBody
    )

    return response?.data
}

/**
 * Fetch filtered coverage master (GetCoverageMaster with calcstep/transactioncode)
 */
export async function getCoverageMasterFiltered(): Promise<
    CommonCRUDApiResponse<IRiskCoverage>
> {
    const config = getSelectedConfig()

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob,
        sublob: config.sublob,
        calcstep: config.calcstep ?? 'NBQUOTE',
        transactioncode: config.transactioncode ?? 'ISSU',
    }

    const response = await apiClient.post<CommonCRUDApiResponse<IRiskCoverage>>(
        COVERAGE_MASTER_LIST_ENDPOINT,
        requestBody
    )

    return response?.data
}

/**
 * Delete unselected product coverages via CommonCRUDOperation
 */
async function deleteUnselectedCoverages(
    uidsToDelete: string[]
): Promise<void> {
    if (uidsToDelete.length === 0) return

    const conditions = uidsToDelete.map((uid) => `'${uid}'`).join(',')

    await apiClient.post(
        API_ENDPOINTS.PRODUCT_CONFIG.FUNCTIONS.DELETE_FUNCTION,
        {
            req: {
                tablename: 'productcoveragemap',
                conditions: `productcoveragemapuid IN (${conditions})`,
                databasename: 'productconfig',
            },
            methodname: 'DeleteData',
            param: {
                servicecode: 'PRODUCTCONFIG',
                wherecondition: `productcoveragemapuid IN (${conditions})`,
            },
        }
    )
}

/**
 * Save product coverage map (PRODUCT flow)
 * Sends productcoveragemaplist at both top-level and inside param
 * Also deletes unselected items via CommonCRUDOperation
 */
export async function saveProductCoverageMap(
    selectedItems: IRiskCoverage[],
    existingProductCoverages: IRiskCoverage[]
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()
    const user = getUser()
    const userId = user?.email ?? ''

    // Find coverages to delete (exist in product but not in selected)
    const selectedCodes = new Set(
        selectedItems.map((item) => item?.coveragecode)
    )
    const uidsToDelete = existingProductCoverages
        .filter(
            (item) =>
                !selectedCodes.has(item?.coveragecode) &&
                item?.productcoveragemapuid
        )
        .map((item) => item.productcoveragemapuid as string)

    // Delete unselected coverages first
    await deleteUnselectedCoverages(uidsToDelete)

    if (selectedItems.length === 0) {
        return { statusCode: 200, statusMsg: 'Success' }
    }

    const existingMap = new Map(
        existingProductCoverages?.map((item) => [item?.coveragecode, item])
    )

    const productcoveragemaplist = selectedItems.map((item) => {
        const existing = existingMap?.get(item?.coveragecode)

        const obj: Record<string, unknown> = {
            lob: config.lob,
            regcode: config.regcode || config.companycode,
            companycode: config.companycode,
            coveragegroupcode: item?.coveragegroupcode ?? null,
            coveragecode: item?.coveragecode,
            coveragename: item?.coveragename || null,
            coveragedescription: item?.coveragedescription ?? null,
            coveragetype: item?.coveragetype ?? null,
            dependentcoveragecode: item?.dependentcoveragecode ?? null,
            coveragegroup: item?.coveragegroup || null,
            coverageflag: item?.coverageflag ?? null,
            coverageamount: item?.coverageamount ?? null,
            fromeffectivedate: item?.fromeffectivedate ?? null,
            toeffectivedate: item?.toeffectivedate ?? null,
            covercalcdescr: item?.covercalcdescr ?? null,
            covercategorybaseaddon: item?.covercategorybaseaddon ?? null,
            covercategorybenefitpremisc:
                item?.covercategorybenefitpremisc ?? null,
            refcoveramount: item?.refcoveramount ?? null,
            outputformula: item?.outputformula ?? null,
            iscoveragerequired: item?.iscoveragerequired ?? null,
            addedby: userId,
            updatedby: userId,
            fromversionid: config.versionid ?? '1',
        }

        if (config.sublob) {
            obj.sublob = config.sublob
        }

        if (existing?.productcoveragemapuid) {
            obj.productcoveragemapuid = existing.productcoveragemapuid
        }

        return obj
    })

    const requestBody = {
        lob: config.lob,
        sublob: config.sublob,
        transactioncode: config.transactioncode ?? 'ISSU',
        calcstep: config.calcstep ?? 'NBQUOTE',
        prodtype: config.prodtype ?? 'PRODUCT',
        companycode: config.companycode,
        productid: config.productid,
        productcoveragemaplist,
        param: {
            productcoveragemaplist,
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        SAVE_PRODUCT_COVERAGE_MAP_ENDPOINT,
        requestBody
    )

    return response?.data
}

/**
 * Delete a product risk item map entry via DeleteProductRiskItemMap API
 */
export async function deleteProductRiskItemMap(
    productriskitemmapuid: string
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()

    const requestBody = {
        productriskitemmapuids: [productriskitemmapuid],
        companycode: config.companycode,
        param: {
            productriskitemmapuids: [productriskitemmapuid],
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.RISK.DELETE_PRODUCT_MAP,
        requestBody
    )

    return response?.data
}

/**
 * Delete a coverage master entry via DeleteCoverageMaster API (LOB setup flow)
 */
export async function deleteCoverageMaster(
    coveragemasteruid: string
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()

    const requestBody = {
        coveragemasteruids: [coveragemasteruid],
        companycode: config.companycode,
        param: {
            coveragemasteruids: [coveragemasteruid],
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.DELETE_MASTER,
        requestBody
    )

    return response?.data
}

/**
 * Delete a product coverage map entry via DeleteProductCoverageMap API
 */
export async function deleteProductCoverageMap(
    productcoveragemapuid: string
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()

    const requestBody = {
        productcoveragemapuids: [productcoveragemapuid],
        companycode: config.companycode,
        param: {
            productcoveragemapuids: [productcoveragemapuid],
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.DELETE_PRODUCT_MAP,
        requestBody
    )

    return response?.data
}

/**
 * Save product coverage risk map (creates coverage-risk mappings)
 * For each selected coverage × selected risk item, creates a mapping entry
 */
export async function saveProductCoverageRiskMap(
    selectedCoverages: IRiskCoverage[],
    selectedRiskItems: IRiskCoverageMapping[]
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()
    const user = getUser()
    const userId = user?.email ?? ''

    const productcoverageriskmaplist = selectedCoverages.flatMap((coverage) =>
        selectedRiskItems.map((risk) => ({
            ...(coverage?.coverageriskitemmapuid && {
                coverageriskitemmapuid: coverage.coverageriskitemmapuid,
                updatedby: userId,
            }),
            ...(coverage?.productcoverageriskmapuid && {
                productcoverageriskmapuid: coverage.productcoverageriskmapuid,
                updatedby: userId,
            }),
            riskitemname: risk?.riskitemname ?? null,
            coveragecode: coverage?.coveragecode ?? null,
            coveragename: coverage?.coveragename ?? null,
            riskitemcode: risk?.riskitemcode ?? null,
            regcode: config.regcode ?? null,
            companycode: config.companycode ?? null,
            fromversionid: config.versionid ?? null,
            addedby: userId,
            lob: config.lob,
            ...(config.sublob && { sublob: config.sublob }),
        }))
    )

    const requestBody = {
        lob: config.lob,
        sublob: config.sublob,
        transactioncode: config.transactioncode ?? 'ISSU',
        calcstep: config.calcstep ?? 'NBQUOTE',
        prodtype: config.prodtype ?? 'PRODUCT',
        companycode: config.companycode,
        productid: String(config.productid),
        addedby: userId,
        productcoverageriskmaplist,
        param: {
            productcoverageriskmaplist,
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        SAVE_PRODUCT_COVERAGE_RISK_MAP_ENDPOINT,
        requestBody
    )

    return response?.data
}

/**
 * Delete a product coverage risk map entry via DeleteProductCoverageRiskMap API
 */
export async function deleteProductCoverageRiskMap(
    productcoverageriskmapuid: string
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()

    const requestBody = {
        productcoverageriskmapuids: [productcoverageriskmapuid],
        companycode: config.companycode,
        param: {
            productcoverageriskmapuids: [productcoverageriskmapuid],
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.DELETE_PRODUCT_COVERAGE_RISK_MAP,
        requestBody
    )

    return response?.data
}

/**
 * Save coverage risk item map (LOB setup flow)
 * Uses SaveCoverageRiskItemMap API
 */
export async function saveCoverageRiskItemMap(
    selectedCoverages: IRiskCoverage[],
    selectedRiskItems: IRiskCoverageMapping[],
    existingMappings: IRiskCoverageMapping[] = []
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()
    const user = getUser()
    const userId = user?.email ?? ''

    const existingMap = new Map<string, string>()
    for (const m of existingMappings) {
        if (m.coverageriskitemmapuid && m.coveragecode && m.riskitemcode) {
            const key = `${m.coveragecode.trim().toUpperCase()}__${m.riskitemcode.trim().toUpperCase()}`
            existingMap.set(key, m.coverageriskitemmapuid)
        }
    }

    const coverageriskitemmaplist = selectedCoverages.flatMap((coverage) =>
        selectedRiskItems.map((risk) => {
            const covCode = coverage?.coveragecode?.trim().toUpperCase() ?? ''
            const riskCode = risk?.riskitemcode?.trim().toUpperCase() ?? ''
            const existingUid = existingMap.get(`${covCode}__${riskCode}`)
            return {
                ...(existingUid && {
                    coverageriskitemmapuid: existingUid,
                    updatedby: userId,
                }),
                coveragecode: coverage?.coveragecode ?? null,
                coveragename: coverage?.coveragename ?? null,
                riskitemcode: risk?.riskitemcode ?? null,
                riskitemname: risk?.riskitemname ?? null,
                regcode: config.regcode ?? null,
                companycode: config.companycode ?? null,
                addedby: userId,
                lob: config.lob,
                sublob: config.sublob || null,
            }
        })
    )

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob,
        sublob: config.sublob || null,
        coverageriskitemmaplist,
        param: {
            coverageriskitemmaplist,
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.SAVE_RISK_MAP,
        requestBody
    )

    return response?.data
}

/**
 * Update a single coverage risk item map entry (LOB setup edit flow)
 * Uses SaveCoverageRiskItemMap API with coverageriskitemmapuid
 */
export async function updateCoverageRiskItemMap(formData: {
    coverageriskitemmapuid: string
    riskitemcode: string
    riskitemname: string
    coveragecode: string
    coveragename: string
}): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()
    const user = getUser()
    const userId = user?.email ?? ''

    const mapItem = {
        coverageriskitemmapuid: formData.coverageriskitemmapuid,
        riskitemcode: formData.riskitemcode,
        riskitemname: formData.riskitemname,
        coveragecode: formData.coveragecode,
        coveragename: formData.coveragename,
        regcode: config.regcode ?? null,
        companycode: config.companycode ?? null,
        updatedby: userId,
        addedby: userId,
        lob: config.lob,
        sublob: config.sublob || null,
    }

    const requestBody = {
        companycode: config.companycode,
        lob: config.lob,
        sublob: config.sublob || null,
        coverageriskitemmaplist: [mapItem],
        param: {
            coverageriskitemmaplist: [mapItem],
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.SAVE_RISK_MAP,
        requestBody
    )

    return response?.data
}

/**
 * Delete a coverage risk item map entry via DeleteCoverageRiskItemMap API (LOB setup flow)
 */
export async function deleteCoverageRiskItemMap(
    coverageriskitemmapuid: string
): Promise<CommonCRUDApiResponse<unknown>> {
    const config = getSelectedConfig()

    const requestBody = {
        coverageriskitemmapuids: [coverageriskitemmapuid],
        companycode: config.companycode,
        param: {
            coverageriskitemmapuids: [coverageriskitemmapuid],
        },
    }

    const response = await apiClient.post<CommonCRUDApiResponse<unknown>>(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.DELETE_RISK_MAP,
        requestBody
    )

    return response?.data
}
