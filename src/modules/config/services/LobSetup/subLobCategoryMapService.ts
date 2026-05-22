import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type { CommonCRUDApiResponse } from '@/modules/config/types/ProductGenericSetup/types'
import type {
    ISubLobCategoryMapRecord,
    SubLobCategoryMapFormData,
} from '../../pages/LobSetup/Masters/types'

const ENDPOINT = API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS
const TABLE_NAME = 'motsublobcategorymap'
const DATABASE_NAME = 'productconfig'

export async function fetchSubLobCategoryMapData(): Promise<
    ISubLobCategoryMapRecord[]
> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<
        CommonCRUDApiResponse<ISubLobCategoryMapRecord>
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

export async function saveSubLobCategoryMapData(
    payload: SubLobCategoryMapFormData & { motsublobcatmapuid?: string }
): Promise<void> {
    const { companycode, regcode } = getSelectedConfig()
    const isEdit = !!payload.motsublobcatmapuid

    if (isEdit) {
        await apiClient.post(ENDPOINT, {
            methodname: 'editdata',
            req: {
                databasename: DATABASE_NAME,
                tablename: TABLE_NAME,
                records: [
                    {
                        columndata: {
                            vehiclecategorycode: payload.vehiclecategorycode,
                            vehicleclass: payload.vehicleclass,
                        },
                        condition: `motsublobcatmapuid='${payload.motsublobcatmapuid}'`,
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
                        sublobcode: payload.sublobcode,
                        vehiclecategorycode: payload.vehiclecategorycode,
                        vehicleclass: payload.vehicleclass,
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

export async function deleteSubLobCategoryMapData(
    motsublobcatmapuid: string
): Promise<void> {
    await apiClient.post(ENDPOINT, {
        methodname: 'deletedata',
        req: {
            databasename: DATABASE_NAME,
            tablename: TABLE_NAME,
            conditions: `motsublobcatmapuid='${motsublobcatmapuid}'`,
        },
    })
}
