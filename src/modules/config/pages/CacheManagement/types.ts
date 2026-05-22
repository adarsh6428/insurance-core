// ============ CACHE STATS DASHBOARD TYPES ============
// Property names match the API's all-lowercase convention

export interface ICacheServiceStat {
    servicename: string
    keycount: number
    sizeformatted: string
    utilizationpercent: number
}

export interface ICacheTableStat {
    tablename: string
    servicename: string
    keycount: number
    sizeformatted: string
}

export interface ICacheSchemaStat {
    schemaname: string
    servicename: string
    tablecount: number
    keycount: number
    sizeformatted: string
}

export interface ICacheTopKey {
    key: string
    tablename: string
    servicename: string
    sizeformatted: string
}

export interface ICacheBrowseItem {
    key: string
    tablename: string
    servicename: string
    sizeformatted: string
}

export interface ICacheOverall {
    totalsizeformatted: string
    totalsizebytes: number
    totalkeys: number
    servicecount: number
    keylimitperservice: number
    defaultexpiryminutes: number
    cachingenabled: boolean
}

export interface ICacheAllStats {
    overall: ICacheOverall
    byservice: ICacheServiceStat[]
    bytable: ICacheTableStat[]
    byschema: ICacheSchemaStat[]
}

export interface ICacheOrphanStats {
    totalorphans: number
    totalsizeformatted: string
}

export interface ICacheBrowseResponse {
    keys: ICacheBrowseItem[]
    totalpages: number
    page: number
    totalcount: number
}

export interface ICacheKeyDetail {
    key: string
    servicename: string
    tablename: string
    sizeformatted: string
    sizebytes: number
    valuetype: string
    itemcount: number | null
    valuepreview: string
}

export interface ICacheClearResult {
    keyscleared: number
    bytesfreedformatted: string
}

export type MainTab = 'monitor' | 'browse' | 'manage'
export type MonitorSubTab = 'services' | 'tables' | 'schemas' | 'topkeys'

// ============ COMPONENT PROP INTERFACES ============

export interface IConfirmAction {
    message: string
    onConfirm: () => Promise<void>
}

export interface IMonitorTabProps {
    monitorSubTab: MonitorSubTab
    setMonitorSubTab: (tab: MonitorSubTab) => void
    byService: ICacheServiceStat[]
    byTable: ICacheTableStat[]
    bySchema: ICacheSchemaStat[]
    topKeys: ICacheTopKey[]
    isLoadingAll: boolean
    isLoadingTopKeys: boolean
    refreshAll: () => void
    handleShowKeyDetail: (key: string, service: string) => void
    handleDeleteKey: (key: string, service: string) => Promise<void>
    setConfirmAction: (action: IConfirmAction) => void
}

export interface IBrowseTabProps {
    browseService: string
    setBrowseService: (v: string) => void
    browseTable: string
    setBrowseTable: (v: string) => void
    browsePattern: string
    setBrowsePattern: (v: string) => void
    browseSort: string
    setBrowseSort: (v: string) => void
    browseResults: ICacheBrowseItem[]
    browseTotalPages: number
    browseTotalCount: number
    browsePage: number
    browseTableOptions: string[]
    serviceOptions: { label: string; value: string }[]
    isLoadingBrowse: boolean
    handleBrowse: (page: number) => void
    handleShowKeyDetail: (key: string, service: string) => void
    handleDeleteKey: (key: string, service: string) => Promise<void>
    setConfirmAction: (action: IConfirmAction) => void
}

export interface IManageTabProps {
    orphanStats: ICacheOrphanStats
    serviceOptions: { label: string; value: string }[]
    clearService: string
    setClearService: (v: string) => void
    clearTableService: string
    setClearTableService: (v: string) => void
    clearTableName: string
    setClearTableName: (v: string) => void
    clearPatternService: string
    setClearPatternService: (v: string) => void
    clearPattern: string
    setClearPattern: (v: string) => void
    handleClearService: () => Promise<void>
    handleClearByTable: () => Promise<void>
    handleClearByPattern: () => Promise<void>
    handleCleanupOrphans: () => Promise<void>
    handleClearAll: () => Promise<void>
    setConfirmAction: (action: IConfirmAction) => void
}

export interface IKeyDetailModalProps {
    isOpen: boolean
    isLoading: boolean
    keyDetail: ICacheKeyDetail | null
    onClose: () => void
    onDelete: (key: string, service: string) => void
}
