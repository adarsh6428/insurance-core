import type { IDraggableTableConfig } from '@/components/ui'

// ============ DATABASE CONSTANTS ============

export const RTO_CLUSTER_TABLE_NAME = 'motrtoclustermaster'
export const RTO_CLUSTER_DATABASE_NAME = 'productconfig'
export const RTO_CLUSTER_APP_CODE = 'INSURANCEAPP'

// ============ QUERY KEYS ============

export const RTO_CLUSTER_QUERY_KEYS = {
    masters: ['config', 'masters', 'rtoCluster'] as const,
}

// ============ FORM DEFAULTS ============

export const RTO_CLUSTER_DEFAULT_VALUES = {
    rtoclustercode: '',
    rtoclustername: '',
} as const

// ============ TABLE CONFIG ============

export const RTO_CLUSTER_TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableArrowReorder: false,
    enableSequenceInput: false,
    enableSearch: false,
    enableSave: false,
    enablePagination: true,
    enableSort: true,
}

export const RTO_CLUSTER_SEARCH_KEYS = [
    'rtoclustercode',
    'rtoclustername',
] as const

export const RTO_CLUSTER_PAGINATION = {
    type: 'arrowpage' as const,
    pageSize: 10,
    pageSizeOptions: [10, 25, 50],
}
