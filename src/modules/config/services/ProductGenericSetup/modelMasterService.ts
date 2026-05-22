/**
 * Model Master Service
 * Uses CommonCRUDOperation to fetch, add, update, and delete motmodelmaster records
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type { CommonCRUDApiResponse } from '@/modules/config/types/ProductGenericSetup/types'
import type { IModelMasterRecord } from '@/modules/config/pages/LobSetup/Masters/types'
import {
    MODEL_MASTER_TABLE_NAME,
    MODEL_MASTER_DATABASE_NAME,
} from '@/modules/config/pages/LobSetup/Masters/constants/modelMaster.constants'

const ENDPOINT = API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS

/**
 * Get all model master records
 */
export async function getAllModelMasterData(): Promise<IModelMasterRecord[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<
        CommonCRUDApiResponse<IModelMasterRecord>
    >(ENDPOINT, {
        methodname: 'getdata',
        req: {
            databasename: MODEL_MASTER_DATABASE_NAME,
            tablename: MODEL_MASTER_TABLE_NAME,
            conditions: 'isdeleted=false',
            filterparam: {
                COMPANYCODE: companycode || '',
            },
        },
    })

    return response?.data?.Item1?.datatableresponse ?? []
}

/**
 * Save or update a model master record via CommonCRUDOperation
 * If payload.motmodelmasteruid is present, updates (editdata); otherwise adds (adddata)
 */
export async function saveModelMasterRecord(payload: {
    motmodelmasteruid?: string
    modelcode?: string
    modelname: string
    makecode?: string
    makename?: string
}): Promise<void> {
    const isEdit = !!payload.motmodelmasteruid
    const { companycode, regcode } = getSelectedConfig()

    if (isEdit) {
        await apiClient.post(ENDPOINT, {
            methodname: 'editdata',
            req: {
                databasename: MODEL_MASTER_DATABASE_NAME,
                tablename: MODEL_MASTER_TABLE_NAME,
                records: [
                    {
                        columndata: {
                            modelname: payload.modelname,
                        },
                        condition: `motmodelmasteruid='${payload.motmodelmasteruid}'`,
                    },
                ],
            },
        })
    } else {
        await apiClient.post(ENDPOINT, {
            methodname: 'adddata',
            req: {
                databasename: MODEL_MASTER_DATABASE_NAME,
                tablename: MODEL_MASTER_TABLE_NAME,
                columndata: [
                    {
                        modelcode: payload.modelcode,
                        modelname: payload.modelname,
                        makecode: payload.makecode,
                        makename: payload.makename,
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
 * Delete a model master record (soft delete via deletedata)
 */
export async function deleteModelMasterRecord(
    motmodelmasteruid: string
): Promise<void> {
    await apiClient.post(ENDPOINT, {
        methodname: 'deletedata',
        req: {
            databasename: MODEL_MASTER_DATABASE_NAME,
            tablename: MODEL_MASTER_TABLE_NAME,
            conditions: `motmodelmasteruid='${motmodelmasteruid}'`,
        },
    })
}
