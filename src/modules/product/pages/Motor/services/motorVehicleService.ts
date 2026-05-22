/**
 * Motor Vehicle Service
 * RC lookup, Make/Model/Variant cascading dropdowns, IDV computation
 */
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'

import type {
    IVehicleLookupResult,
    IVehicleMasterRow,
    IMakeModel,
    IMotorIDVConfig,
    MotorFuelType,
    MotorSegment,
} from '../types/motor.types'

function buildMakeModelTree(rows: IVehicleMasterRow[]): IMakeModel[] {
    const makeMap = new Map<string, IMakeModel>()
    for (const row of rows) {
        if (!makeMap.has(row.makecode)) {
            makeMap.set(row.makecode, {
                makeCode: row.makecode,
                makeName: row.make,
                models: [],
            })
        }
        const make = makeMap.get(row.makecode)!
        let model = make.models.find((m) => m.modelCode === row.modelcode)
        if (!model) {
            model = {
                modelCode: row.modelcode,
                modelName: row.modelname,
                variants: [],
            }
            make.models.push(model)
        }
        model.variants.push({
            variantCode: row.vehiclecode,
            variantName: row.variant,
            fuelType: row.fueltype as MotorFuelType,
            seatingCapacity: row.seatcapacity ?? 0,
        })
    }
    return Array.from(makeMap.values())
}

// TODO: Remove when GetVehicleByRegistration API is available
const MOCK_VEHICLES_BY_SUBLOB: Record<
    string,
    Omit<IVehicleLookupResult, 'registrationNumber'>
> = {
    FOURWHEELER: {
        found: true,
        segment: 'PC' as MotorSegment,
        make: 'Honda',
        model: 'Amaze',
        variant: '1.2 S PLUS I-VTEC',
        year: 2020,
        fuelType: 'PETROL' as MotorFuelType,
        seatingCapacity: 5,
        makeCode: 'MHON001',
        modelCode: 'OHON00002',
        variantCode: 'VHON00027',
        chassisNumber: 'MBLFD6CA3K8600001',
        engineNumber: 'K12MN3600001',
        rtoLocationCode: 'LOC282',
        idvRange: { min: 450000, max: 600000, recommended: 520000 },
    },
    TWOWHEELER: {
        found: true,
        segment: 'TW' as MotorSegment,
        make: 'Hero',
        model: 'Destini 125',
        variant: 'LX BS VI',
        year: 2020,
        fuelType: 'PETROL' as MotorFuelType,
        seatingCapacity: 2,
        makeCode: 'MHER001',
        modelCode: 'OHER00002',
        variantCode: 'VHER00005',
        chassisNumber: 'MBLHG4530KA600001',
        engineNumber: 'HA10EB9600001',
        rtoLocationCode: 'LOC282',
        idvRange: { min: 55000, max: 75000, recommended: 62000 },
    },
    PCV: {
        found: true,
        segment: 'PCV' as MotorSegment,
        make: 'Maruti Suzuki',
        model: '800',
        variant: 'UNIQ',
        year: 2020,
        fuelType: 'PETROL' as MotorFuelType,
        seatingCapacity: 4,
        makeCode: 'MMAR001',
        modelCode: 'OMAR00001',
        variantCode: 'VMAR00692',
        chassisNumber: 'MBLRC6CA3K8600001',
        engineNumber: 'G10BN3600001',
        rtoLocationCode: 'LOC282',
        idvRange: { min: 300000, max: 500000, recommended: 380000 },
    },
    GCV: {
        found: true,
        segment: 'GCV' as MotorSegment,
        make: 'Ashok Leyland',
        model: '709',
        variant: 'CARGO',
        year: 2020,
        fuelType: 'DIESEL' as MotorFuelType,
        seatingCapacity: 3,
        makeCode: 'MASH001',
        modelCode: 'OASH00002',
        variantCode: 'VASH00009',
        chassisNumber: 'MD2AALCH2K4P00001',
        engineNumber: 'HG150N4P00001',
        rtoLocationCode: 'LOC282',
        idvRange: { min: 500000, max: 800000, recommended: 650000 },
    },
}

// TODO: Remove when ComputeVehicleIDV API is available
const IDV_BY_SEGMENT: Record<string, IMotorIDVConfig> = {
    PC: {
        selectedIDV: 520000,
        minIDV: 450000,
        maxIDV: 600000,
        recommendedIDV: 520000,
    },
    TW: {
        selectedIDV: 62000,
        minIDV: 55000,
        maxIDV: 75000,
        recommendedIDV: 62000,
    },
    PCV: {
        selectedIDV: 380000,
        minIDV: 300000,
        maxIDV: 500000,
        recommendedIDV: 380000,
    },
    GCV: {
        selectedIDV: 650000,
        minIDV: 500000,
        maxIDV: 800000,
        recommendedIDV: 650000,
    },
    MISC: {
        selectedIDV: 520000,
        minIDV: 450000,
        maxIDV: 600000,
        recommendedIDV: 520000,
    },
}

export const motorVehicleService = {
    /** RC Number → vehicle details auto-fill */
    // TODO: Replace with GetVehicleByRegistration API call when available
    lookupVehicleByRC: (
        registrationNumber: string,
        sublob?: string
    ): Promise<IVehicleLookupResult> => {
        const base =
            MOCK_VEHICLES_BY_SUBLOB[sublob ?? ''] ??
            MOCK_VEHICLES_BY_SUBLOB.FOURWHEELER
        return Promise.resolve({ ...base, registrationNumber })
    },

    /** Get all makes, models and variants for a lob+sublob via MOTVEHICLEMASTER */
    getMakeModels: async (
        lob: string,
        sublob: string
    ): Promise<IMakeModel[]> => {
        const { companycode } = getSelectedConfig()
        const result = await apiClient.post(
            API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS,
            {
                fieldvaluecode: [{ fieldvaluecode: 'MOTVEHICLEMASTER' }],
                param: {
                    SUBLOB: sublob,
                    COMPANYCODE: companycode,
                    VEHICLECODE: '',
                },
                lob,
                sublob,
                prodtype: 'PRODUCT',
                companycode,
            }
        )
        const rows =
            result?.data?.response?.fieldvaluecoderesponse?.[0]?.validoptions ??
            []
        return buildMakeModelTree(rows)
    },

    /** Compute IDV range for a vehicle */
    // TODO: Replace with ComputeVehicleIDV API call when available
    computeIDV: (data: {
        makeCode: string
        modelCode: string
        variantCode: string
        year: number
        segment: MotorSegment
    }): Promise<IMotorIDVConfig> =>
        Promise.resolve(IDV_BY_SEGMENT[data.segment] ?? IDV_BY_SEGMENT.PC),
}
