import { useState, useCallback } from 'react'
import type {
    IDataChangesFilters,
    IFilterField,
    IFullSchemaFilters,
    DBExportTab,
    ExportType,
    IDBExportDropdownOptions,
    IDeploymentEntry,
    ISchemaDownloadParams,
    IDBModifiedTableItem,
} from '@modules/config/types/ADMIN/dbExport.types'
import { useDBExportFieldMasters } from '@modules/config/hooks/ADMIN/useDBExportFieldMasters'
import { useAuthStore } from '@/store/authStore'
import apiClient from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { downloadBase64File } from '@/modules/config/utils/downloadBase64File'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/context/LanguageContext'

const DEFAULT_FILTER_FIELD = { value: '', allowNull: false }

const DEFAULT_FILTERS: IDataChangesFilters = {
    regcode: { value: '', allowNull: false },
    companyCode: DEFAULT_FILTER_FIELD,
    lob: DEFAULT_FILTER_FIELD,
    subLob: DEFAULT_FILTER_FIELD,
    transactionCode: DEFAULT_FILTER_FIELD,
    productId: DEFAULT_FILTER_FIELD,
    riderId: DEFAULT_FILTER_FIELD,
    proposalId: DEFAULT_FILTER_FIELD,
    module: DEFAULT_FILTER_FIELD,
    moduleFormCode: DEFAULT_FILTER_FIELD,
    stepCode: DEFAULT_FILTER_FIELD,
    calcStep: DEFAULT_FILTER_FIELD,
    schemaName: 'All', // 'All' is the sentinel → API receives null (means all schemas)
    apiCode: DEFAULT_FILTER_FIELD,
    isSingleFile: true,
    exportType: 'CHANGELOG',
    fromDate: '',
    toDate: `${new Date().toISOString().split('T')[0]} 23:59:00`,
}

interface IUseDBExportReturn {
    activeTab: DBExportTab
    setActiveTab: (tab: DBExportTab) => void
    filters: IDataChangesFilters
    dropdownOptions: IDBExportDropdownOptions
    isDownloading: boolean
    isDeploying: boolean
    isDownloadingDDL: boolean
    isFetchingData: boolean
    fetchedData: IDBModifiedTableItem[]
    handleFilterChange: (
        field: keyof IDataChangesFilters,
        value:
            | string
            | string[]
            | boolean
            | { value: string | string[]; allowNull: boolean }
    ) => void
    handleExportTypeChange: (type: ExportType) => void
    handleFetchData: () => Promise<void>
    handleDownloadScript: (selectedRows: IDBModifiedTableItem[]) => void
    handleDirectDeploy: (
        selectedRows: IDBModifiedTableItem[],
        deploymentServer: string,
        onSuccess?: () => void
    ) => void
    handleDownloadDDLScript: (params: ISchemaDownloadParams) => Promise<void>
    deploymentLogs: IDeploymentEntry[]
    isLoadingDeploymentLog: boolean
    fetchDeploymentLog: () => Promise<void>
    // ── Full Schema Download ─────────────────────────────────────────────────
    isFetchingFullSchema: boolean
    fullSchemaFetchedData: IDBModifiedTableItem[]
    fetchFullSchemaData: (filters: IFullSchemaFilters) => Promise<void>
    isDownloadingFullSchema: boolean
    handleFullSchemaDownloadScript: (
        filters: IFullSchemaFilters,
        selectedRows: IDBModifiedTableItem[]
    ) => Promise<void>
}

