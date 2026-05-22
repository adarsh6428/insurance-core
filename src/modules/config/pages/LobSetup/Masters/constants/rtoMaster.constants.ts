import type { IDraggableTableConfig } from '@/components/ui'

// ============ DATABASE CONSTANTS ============

export const RTO_MASTER_TABLE_NAME = 'motrtomaster'
export const RTO_MASTER_DATABASE_NAME = 'productconfig'
export const RTO_MASTER_APP_CODE = 'INSURANCEAPP'

// ============ QUERY KEYS ============

export const RTO_MASTER_QUERY_KEYS = {
    masters: ['config', 'masters', 'rtoMaster'] as const,
}

// ============ FORM DEFAULTS ============

export const RTO_MASTER_DEFAULT_VALUES = {
    rtolocationcode: '',
    rtolocationname: '',
    rtoregcode: '',
    irdaizone1: '',
    irdaizone2: '',
    addressline1: '',
    addressline2: '',
    addressline3: '',
    pincode: '',
    citycode: '',
    statecode: '',
    statename: '',
    countrycode: '',
} as const

// ============ TABLE CONFIG ============

export const RTO_MASTER_TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableArrowReorder: false,
    enableSequenceInput: false,
    enableSearch: false,
    enableSave: false,
    enablePagination: true,
    enableSort: true,
}

export const RTO_MASTER_PAGINATION = {
    type: 'arrowpage' as const,
    pageSize: 10,
    pageSizeOptions: [10, 25, 50],
}
