import type { IDraggableTableConfig } from '@/components/ui'

// ============ DATABASE CONSTANTS ============

export const FUND_MASTER_TABLE_NAME = 'fundmaster'
export const FUND_MASTER_DATABASE_NAME = 'productconfig'
export const FUND_MASTER_APP_CODE = 'INSURANCEAPP'

// ============ QUERY KEYS ============

export const FUND_MASTER_QUERY_KEYS = {
    /** Used in FundMasterTab (Masters page) */
    masters: ['config', 'masters', 'fundMaster'] as const,
    /** Used in useFundMapping hook */
    fundMapping: ['config', 'fundMapping'] as const,
    fundMaster: ['config', 'fundMapping', 'fundMaster'] as const,
    fundRule: (productId: number | string, fundstrategycode: string) =>
        [
            'config',
            'fundMapping',
            'fundRule',
            productId,
            fundstrategycode,
        ] as const,
    getFundRule: (productId: number, fundstrategycode: string) =>
        [
            'config',
            'fundMapping',
            'getFundRule',
            productId,
            fundstrategycode,
        ] as const,
    productFundMap: (fundstrategycode: string) =>
        ['config', 'fundMapping', 'productFundMap', fundstrategycode] as const,
}

// ============ FORM DEFAULTS ============

export const FUND_MASTER_DEFAULT_VALUES = {
    fundcode: '',
    fundname: '',
    fundtype: '',
} as const

// ============ TABLE CONFIG ============

export const FUND_MASTER_TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableArrowReorder: false,
    enableSequenceInput: false,
    enableSearch: false,
    enableSave: false,
    enablePagination: true,
    enableSort: true,
}

export const FUND_MASTER_SEARCH_KEYS = [
    'fundname',
    'fundcode',
    'fundtype',
] as const

export const FUND_MASTER_PAGINATION = {
    type: 'arrowpage' as const,
    pageSize: 10,
    pageSizeOptions: [10, 25, 50],
}
