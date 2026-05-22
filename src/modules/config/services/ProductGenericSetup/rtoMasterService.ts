/**
 * RTO Master Service
 * Uses CommonCRUDOperation to fetch, add, update, and delete motrtomaster records
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type { CommonCRUDApiResponse } from '@/modules/config/types/ProductGenericSetup/types'
import type { IRtoMasterRecord } from '@/modules/config/pages/LobSetup/Masters/types'
import {
    RTO_MASTER_TABLE_NAME,
    RTO_MASTER_DATABASE_NAME,
} from '@/modules/config/pages/LobSetup/Masters/constants/rtoMaster.constants'

const ENDPOINT = API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS

/**
 * Get all RTO master records
 */
export async function getAllRtoMasterData(): Promise<IRtoMasterRecord[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<
        CommonCRUDApiResponse<IRtoMasterRecord>
    >(ENDPOINT, {
        methodname: 'getdata',
        req: {
            databasename: RTO_MASTER_DATABASE_NAME,
            tablename: RTO_MASTER_TABLE_NAME,
            conditions: 'isdeleted=false',
            filterparam: {
                COMPANYCODE: companycode,
            },
        },
    })

    return response?.data?.Item1?.datatableresponse ?? []
}

/**
 * Save or update an RTO master record via CommonCRUDOperation
 * If payload.motrtomasteruid is present, updates (editdata); otherwise adds (adddata)
 */
export async function saveRtoMasterRecord(payload: {
    motrtomasteruid?: string
    rtolocationcode?: string
    rtolocationname: string
    rtoregcode?: string
    irdaizone1?: string
    irdaizone2?: string
    addressline1?: string
    addressline2?: string
    addressline3?: string
    pincode?: string | number
    citycode?: string
    statecode?: string
    statename?: string
    countrycode?: string
}): Promise<void> {
    const isEdit = !!payload.motrtomasteruid
    const { companycode, regcode } = getSelectedConfig()

    if (isEdit) {
        await apiClient.post(ENDPOINT, {
            methodname: 'editdata',
            req: {
                databasename: RTO_MASTER_DATABASE_NAME,
                tablename: RTO_MASTER_TABLE_NAME,
                records: [
                    {
                        columndata: {
                            rtolocationname: payload.rtolocationname,
                            irdaizone1: payload.irdaizone1 || '',
                        },
                        condition: `motrtomasteruid='${payload.motrtomasteruid}'`,
                    },
                ],
            },
        })
    } else {
        await apiClient.post(ENDPOINT, {
            methodname: 'adddata',
            req: {
                databasename: RTO_MASTER_DATABASE_NAME,
                tablename: RTO_MASTER_TABLE_NAME,
                columndata: [
                    {
                        rtolocationcode: payload.rtolocationcode || '',
                        rtolocationname: payload.rtolocationname,
                        rtoregcode: payload.rtoregcode || '',
                        irdaizone1: payload.irdaizone1 || '',
                        irdaizone2: payload.irdaizone2 || '',
                        addressline1: payload.addressline1 || '',
                        addressline2: payload.addressline2 || '',
                        addressline3: payload.addressline3 || '',
                        pincode: payload.pincode || '',
                        citycode: payload.citycode || '',
                        statecode: payload.statecode || '',
                        statename: payload.statename || '',
                        countrycode: payload.countrycode || '',
                        status: 'ACTIVE',
                        regcode: regcode || '',
                        companycode: companycode || '',
                        fromeffectivedate: new Date()
                            .toISOString()
                            .split('T')[0],
                        toeffectivedate: '9999-12-31',
                        isdeleted: false,
                    },
                ],
            },
        })
    }
}

/**
 * Delete an RTO master record (soft delete via deletedata)
 */
export async function deleteRtoMasterRecord(
    motrtomasteruid: string
): Promise<void> {
    await apiClient.post(ENDPOINT, {
        methodname: 'deletedata',
        req: {
            databasename: RTO_MASTER_DATABASE_NAME,
            tablename: RTO_MASTER_TABLE_NAME,
            conditions: `motrtomasteruid='${motrtomasteruid}'`,
        },
    })
}
