import { z } from 'zod'

// ============ Make Master ============

export const makeMasterSchema = z.object({
    makecode: z.string().trim().min(1, 'Make code is required'),
    makename: z.string().trim().min(1, 'Make name is required'),
    makeshortcode: z.string().trim().min(1, 'Make short code is required'),
})

export type MakeMasterFormData = z.infer<typeof makeMasterSchema>

// ============ Model Master ============

export const modelMasterSchema = z.object({
    modelcode: z.string().trim().min(1, 'Model code is required'),
    modelname: z.string().trim().min(1, 'Model name is required'),
    makecode: z.string().trim().min(1, 'Make is required'),
    makename: z.string().trim().min(1, 'Make name is required'),
})

export type ModelMasterFormData = z.infer<typeof modelMasterSchema>

// ============ RTO Cluster Master ============

export const rtoClusterMasterSchema = z.object({
    rtoclustercode: z.string().trim().min(1, 'RTO Cluster code is required'),
    rtoclustername: z.string().trim().min(1, 'RTO Cluster name is required'),
})

export type RtoClusterMasterFormData = z.infer<typeof rtoClusterMasterSchema>

// ============ RTO Master ============

export const rtoMasterSchema = z.object({
    rtolocationcode: z.string().trim().min(1, 'RTO location code is required'),
    rtolocationname: z.string().trim().min(1, 'RTO location name is required'),
    rtoregcode: z.string().trim(),
    irdaizone1: z.string().trim(),
    irdaizone2: z.string().trim(),
    addressline1: z.string().trim(),
    addressline2: z.string().trim(),
    addressline3: z.string().trim(),
    pincode: z
        .union([z.string(), z.number()])
        .transform((v) => String(v))
        .pipe(z.string().trim()),
    citycode: z.string().trim(),
    statecode: z.string().trim(),
    statename: z.string().trim(),
    countrycode: z.string().trim(),
})

export type RtoMasterFormData = z.infer<typeof rtoMasterSchema>

// ============ Sub-LOB Category Map ============

export const subLobCategoryMapSchema = z.object({
    sublobcode: z.string().trim().min(1, 'Sub-LOB code is required'),
    vehiclecategorycode: z
        .string()
        .trim()
        .min(1, 'Vehicle category code is required'),
    vehicleclass: z.string().trim().min(1, 'Vehicle class is required'),
})

export type SubLobCategoryMapFormData = z.infer<typeof subLobCategoryMapSchema>

// ============ Vehicle Master ============

export const vehicleMasterSchema = z.object({
    vehiclecode: z.string().trim().min(1, 'Vehicle code is required'),
    catcode: z.string().trim().min(1, 'Category code is required'),
    makecode: z.string().trim().min(1, 'Make code is required'),
    modelcode: z.string().trim().min(1, 'Model code is required'),
    variant: z.string().trim(),
    cubiccapacity: z.number().min(0),
    wheels: z.number().min(0),
    carryingcapacity: z.number().min(0),
    seatcapacity: z.number().min(0),
    grossweight: z.number().min(0),
    horsepower: z.number().min(0),
    fueltype: z.string().trim(),
    bodystylecode: z.string().trim(),
    iibcode: z.string().trim(),
    blacklist: z.string().trim(),
})

export type VehicleMasterFormData = z.infer<typeof vehicleMasterSchema>
