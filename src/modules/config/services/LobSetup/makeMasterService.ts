import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type { CommonCRUDApiResponse } from '@/modules/config/types/ProductGenericSetup/types'
import type {
    IMakeMasterRecord,
    MakeMasterFormData,
} from '../../pages/LobSetup/Masters/types'

const ENDPOINT = API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS
const TABLE_NAME = 'motmakemaster'
const DATABASE_NAME = 'productconfig'

export async function fetchMakeMasterData(): Promise<IMakeMasterRecord[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<
        CommonCRUDApiResponse<IMakeMasterRecord>
    >(ENDPOINT, {
        methodname: 'getdata',
        req: {
            databasename: DATABASE_NAME,
            tablename: TABLE_NAME,
            conditions: 'isdeleted=false',
            filterparam: {
                COMPANYCODE: companycode,
            },
        },
    })

    return response?.data?.Item1?.datatableresponse ?? []
}

export async function saveMakeMasterData(
    payload: MakeMasterFormData & { motmakemasteruid?: string }
): Promise<void> {
    const { companycode, regcode } = getSelectedConfig()
    const isEdit = !!payload.motmakemasteruid

    if (isEdit) {
        await apiClient.post(ENDPOINT, {
            methodname: 'editdata',
            req: {
                databasename: DATABASE_NAME,
                tablename: TABLE_NAME,
                records: [
                    {
                        columndata: {
                            makename: payload.makename,
                            makeshortcode: payload.makeshortcode,
                            status: 'ACTIVE',
                        },
                        condition: `motmakemasteruid='${payload.motmakemasteruid}'`,
                    },
                ],
            },
        })
    } else {
        await apiClient.post(ENDPOINT, {
            methodname: 'adddata',
            req: {
                databasename: DATABASE_NAME,
                tablename: TABLE_NAME,
                columndata: [
                    {
                        makecode: payload.makecode,
                        makename: payload.makename,
                        makeshortcode: payload.makeshortcode,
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

export async function deleteMakeMasterData(
    motmakemasteruid: string
): Promise<void> {
    await apiClient.post(ENDPOINT, {
        methodname: 'deletedata',
        req: {
            databasename: DATABASE_NAME,
            tablename: TABLE_NAME,
            conditions: `motmakemasteruid='${motmakemasteruid}'`,
        },
    })
}
