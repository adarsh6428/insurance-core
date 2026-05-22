import type {
    IStateMasterRecord,
    ICountryMasterRecord,
} from '../../../types/LobSetup'
import type { ALL_MASTER_TABS } from './lobMasterTabs.config'

// Re-export form data types from schema
export type {
    MakeMasterFormData,
    ModelMasterFormData,
    RtoClusterMasterFormData,
    RtoMasterFormData,
    SubLobCategoryMapFormData,
    VehicleMasterFormData,
} from './schemas/motorMaster.schema'

export interface MasterItem {
    id: number
    name: string
    status: 'ACTV' | 'INAC'
    description?: string
    keyword?: string
    keyworddisplay?: string
    keywordvalue?: string
    defaultselected?: boolean
    regcode?: string
    companycode?: string
    lob?: string | null
    sublob?: string | null
}

export type SubMasterId =
    | 'make'
    | 'model'
    | 'rtoCluster'
    | 'rto'
    | 'subLobCategory'
    | 'vehicle'
export type MasterTabId = (typeof ALL_MASTER_TABS)[number]['id']

// ============ Sidebar Group ============

export interface MasterSidebarGroup {
    id: string
    labelKey: string
    labelDefault: string
    tabIds: MasterTabId[]
}

// ============ Shared Props ============

export interface MasterTableProps {
    items: MasterItem[]
    searchTerm: string
    loading?: boolean
    emptyMessage?: string
    /** Label shown in the edit modal (e.g. "Mode", "Country") */
    masterLabel?: string
    /** API keyword name (e.g. "INPUTMODE") — pre-filled in modal */
    keywordName?: string
    onEdit?: (item: MasterItem) => void
    onDelete?: (item: MasterItem) => void
    isDeleting?: boolean
    /** Called when save is clicked in edit modal */
    onSave?: (
        data: {
            entries: Array<{
                keyword: string
                keyworddisplay: string
                keywordvalue: string
                keyworddescription: string
                defaultselected: boolean
            }>
        },
        item: MasterItem | null
    ) => void
    isSaving?: boolean
}

export interface MasterTabProps {
    searchTerm: string
    masterLabel?: string
    keywordName?: string
    lobCode?: string | null
}

export interface AddModeMasterModalProps {
    isOpen: boolean
    onClose: () => void
    editItem?: MasterItem | null
    keywordName: string
}

export interface AddStateMasterModalProps {
    isOpen: boolean
    onClose: () => void
    editItem?: IStateMasterRecord | null
}

export interface AddCountryMasterModalProps {
    isOpen: boolean
    onClose: () => void
    editItem?: ICountryMasterRecord | null
}

// ============ Motor Master Types ============

export interface IMakeMasterRecord {
    id: number
    motmakemasteruid: string
    makecode: string
    makename: string
    makeshortcode: string
}

export interface IModelMasterRecord {
    id: number
    motmodelmasteruid: string
    modelcode: string
    modelname: string
    makecode: string
    makename: string
    status: string
    regcode: string
    companycode: string
    fromeffectivedate: string
    toeffectivedate: string
    isdeleted: boolean
}

export interface IRtoClusterMasterRecord {
    id: number
    rtoclustercode: string
    rtoclustername: string
    motrtoclustermasteruid?: string
    status?: string
    regcode?: string
    companycode?: string
    fromeffectivedate?: string
    toeffectivedate?: string
    isdeleted?: boolean
}

export interface IRtoMasterRecord {
    id: number
    motrtomasteruid: string
    rtolocationcode: string
    rtolocationname: string
    rtoregcode: string
    irdaizone1: string
    irdaizone2: string
    addressline1: string
    addressline2: string
    addressline3: string
    pincode: string | number
    citycode: string
    statecode: string
    statename: string
    countrycode: string
    status: string
    regcode: string
    companycode: string
    fromeffectivedate: string
    toeffectivedate: string
    isdeleted: boolean
}

export interface ISubLobCategoryMapRecord {
    id: number
    motsublobcatmapuid: string
    sublobcode: string
    vehiclecategorycode: string
    vehicleclass: string
}

export interface IVehicleMasterRecord {
    id: number
    motvehiclemasteruid: string
    vehiclecode: string
    catcode: string
    makecode: string
    make: string
    modelcode: string
    modelname: string
    variant: string
    cubiccapacity: number
    wheels: number
    carryingcapacity: number
    seatcapacity: number
    grossweight: number
    horsepower: number
    fueltype: string
    bodystylecode: string
    iibcode: string
    blacklist: string
}
