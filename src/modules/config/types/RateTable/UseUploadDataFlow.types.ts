export interface UseUploadDataFlowParams {
    ratetablename: string
    savedRateTableId?: string | number | null
    editingRateTable?: {
        ratetableid?: string | number
        ratetabledetailuid?: string | number
    } | null
    panelMode?: string
    editableby?: string
}
