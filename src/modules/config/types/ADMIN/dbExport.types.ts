export type ExportType = 'ALL' | 'TABLE' | 'CHANGELOG'

export type DBExportTab =
    | 'data-changes'
    | 'full-schema'
    | 'schema-changes'
    | 'deployment-log'

export type QuickPreset = { label: string; days: number }

export interface IFilterField {
    value: string | string[]
    allowNull: boolean
}

export interface IDropdownOption {
    label: string
    value: string
    meta?: Record<string, unknown>
}

export interface IDataChangesFilters {
    regcode: IFilterField
    companyCode: IFilterField
    lob: IFilterField
    subLob: IFilterField
    transactionCode: IFilterField
    productId: IFilterField
    riderId: IFilterField
    proposalId: IFilterField
    module: IFilterField
    moduleFormCode: IFilterField
    stepCode: IFilterField
    calcStep: IFilterField
    schemaName: string | string[]
    apiCode: IFilterField
    isSingleFile: boolean
    exportType: ExportType
    fromDate: string
    toDate: string
}

export interface IFullSchemaFilters {
    regcode: IFilterField
    companyCode: IFilterField
    lob: IFilterField
    subLob: IFilterField
    transactionCode: IFilterField
    productId: IFilterField
    riderId: IFilterField
    proposalId: IFilterField
    module: IFilterField
    moduleFormCode: IFilterField
    stepCode: IFilterField
    calcStep: IFilterField
    data: string
    schemaName: string | string[]
    allTable: boolean
    apiCode: IFilterField
    isSingleFile: boolean
}

export interface IDeploymentEntry {
    id: number
    deploymenttype: string
    deploymentstatus: string
    filterid: string
    deploymenterror: string | null
    addeddate: string
    addedby: string
    updateddate: string | null
    updatedby: string | null
    regcode: string
    isdeleted: boolean
}

export interface IDBExportDropdownOptions {
    regcodeOptions: IDropdownOption[]
    companyOptions: IDropdownOption[]
    lobOptions: IDropdownOption[]
    sublobOptions: IDropdownOption[]
    schemaNameOptions: IDropdownOption[]
    proposalIdOptions: IDropdownOption[]
    calcStepOptions: IDropdownOption[]
    apiOptions: IDropdownOption[]
    transactionCodeOptions: IDropdownOption[]
    stepCodeOptions: IDropdownOption[]
    moduleFormCodeOptions: IDropdownOption[]
    productOptions: IDropdownOption[]
    moduleOptions: IDropdownOption[]
    dataOptions: IDropdownOption[]
    isLoading: boolean
}

export interface ISectionHeaderProps {
    icon: React.ReactNode
    title: string
    subtitle?: string
    badge?: number
    collapsible?: boolean
    isExpanded?: boolean
    onToggle?: () => void
    action?: React.ReactNode
}

export interface ISchemaDownloadParams {
    fromDate: string
    toDate: string
    schemaName: string[]
    isSingleFile: boolean
}

export interface ISchemaChangesTabProps {
    dropdownOptions: IDBExportDropdownOptions
    onDownload: (params: ISchemaDownloadParams) => Promise<void>
    isDownloadingDDL: boolean
}

export interface IDBModifiedTableItem {
    id: number
    schemaname: string
    tablename: string
    ismodify: boolean
    changecolumnjson: string | null
    /** Present only when exportType is CHANGELOG — identifies who last modified the record */
    lastupdatedby: string | null
}

export interface IDataChangesTabProps {
    filters: IDataChangesFilters
    dropdownOptions: IDBExportDropdownOptions
    isDownloading: boolean
    isDeploying: boolean
    isFetchingData: boolean
    fetchedData: IDBModifiedTableItem[]
    onFilterChange: (
        field: keyof IDataChangesFilters,
        value:
            | string
            | string[]
            | boolean
            | { value: string | string[]; allowNull: boolean }
    ) => void
    onExportTypeChange: (type: ExportType) => void
    onFetchData: () => void
    onDownloadScript: (selectedRows: IDBModifiedTableItem[]) => void
    onDirectDeploy: (
        selectedRows: IDBModifiedTableItem[],
        deploymentServer: string,
        onSuccess?: () => void
    ) => void
}

// Props for the FullSchemaDownloadTab — receives API state from the parent hook
export interface IFullSchemaDownloadTabProps {
    dropdownOptions: IDBExportDropdownOptions
    // Data fetched when allTable switch is ON (isalltable: true)
    isFetchingFullSchema: boolean
    fullSchemaFetchedData: IDBModifiedTableItem[]
    // Called with current filters when the allTable switch is toggled ON
    onFetchFullSchemaData: (filters: IFullSchemaFilters) => Promise<void>
    // Download Table Script button — true while the download API call is in-flight
    isDownloading: boolean
    // Called with current tab filters + user-selected rows on download click
    onDownloadScript: (
        filters: IFullSchemaFilters,
        selectedRows: IDBModifiedTableItem[]
    ) => Promise<void>
}
