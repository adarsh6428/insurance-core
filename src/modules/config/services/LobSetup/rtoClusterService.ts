/**
 * RTO Cluster Master Service
 * Uses CommonCRUDOperation to manage motrtoclustermaster records
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type { CommonCRUDApiResponse } from '@/modules/config/types/ProductGenericSetup/types'
import type { IRtoClusterMasterRecord } from '@/modules/config/pages/LobSetup/Masters/types'
import {
    RTO_CLUSTER_TABLE_NAME,
    RTO_CLUSTER_DATABASE_NAME,
} from '@/modules/config/pages/LobSetup/Masters/constants/rtoClusterMaster.constants'

const ENDPOINT = API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS

// ============ GET ============

/**
 * Get all RTO cluster master records
 */
export async function getAllRtoClusterData(): Promise<
    IRtoClusterMasterRecord[]
> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<
        CommonCRUDApiResponse<IRtoClusterMasterRecord>
    >(ENDPOINT, {
        methodname: 'getdata',
        req: {
            databasename: RTO_CLUSTER_DATABASE_NAME,
            tablename: RTO_CLUSTER_TABLE_NAME,
            conditions: 'isdeleted=false',
            filterparam: {
                COMPANYCODE: companycode || '',
            },
        },
    })

    return response?.data?.Item1?.datatableresponse ?? []
}

// ============ ADD ============

/**
 * Add a new RTO cluster master record
 */
export async function addRtoClusterRecord(payload: {
    rtoclustercode: string
    rtoclustername: string
}): Promise<void> {
    const { companycode, regcode } = getSelectedConfig()

    await apiClient.post(ENDPOINT, {
        methodname: 'adddata',
        req: {
            databasename: RTO_CLUSTER_DATABASE_NAME,
            tablename: RTO_CLUSTER_TABLE_NAME,
            columndata: [
                {
                    rtoclustercode: payload.rtoclustercode,
                    rtoclustername: payload.rtoclustername,
                    status: 'ACTIVE',
                    regcode: regcode || '',
                    companycode: companycode || '',
                    fromeffectivedate: new Date().toISOString().split('T')[0],
                    toeffectivedate: '9999-12-31',
                    isdeleted: false,
                },
            ],
        },
    })
}

// ============ EDIT ============

/**
 * Update an existing RTO cluster master record
 */
export async function editRtoClusterRecord(payload: {
    motrtoclustermasteruid: string
    rtoclustercode: string
    rtoclustername: string
}): Promise<void> {
    await apiClient.post(ENDPOINT, {
        methodname: 'editdata',
        req: {
            databasename: RTO_CLUSTER_DATABASE_NAME,
            tablename: RTO_CLUSTER_TABLE_NAME,
            records: [
                {
                    columndata: {
                        rtoclustercode: payload.rtoclustercode,
                        rtoclustername: payload.rtoclustername,
                        status: 'ACTIVE',
                    },
                    condition: `motrtoclustermasteruid='${payload.motrtoclustermasteruid}'`,
                },
            ],
        },
    })
}

// ============ DELETE (Soft Delete) ============

/**
 * Soft-delete an RTO cluster master record
 */
export async function deleteRtoClusterRecord(
    motrtoclustermasteruid: string
): Promise<void> {
    await apiClient.post(ENDPOINT, {
        methodname: 'deletedata',
        req: {
            databasename: RTO_CLUSTER_DATABASE_NAME,
            tablename: RTO_CLUSTER_TABLE_NAME,
            conditions: `motrtoclustermasteruid='${motrtoclustermasteruid}'`,
        },
    })
}

// ============ SAVE (Add or Edit) ============

/**
 * Save RTO cluster record — adds if no UID, edits if UID present
 */
export async function saveRtoClusterRecord(payload: {
    motrtoclustermasteruid?: string
    rtoclustercode: string
    rtoclustername: string
}): Promise<void> {
    if (payload.motrtoclustermasteruid) {
        return editRtoClusterRecord({
            motrtoclustermasteruid: payload.motrtoclustermasteruid,
            rtoclustercode: payload.rtoclustercode,
            rtoclustername: payload.rtoclustername,
        })
    }
    return addRtoClusterRecord({
        rtoclustercode: payload.rtoclustercode,
        rtoclustername: payload.rtoclustername,
    })
}
