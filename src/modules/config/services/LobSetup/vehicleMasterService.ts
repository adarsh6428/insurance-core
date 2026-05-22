import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type { CommonCRUDApiResponse } from '@/modules/config/types/ProductGenericSetup/types'
import type {
    IVehicleMasterRecord,
    VehicleMasterFormData,
} from '../../pages/LobSetup/Masters/types'

const ENDPOINT = API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS
const TABLE_NAME = 'motvehiclemaster'
const DATABASE_NAME = 'productconfig'

export async function fetchVehicleMasterData(): Promise<
    IVehicleMasterRecord[]
> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<
        CommonCRUDApiResponse<IVehicleMasterRecord>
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

export async function saveVehicleMasterData(
    payload: VehicleMasterFormData & { motvehiclemasteruid?: string }
): Promise<void> {
    const { companycode, regcode } = getSelectedConfig()
    const isEdit = !!payload.motvehiclemasteruid

    if (isEdit) {
        await apiClient.post(ENDPOINT, {
            methodname: 'editdata',
            req: {
                databasename: DATABASE_NAME,
                tablename: TABLE_NAME,
                records: [
                    {
                        columndata: {
                            variant: payload.variant,
                            cubiccapacity: payload.cubiccapacity,
                            wheels: payload.wheels,
                            carryingcapacity: payload.carryingcapacity,
                            seatcapacity: payload.seatcapacity,
                            grossweight: payload.grossweight,
                            horsepower: payload.horsepower,
                            fueltype: payload.fueltype,
                            bodystylecode: payload.bodystylecode,
                            iibcode: payload.iibcode,
                            blacklist: payload.blacklist,
                        },
                        condition: `motvehiclemasteruid='${payload.motvehiclemasteruid}'`,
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
                        vehiclecode: payload.vehiclecode,
                        catcode: payload.catcode,
                        makecode: payload.makecode,
                        modelcode: payload.modelcode,
                        variant: payload.variant,
                        cubiccapacity: payload.cubiccapacity,
                        wheels: payload.wheels,
                        carryingcapacity: payload.carryingcapacity,
                        seatcapacity: payload.seatcapacity,
                        grossweight: payload.grossweight,
                        horsepower: payload.horsepower,
                        fueltype: payload.fueltype,
                        bodystylecode: payload.bodystylecode,
                        iibcode: payload.iibcode,
                        blacklist: payload.blacklist,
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

export async function deleteVehicleMasterData(
    motvehiclemasteruid: string
): Promise<void> {
    await apiClient.post(ENDPOINT, {
        methodname: 'deletedata',
        req: {
            databasename: DATABASE_NAME,
            tablename: TABLE_NAME,
            conditions: `motvehiclemasteruid='${motvehiclemasteruid}'`,
        },
    })
}