const useDBExport = (): IUseDBExportReturn => {
    const { t } = useTranslation()
    const regcode = useAuthStore((s) => s.selectedConfig.regcode)
    const user = useAuthStore((s) => s.user)

    const [activeTab, setActiveTab] = useState<DBExportTab>('data-changes')
    const [filters, setFilters] = useState<IDataChangesFilters>(() => ({
        ...DEFAULT_FILTERS,
        regcode: { value: regcode, allowNull: false },
    }))
    const [isDownloading, setIsDownloading] = useState(false)
    const [isDeploying, setIsDeploying] = useState(false)
    const [isDownloadingDDL, setIsDownloadingDDL] = useState(false)
    const [isFetchingData, setIsFetchingData] = useState(false)
    const [fetchedData, setFetchedData] = useState<IDBModifiedTableItem[]>([])
    const [deploymentLogs, setDeploymentLogs] = useState<IDeploymentEntry[]>([])
    const [isLoadingDeploymentLog, setIsLoadingDeploymentLog] = useState(false)

    // ── Full Schema Download state ───────────────────────────────────────────
    const [isFetchingFullSchema, setIsFetchingFullSchema] = useState(false)
    const [fullSchemaFetchedData, setFullSchemaFetchedData] = useState<
        IDBModifiedTableItem[]
    >([])
    const [isDownloadingFullSchema, setIsDownloadingFullSchema] =
        useState(false)

    const dropdownOptions = useDBExportFieldMasters()

    const handleFilterChange = useCallback(
        (
            field: keyof IDataChangesFilters,
            value:
                | string
                | string[]
                | boolean
                | { value: string | string[]; allowNull: boolean }
        ) => {
            setFilters((prev: IDataChangesFilters) => {
                const next = { ...prev, [field]: value }
                // Cascade resets
                if (field === 'lob') next.subLob = DEFAULT_FILTER_FIELD
                if (field === 'module')
                    next.moduleFormCode = DEFAULT_FILTER_FIELD
                return next
            })
        },
        []
    )

    const handleExportTypeChange = useCallback((type: ExportType) => {
        setFilters((prev: IDataChangesFilters) => ({
            ...prev,
            exportType: type,
        }))
    }, [])

    const handleFetchData = useCallback(async () => {
        const currentFilters = filters
        if (!currentFilters.fromDate) {
            toast.error(
                t(
                    'config.dbExport.toast.fromDateRequired',
                    'From Date is required.'
                )
            )
            return
        }
        if (!currentFilters.toDate) {
            toast.error(
                t(
                    'config.dbExport.toast.toDateRequired',
                    'To Date is required.'
                )
            )
            return
        }

        setIsFetchingData(true)
        setFetchedData([])
        try {
            // Normalize schemaName.
            // 'All' (the sentinel default) and empty → null (API: all schemas).
            // Any real selection → join with comma.
            const rawSchema = currentFilters.schemaName
            const joinedSchema = Array.isArray(rawSchema)
                ? rawSchema.join(',')
                : (rawSchema as string) || ''
            const schemaValue =
                !joinedSchema || joinedSchema.toLowerCase() === 'all'
                    ? null
                    : joinedSchema

            // fromDate/toDate already contain datetime strings ("YYYY-MM-DD HH:mm:ss")
            // from the DatePicker with enableTime — pass directly to the API
            const innerRequest: Record<string, unknown> = {
                isalltable: false,
                exporttype: currentFilters.exportType,
                fromdate: currentFilters.fromDate,
                todate: currentFilters.toDate,
                schemaname: { value: schemaValue },
            }

            const filterMappings: Array<{
                stateKey: keyof IDataChangesFilters
                apiKey: string
            }> = [
                { stateKey: 'regcode', apiKey: 'regcode' },
                { stateKey: 'companyCode', apiKey: 'companycode' },
                { stateKey: 'lob', apiKey: 'lob' },
                { stateKey: 'subLob', apiKey: 'sublob' },
                { stateKey: 'transactionCode', apiKey: 'transactioncode' },
                { stateKey: 'calcStep', apiKey: 'calcstep' },
                { stateKey: 'productId', apiKey: 'productid' },
                { stateKey: 'riderId', apiKey: 'riderid' },
                { stateKey: 'proposalId', apiKey: 'keywordgroupid' },
                { stateKey: 'apiCode', apiKey: 'apicode' },
                { stateKey: 'stepCode', apiKey: 'stepcode' },
                { stateKey: 'module', apiKey: 'module' },
                { stateKey: 'moduleFormCode', apiKey: 'moduleformcode' },
            ]

            for (const { stateKey, apiKey } of filterMappings) {
                const field = currentFilters[stateKey] as IFilterField
                const val = field?.value
                const isEmpty = Array.isArray(val)
                    ? val.length === 0
                    : val === '' || val === null || val === undefined
                if (!isEmpty) {
                    innerRequest[apiKey] = {
                        value: Array.isArray(val) ? val.join(',') : val,
                    }
                }
            }

            const payload = { jsonparam: JSON.stringify(innerRequest) }
            const response = await apiClient.post(
                API_ENDPOINTS.COMMON.GET_DB_MODIFIED_TABLE,
                payload
            )
            setFetchedData(response?.data?.response || [])
        } catch {
            toast.error(
                t(
                    'config.dbExport.toast.fetchFailed',
                    'Failed to fetch data. Please try again.'
                )
            )
        } finally {
            setIsFetchingData(false)
        }
    }, [filters, t])

    const handleDownloadScript = useCallback(
        async (selectedRows: IDBModifiedTableItem[]) => {
            const { exportType, fromDate, toDate, isSingleFile, schemaName } =
                filters

            // Validate: for TABLE / CHANGELOG at least one row must be selected
            if (exportType !== 'ALL' && selectedRows.length === 0) {
                toast.error(
                    t('config.dbExport.toast.selectData', 'Please select data')
                )
                return
            }

            // Derive exporttype / exportid / tablename from selection
            const selectedTableNames = selectedRows
                .map((r) => r.tablename)
                .join(',')
            const selectedTableIds = selectedRows
                .map((r) => String(r.id))
                .join(',')

            let exporttype: string
            let exportid: string
            let tablename: string

            if (exportType === 'ALL') {
                exporttype = 'ALL'
                exportid = ''
                tablename = ''
            } else if (exportType === 'TABLE') {
                exporttype = 'TABLE'
                exportid = ''
                tablename = selectedTableNames
            } else {
                // CHANGELOG
                exporttype = 'CHANGELOG'
                exportid = selectedTableIds
                tablename = ''
            }

            // Build the inner request — fromDate/toDate already contain datetime strings
            const innerRequest: Record<string, unknown> = {
                fromdate: fromDate,
                todate: toDate,
                isdependencyincluded: { value: true },
                tabtype: { value: 'CHANGE' },
                issinglefile: { value: isSingleFile },
                backuptype: { value: 'ROLLBACK' },
                exporttype: { value: exporttype },
            }

            // exportid / tablename only when non-empty
            if (exportid) innerRequest.exportid = { value: exportid }
            if (tablename) innerRequest.tablename = { value: tablename }

            // schemaName — 'All' sentinel and empty both mean "all schemas" → omit from request
            const rawSchema = schemaName
            const joinedSchemaDs = Array.isArray(rawSchema)
                ? rawSchema.join(',')
                : (rawSchema as string) || ''
            const schemaValueDs =
                !joinedSchemaDs || joinedSchemaDs.toLowerCase() === 'all'
                    ? null
                    : joinedSchemaDs
            if (schemaValueDs)
                innerRequest.schemaname = { value: schemaValueDs }

            // Optional filter fields — skip when empty (same logic as handleFetchData)
            const filterMappings: Array<{
                stateKey: keyof IDataChangesFilters
                apiKey: string
            }> = [
                { stateKey: 'regcode', apiKey: 'regcode' },
                { stateKey: 'companyCode', apiKey: 'companycode' },
                { stateKey: 'lob', apiKey: 'lob' },
                { stateKey: 'subLob', apiKey: 'sublob' },
                { stateKey: 'transactionCode', apiKey: 'transactioncode' },
                { stateKey: 'calcStep', apiKey: 'calcstep' },
                { stateKey: 'productId', apiKey: 'productid' },
                { stateKey: 'riderId', apiKey: 'riderid' },
                { stateKey: 'proposalId', apiKey: 'keywordgroupid' },
                { stateKey: 'apiCode', apiKey: 'apicode' },
                { stateKey: 'stepCode', apiKey: 'stepcode' },
                { stateKey: 'module', apiKey: 'module' },
                { stateKey: 'moduleFormCode', apiKey: 'moduleformcode' },
            ]

            for (const { stateKey, apiKey } of filterMappings) {
                const field = filters[stateKey] as IFilterField
                const val = field?.value
                const isEmpty = Array.isArray(val)
                    ? val.length === 0
                    : val === '' || val === null || val === undefined
                if (!isEmpty) {
                    innerRequest[apiKey] = {
                        value: Array.isArray(val) ? val.join(',') : val,
                        includenull: field.allowNull ? true : null,
                    }
                }
            }

            const payload = {
                jsonparam: JSON.stringify(innerRequest),
                addedby: user?.id || user?.email || '',
            }

            setIsDownloading(true)
            try {
                const response = await apiClient.post(
                    API_ENDPOINTS.COMMON.DOWNLOAD_SCRIPT,
                    payload
                )
                const responseData = response?.data?.response
                const base64Data: string = responseData?.data
                const filename: string = responseData?.filename || 'Scripts.zip'
                const mimeType: string =
                    responseData?.fileextention || 'application/zip'

                if (base64Data) {
                    downloadBase64File(base64Data, filename, mimeType)
                    toast.success(
                        t(
                            'config.dbExport.toast.downloadSuccess',
                            'Script downloaded successfully'
                        )
                    )
                } else {
                    toast.error(
                        t(
                            'config.dbExport.toast.noDataReceived',
                            'No data received from server'
                        )
                    )
                }
            } catch {
                toast.error(
                    t(
                        'config.dbExport.toast.downloadFailed',
                        'Failed to download script. Please try again.'
                    )
                )
            } finally {
                setIsDownloading(false)
            }
        },
        [filters, user, t]
    )

    const handleDirectDeploy = useCallback(
        async (
            selectedRows: IDBModifiedTableItem[],
            deploymentServer: string,
            onSuccess?: () => void
        ) => {
            const { exportType, fromDate, toDate, isSingleFile, schemaName } =
                filters

            // Validate: for TABLE / CHANGELOG at least one row must be selected
            if (exportType !== 'ALL' && selectedRows.length === 0) {
                toast.error(
                    t('config.dbExport.toast.selectData', 'Please select data')
                )
                return
            }

            // Derive exporttype / exportid / tablename from selection
            const selectedTableNames = selectedRows
                .map((r) => r.tablename)
                .join(',')
            const selectedTableIds = selectedRows
                .map((r) => String(r.id))
                .join(',')

            let exporttype: string
            let exportid: string
            let tablename: string

            if (exportType === 'ALL') {
                exporttype = 'ALL'
                exportid = ''
                tablename = ''
            } else if (exportType === 'TABLE') {
                exporttype = 'TABLE'
                exportid = ''
                tablename = selectedTableNames
            } else {
                // CHANGELOG
                exporttype = 'CHANGELOG'
                exportid = selectedTableIds
                tablename = ''
            }

            // Build the inner request — fromDate/toDate already contain datetime strings
            const innerRequest: Record<string, unknown> = {
                fromdate: fromDate,
                todate: toDate,
                isdependencyincluded: { value: true },
                tabtype: { value: 'CHANGE' },
                issinglefile: { value: isSingleFile },
                backuptype: { value: 'ROLLBACK' },
                exporttype: { value: exporttype },
            }

            // exportid / tablename only when non-empty
            if (exportid) innerRequest.exportid = { value: exportid }
            if (tablename) innerRequest.tablename = { value: tablename }

            // schemaName — 'All' sentinel and empty both mean "all schemas" → omit
            const rawSchema = schemaName
            const joinedSchema = Array.isArray(rawSchema)
                ? rawSchema.join(',')
                : (rawSchema as string) || ''
            const schemaValueDd =
                !joinedSchema || joinedSchema.toLowerCase() === 'all'
                    ? null
                    : joinedSchema
            if (schemaValueDd)
                innerRequest.schemaname = { value: schemaValueDd }

            // Optional filter fields — skip when empty
            const filterMappings: Array<{
                stateKey: keyof IDataChangesFilters
                apiKey: string
            }> = [
                { stateKey: 'regcode', apiKey: 'regcode' },
                { stateKey: 'companyCode', apiKey: 'companycode' },
                { stateKey: 'lob', apiKey: 'lob' },
                { stateKey: 'subLob', apiKey: 'sublob' },
                { stateKey: 'transactionCode', apiKey: 'transactioncode' },
                { stateKey: 'calcStep', apiKey: 'calcstep' },
                { stateKey: 'productId', apiKey: 'productid' },
                { stateKey: 'riderId', apiKey: 'riderid' },
                { stateKey: 'proposalId', apiKey: 'keywordgroupid' },
                { stateKey: 'apiCode', apiKey: 'apicode' },
                { stateKey: 'stepCode', apiKey: 'stepcode' },
                { stateKey: 'module', apiKey: 'module' },
                { stateKey: 'moduleFormCode', apiKey: 'moduleformcode' },
            ]

            for (const { stateKey, apiKey } of filterMappings) {
                const field = filters[stateKey] as IFilterField
                const val = field?.value
                const isEmpty = Array.isArray(val)
                    ? val.length === 0
                    : val === '' || val === null || val === undefined
                if (!isEmpty) {
                    innerRequest[apiKey] = {
                        value: Array.isArray(val) ? val.join(',') : val,
                        includenull: field.allowNull ? true : null,
                    }
                }
            }

            const payload = {
                jsonparam: JSON.stringify(innerRequest),
                addedby: user?.id || user?.email || '',
                deploymentserver: deploymentServer,
            }

            setIsDeploying(true)
            try {
                await apiClient.post(
                    API_ENDPOINTS.COMMON.DIRECT_DEPLOYMENT,
                    payload
                )
                toast.success(
                    t(
                        'config.dbExport.toast.directDeploySuccess',
                        'Direct Deploy Success'
                    )
                )
                onSuccess?.()
            } catch (error: unknown) {
                const errorMessage =
                    error instanceof Error ? error.message : 'Unknown error'
                toast.error(
                    t(
                        'config.dbExport.toast.directDeployFailed',
                        `Direct Deploy Failed: ${errorMessage}`
                    )
                )
            } finally {
                setIsDeploying(false)
            }
        },
        [filters, user, t]
    )

    const handleDownloadDDLScript = useCallback(
        async ({
            fromDate,
            toDate,
            schemaName,
            isSingleFile,
        }: ISchemaDownloadParams) => {
            setIsDownloadingDDL(true)
            try {
                // fromDate/toDate already contain datetime strings from DatePicker with enableTime
                const payload = {
                    fromeventtime: fromDate,
                    toeventtime: toDate,
                    schemaname:
                        schemaName.length > 0 ? schemaName.join(',') : null,
                    issinglefile: isSingleFile,
                    changetype: 'DDL',
                    addedby: user?.id || user?.email || '',
                }
                const response = await apiClient.post(
                    API_ENDPOINTS.COMMON.DOWNLOAD_DDL_SCRIPT,
                    payload
                )
                const responseData = response?.data?.response
                const base64Data: string = responseData?.data
                const filename: string =
                    responseData?.filename || 'DownLoadDDL.zip'
                const mimeType: string =
                    responseData?.fileextention || 'application/zip'
                if (base64Data) {
                    downloadBase64File(base64Data, filename, mimeType)
                    toast.success(
                        t(
                            'config.dbExport.toast.ddlDownloadSuccess',
                            'DDL script downloaded successfully'
                        )
                    )
                } else {
                    toast.error(
                        t(
                            'config.dbExport.toast.noDataReceived',
                            'No data received from server'
                        )
                    )
                }
            } catch {
                toast.error(
                    t(
                        'config.dbExport.toast.ddlDownloadFailed',
                        'Failed to download DDL script. Please try again.'
                    )
                )
            } finally {
                setIsDownloadingDDL(false)
            }
        },
        [user]
    )

    const fetchDeploymentLog = useCallback(async () => {
        setIsLoadingDeploymentLog(true)
        try {
            const response = await apiClient.get(
                API_ENDPOINTS.COMMON.GET_DEPLOYMENT_LOG
            )
            setDeploymentLogs(response?.data?.response || [])
        } finally {
            setIsLoadingDeploymentLog(false)
        }
    }, [])

    // ── Full Schema Download — Download Script ───────────────────────────────
    // Called when the "Download Table Script" button is clicked.
    // tabtype is always "FULL"; generatetype comes from the Data dropdown.
    // schemaname is always sent (null when "All" selected).
    // tablename is only included when specific rows are selected.
    // No param field is sent — only jsonparam.
    const handleFullSchemaDownloadScript = useCallback(
        async (
            fullSchemaFilters: IFullSchemaFilters,
            selectedRows: IDBModifiedTableItem[]
        ) => {
            // Validate: Data dropdown (generatetype) is required
            if (!fullSchemaFilters.data) {
                toast.error(
                    t(
                        'config.dbExport.toast.dataRequired',
                        'Please select a Data type (DDL / DML / ALL) before downloading.'
                    )
                )
                return
            }

            // Comma-separated table names from the user-selected rows
            const combinedTableNames = selectedRows
                .map((r) => r.tablename)
                .join(',')

            // schemaname: 'All' sentinel and empty both map to null (API: all schemas)
            const rawSchema = fullSchemaFilters.schemaName
            const joinedSchema = Array.isArray(rawSchema)
                ? rawSchema.join(',')
                : (rawSchema as string) || ''
            const schemaValue =
                !joinedSchema || joinedSchema.toLowerCase() === 'all'
                    ? null
                    : joinedSchema

            // Build the inner request — static fields first
            const innerRequest: Record<string, unknown> = {
                isdependencyincluded: { value: true },
                issinglefile: { value: fullSchemaFilters.isSingleFile },
                backuptype: { value: 'ROLLBACK' },
                tabtype: { value: 'FULL' },
                generatetype: { value: fullSchemaFilters.data },
                schemaname: { value: schemaValue },
            }

            // tablename is only added when specific rows are selected
            if (combinedTableNames) {
                innerRequest.tablename = { value: combinedTableNames }
            }

            // Optional filter fields — only included when non-empty
            const filterMappings: Array<{
                stateKey: keyof IFullSchemaFilters
                apiKey: string
            }> = [
                { stateKey: 'regcode', apiKey: 'regcode' },
                { stateKey: 'companyCode', apiKey: 'companycode' },
                { stateKey: 'lob', apiKey: 'lob' },
                { stateKey: 'subLob', apiKey: 'sublob' },
                { stateKey: 'transactionCode', apiKey: 'transactioncode' },
                { stateKey: 'calcStep', apiKey: 'calcstep' },
                { stateKey: 'productId', apiKey: 'productid' },
                { stateKey: 'riderId', apiKey: 'riderid' },
                { stateKey: 'proposalId', apiKey: 'keywordgroupid' },
                { stateKey: 'apiCode', apiKey: 'apicode' },
                { stateKey: 'stepCode', apiKey: 'stepcode' },
                { stateKey: 'module', apiKey: 'module' },
                { stateKey: 'moduleFormCode', apiKey: 'moduleformcode' },
            ]

            for (const { stateKey, apiKey } of filterMappings) {
                const field = fullSchemaFilters[stateKey] as IFilterField
                const val = field?.value
                const isEmpty = Array.isArray(val)
                    ? val.length === 0
                    : val === '' || val === null || val === undefined
                if (!isEmpty) {
                    innerRequest[apiKey] = {
                        value: Array.isArray(val) ? val.join(',') : val,
                        includenull: field.allowNull ? true : null,
                    }
                }
            }

            // Payload — no param field per spec
            const payload = { jsonparam: JSON.stringify(innerRequest) }

            setIsDownloadingFullSchema(true)
            try {
                const response = await apiClient.post(
                    API_ENDPOINTS.COMMON.DOWNLOAD_SCRIPT,
                    payload
                )
                const responseData = response?.data?.response
                const base64Data: string = responseData?.data
                const filename: string = responseData?.filename || 'Scripts.zip'
                const mimeType: string =
                    responseData?.fileextention || 'application/zip'

                if (base64Data) {
                    downloadBase64File(base64Data, filename, mimeType)
                    toast.success(
                        t(
                            'config.dbExport.toast.downloadSuccess',
                            'Script downloaded successfully'
                        )
                    )
                } else {
                    toast.error(
                        t(
                            'config.dbExport.toast.noDataReceived',
                            'No data received from server'
                        )
                    )
                }
            } catch {
                toast.error(
                    t(
                        'config.dbExport.toast.downloadFailed',
                        'Failed to download script. Please try again.'
                    )
                )
            } finally {
                setIsDownloadingFullSchema(false)
            }
        },
        [t]
    )

    // ── Full Schema Download — API call (isalltable: true) ───────────────────
    // Called exclusively when the "All Table" switch is toggled ON.
    // Uses the same GET_DB_MODIFIED_TABLE endpoint as DataChanges but:
    //   - isalltable is always true
    //   - schemaname is always present (can be null)
    //   - No date range or exporttype fields
    const fetchFullSchemaData = useCallback(
        async (fullSchemaFilters: IFullSchemaFilters) => {
            setIsFetchingFullSchema(true)
            setFullSchemaFetchedData([])
            try {
                // schemaname is always required in the request body (value can be null)
                // When the selected value is "All" (any casing), pass null — the API
                // treats null schemaname as "all schemas".
                const rawSchema = fullSchemaFilters.schemaName
                const joinedSchema = Array.isArray(rawSchema)
                    ? rawSchema.length > 0
                        ? rawSchema.join(',')
                        : null
                    : rawSchema || null
                const schemaValue =
                    joinedSchema?.toLowerCase() === 'all' ? null : joinedSchema

                const innerRequest: Record<string, unknown> = {
                    isalltable: true,
                    schemaname: { value: schemaValue },
                }

                // Optional filter fields — only included when non-empty
                const filterMappings: Array<{
                    stateKey: keyof IFullSchemaFilters
                    apiKey: string
                }> = [
                    { stateKey: 'regcode', apiKey: 'regcode' },
                    { stateKey: 'companyCode', apiKey: 'companycode' },
                    { stateKey: 'lob', apiKey: 'lob' },
                    { stateKey: 'subLob', apiKey: 'sublob' },
                    { stateKey: 'transactionCode', apiKey: 'transactioncode' },
                    { stateKey: 'calcStep', apiKey: 'calcstep' },
                    { stateKey: 'productId', apiKey: 'productid' },
                    { stateKey: 'riderId', apiKey: 'riderid' },
                    { stateKey: 'proposalId', apiKey: 'keywordgroupid' },
                    { stateKey: 'apiCode', apiKey: 'apicode' },
                    { stateKey: 'stepCode', apiKey: 'stepcode' },
                    { stateKey: 'module', apiKey: 'module' },
                    { stateKey: 'moduleFormCode', apiKey: 'moduleformcode' },
                ]

                for (const { stateKey, apiKey } of filterMappings) {
                    const field = fullSchemaFilters[stateKey] as IFilterField
                    const val = field?.value
                    const isEmpty = Array.isArray(val)
                        ? val.length === 0
                        : val === '' || val === null || val === undefined
                    if (!isEmpty) {
                        innerRequest[apiKey] = {
                            value: Array.isArray(val) ? val.join(',') : val,
                        }
                    }
                }

                const payload = { jsonparam: JSON.stringify(innerRequest) }
                const response = await apiClient.post(
                    API_ENDPOINTS.COMMON.GET_DB_MODIFIED_TABLE,
                    payload
                )
                setFullSchemaFetchedData(response?.data?.response || [])
            } catch {
                toast.error(
                    t(
                        'config.dbExport.toast.fetchFailed',
                        'Failed to fetch data. Please try again.'
                    )
                )
            } finally {
                setIsFetchingFullSchema(false)
            }
        },
        [t]
    )

    return {
        activeTab,
        setActiveTab,
        filters,
        dropdownOptions,
        isDownloading,
        isDeploying,
        isDownloadingDDL,
        isFetchingData,
        fetchedData,
        handleFilterChange,
        handleExportTypeChange,
        handleFetchData,
        handleDownloadScript,
        handleDirectDeploy,
        handleDownloadDDLScript,
        deploymentLogs,
        isLoadingDeploymentLog,
        fetchDeploymentLog,
        // Full Schema Download
        isFetchingFullSchema,
        fullSchemaFetchedData,
        fetchFullSchemaData,
        isDownloadingFullSchema,
        handleFullSchemaDownloadScript,
    }
}

export { useDBExport }
