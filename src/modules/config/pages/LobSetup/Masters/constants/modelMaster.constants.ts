import type { IDraggableTableConfig } from '@/components/ui'

// ============ DATABASE CONSTANTS ============

export const MODEL_MASTER_TABLE_NAME = 'motmodelmaster'
export const MODEL_MASTER_DATABASE_NAME = 'productconfig'
export const MODEL_MASTER_APP_CODE = 'INSURANCEAPP'

// ============ QUERY KEYS ============

export const MODEL_MASTER_QUERY_KEYS = {
    masters: ['config', 'masters', 'modelMaster'] as const,
}

// ============ FORM DEFAULTS ============

export const MODEL_MASTER_DEFAULT_VALUES = {
    modelcode: '',
    modelname: '',
    makecode: '',
    makename: '',
} as const

// ============ TABLE CONFIG ============

export const MODEL_MASTER_TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableArrowReorder: false,
    enableSequenceInput: false,
    enableSearch: false,
    enableSave: false,
    enablePagination: true,
    enableSort: true,
}

export const MODEL_MASTER_PAGINATION = {
    type: 'arrowpage' as const,
    pageSize: 10,
    pageSizeOptions: [10, 25, 50],
}
