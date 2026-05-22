import { useState, useCallback, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from '@/utils/toast'
import {
    getCacheStatsAll,
    getCacheStatsServices,
    getCacheStatsOrphans,
    getCacheStatsTopKeys,
    getCacheStatsTables,
    browseKeys as browseKeysApi,
    getKeyDetail as getKeyDetailApi,
    deleteCacheKey,
    deleteCacheService,
    deleteCacheByTable,
    deleteCacheByPattern,
    deleteCacheOrphans,
    deleteAllCaches,
} from '@/modules/config/services/cacheService'
import { getMsalInstance, LOGIN_SCOPES } from '@/config/msal'
import type {
    MainTab,
    MonitorSubTab,
    ICacheAllStats,
    ICacheOverall,
    ICacheServiceStat,
    ICacheTableStat,
    ICacheSchemaStat,
    ICacheTopKey,
    ICacheBrowseItem,
    ICacheBrowseResponse,
    ICacheOrphanStats,
    ICacheKeyDetail,
    ICacheClearResult,
} from '../types'

// ============ QUERY KEYS ============

const cacheStatsKeys = {
    all: ['cacheStats', 'all'] as const,
    services: ['cacheStats', 'services'] as const,
    orphans: ['cacheStats', 'orphans'] as const,
    topKeys: ['cacheStats', 'topKeys'] as const,
    browseTables: (service: string) =>
        ['cacheStats', 'browseTables', service] as const,
    browse: (params: Record<string, unknown>) =>
        ['cacheStats', 'browse', params] as const,
}

const defaultOverall: ICacheOverall = {
    totalsizeformatted: '-',
    totalsizebytes: 0,
    totalkeys: 0,
    servicecount: 0,
    keylimitperservice: 0,
    defaultexpiryminutes: 0,
    cachingenabled: false,
}

const defaultOrphans: ICacheOrphanStats = {
    totalorphans: 0,
    totalsizeformatted: '0 B',
}

// ============ HOOK ============

export const useCacheManagement = () => {
    const queryClient = useQueryClient()
    const [mainTab, setMainTab] = useState<MainTab>('monitor')
    const [monitorSubTab, setMonitorSubTab] =
        useState<MonitorSubTab>('services')

    // MSAL auth check
    const [isMsalAvailable, setIsMsalAvailable] = useState<boolean | null>(null)

    useEffect(() => {
        const checkMsal = async () => {
            try {
                const msalInstance = await getMsalInstance()
                await msalInstance.handleRedirectPromise()
                const accounts = msalInstance.getAllAccounts()
                setIsMsalAvailable(accounts?.length > 0)
            } catch {
                setIsMsalAvailable(false)
            }
        }
        checkMsal()
    }, [])

    const handleMsalLogin = useCallback(async () => {
        try {
            const msalInstance = await getMsalInstance()
            sessionStorage.setItem(
                'msal-cache-return',
                window.location.pathname
            )
            await msalInstance.loginRedirect(LOGIN_SCOPES)
        } catch {
            toast.error('Microsoft sign-in failed. Please try again.')
        }
    }, [])

    // Browse state
    const [browseService, setBrowseService] = useState('')
    const [browseTable, setBrowseTable] = useState('')
    const [browsePattern, setBrowsePattern] = useState('')
    const [browseSort, setBrowseSort] = useState('size')
    const [browsePage, setBrowsePage] = useState(1)
    const [browseParams, setBrowseParams] = useState<Record<
        string,
        unknown
    > | null>(null)

    // Manage state
    const [clearService, setClearService] = useState('')
    const [clearTableService, setClearTableService] = useState('')
    const [clearTableName, setClearTableName] = useState('')
    const [clearPatternService, setClearPatternService] = useState('')
    const [clearPattern, setClearPattern] = useState('')

    // Key detail modal state
    const [keyDetail, setKeyDetail] = useState<ICacheKeyDetail | null>(null)
    const [isKeyDetailOpen, setIsKeyDetailOpen] = useState(false)
    const [isKeyDetailLoading, setIsKeyDetailLoading] = useState(false)

    // ============ QUERIES ============

    const allStatsQuery = useQuery({
        queryKey: cacheStatsKeys.all,
        queryFn: getCacheStatsAll,
        enabled: isMsalAvailable === true,
        refetchOnWindowFocus: false,
    })

    const servicesQuery = useQuery({
        queryKey: cacheStatsKeys.services,
        queryFn: getCacheStatsServices,
        enabled: isMsalAvailable === true,
        refetchOnWindowFocus: false,
    })

    const orphansQuery = useQuery({
        queryKey: cacheStatsKeys.orphans,
        queryFn: getCacheStatsOrphans,
        enabled: isMsalAvailable === true,
        refetchOnWindowFocus: false,
    })

    const topKeysQuery = useQuery({
        queryKey: cacheStatsKeys.topKeys,
        queryFn: () => getCacheStatsTopKeys(20),
        enabled: isMsalAvailable === true,
        refetchOnWindowFocus: false,
    })

    // Browse tables dropdown — loads when browseService changes
    const browseTablesQuery = useQuery({
        queryKey: cacheStatsKeys.browseTables(browseService),
        queryFn: () => getCacheStatsTables(browseService),
        enabled: isMsalAvailable === true && !!browseService,
        refetchOnWindowFocus: false,
    })

    const browseQuery = useQuery({
        queryKey: cacheStatsKeys.browse(browseParams ?? {}),
        queryFn: () => browseKeysApi(browseParams ?? {}),
        enabled: browseParams !== null && isMsalAvailable === true,
        refetchOnWindowFocus: false,
    })

    // ============ DERIVED DATA ============

    // /all returns { overall, byservice, bytable, byschema }
    const allData = allStatsQuery.data as ICacheAllStats | undefined
    const overall: ICacheOverall = allData?.overall ?? defaultOverall
    const byService: ICacheServiceStat[] = allData?.byservice ?? []
    const byTable: ICacheTableStat[] = allData?.bytable ?? []
    const bySchema: ICacheSchemaStat[] = allData?.byschema ?? []

    const orphanStats: ICacheOrphanStats =
        (orphansQuery.data as ICacheOrphanStats) ?? defaultOrphans

    // Services API returns a plain string array
    const serviceNames: string[] = Array.isArray(servicesQuery.data)
        ? (servicesQuery.data as string[])
        : []

    const topKeys: ICacheTopKey[] = Array.isArray(topKeysQuery.data)
        ? (topKeysQuery.data as ICacheTopKey[])
        : []

    // Browse response: { keys, totalpages, page, totalcount }
    const browseData = browseQuery.data as ICacheBrowseResponse | undefined
    const browseResults: ICacheBrowseItem[] = browseData?.keys ?? []
    const browseTotalPages: number = browseData?.totalpages ?? 1
    const browseTotalCount: number = browseData?.totalcount ?? 0

    // Browse table options from /tables/{serviceName}
    const browseTableOptions: string[] = Array.isArray(browseTablesQuery.data)
        ? (browseTablesQuery.data as string[])
        : []

    const serviceOptions = serviceNames.map((s) => ({
        label: s,
        value: s,
    }))

    // ============ ACTIONS ============

    const refreshAll = useCallback(() => {
        queryClient.invalidateQueries({
            queryKey: ['cacheStats'],
            refetchType: 'all',
        })
    }, [queryClient])

    const handleBrowse = useCallback(
        (page = 1) => {
            setBrowsePage(page)
            setBrowseParams({
                servicename: browseService || undefined,
                tablename: browseTable || undefined,
                pattern: browsePattern || undefined,
                sortby: browseSort,
                sortdesc: true,
                page,
                pagesize: 50,
            })
        },
        [browseService, browseTable, browsePattern, browseSort]
    )

    const handleShowKeyDetail = useCallback(
        async (key: string, serviceName: string) => {
            setIsKeyDetailLoading(true)
            setIsKeyDetailOpen(true)
            try {
                const data = await getKeyDetailApi(serviceName, key)
                setKeyDetail(data as ICacheKeyDetail)
            } catch {
                toast.error('Failed to load key details')
                setIsKeyDetailOpen(false)
            } finally {
                setIsKeyDetailLoading(false)
            }
        },
        []
    )

    const handleCloseKeyDetail = useCallback(() => {
        setIsKeyDetailOpen(false)
        setKeyDetail(null)
    }, [])

    const handleDeleteKey = useCallback(
        async (key: string, serviceName: string) => {
            try {
                const result = (await deleteCacheKey(
                    serviceName,
                    key
                )) as ICacheClearResult
                if (result?.keyscleared != null) {
                    toast.success(
                        `Deleted key (${result.bytesfreedformatted} freed)`
                    )
                } else {
                    toast.success('Key deleted successfully')
                }
                refreshAll()
            } catch {
                toast.error('Failed to delete key')
            }
        },
        [refreshAll]
    )

    const handleClearService = useCallback(async () => {
        if (!clearService) {
            toast.error('Please select a service')
            return
        }
        try {
            const result = (await deleteCacheService(
                clearService
            )) as ICacheClearResult
            if (result?.keyscleared != null) {
                toast.success(
                    `Cleared ${result.keyscleared} keys (${result.bytesfreedformatted} freed)`
                )
            } else {
                toast.success(`Cache cleared for ${clearService}`)
            }
            setClearService('')
            refreshAll()
        } catch {
            toast.error('Failed to clear service cache')
        }
    }, [clearService, refreshAll])

    const handleClearByTable = useCallback(async () => {
        if (!clearTableName.trim()) {
            toast.error('Please enter a table name')
            return
        }
        try {
            const result = (await deleteCacheByTable(
                clearTableName.trim(),
                clearTableService || undefined
            )) as ICacheClearResult
            if (result?.keyscleared != null) {
                toast.success(
                    `Cleared ${result.keyscleared} keys (${result.bytesfreedformatted} freed)`
                )
            } else {
                toast.success(`Cache cleared for table: ${clearTableName}`)
            }
            setClearTableName('')
            setClearTableService('')
            refreshAll()
        } catch {
            toast.error('Failed to clear table cache')
        }
    }, [clearTableService, clearTableName, refreshAll])

    const handleClearByPattern = useCallback(async () => {
        if (!clearPatternService) {
            toast.error('Please select a service')
            return
        }
        if (!clearPattern.trim()) {
            toast.error('Please enter a pattern')
            return
        }
        try {
            const result = (await deleteCacheByPattern(
                clearPatternService,
                clearPattern.trim()
            )) as ICacheClearResult
            if (result?.keyscleared != null) {
                toast.success(
                    `Cleared ${result.keyscleared} keys (${result.bytesfreedformatted} freed)`
                )
            } else {
                toast.success('Pattern cache cleared successfully')
            }
            setClearPattern('')
            setClearPatternService('')
            refreshAll()
        } catch {
            toast.error('Failed to clear by pattern')
        }
    }, [clearPatternService, clearPattern, refreshAll])

    const handleCleanupOrphans = useCallback(async () => {
        try {
            const result = (await deleteCacheOrphans()) as ICacheClearResult
            if (result?.keyscleared != null) {
                toast.success(
                    `Cleaned up ${result.keyscleared} orphans (${result.bytesfreedformatted} freed)`
                )
            } else {
                toast.success('Orphaned keys cleaned up')
            }
            refreshAll()
        } catch {
            toast.error('Failed to cleanup orphans')
        }
    }, [refreshAll])

    const handleClearAll = useCallback(async () => {
        try {
            const result = (await deleteAllCaches()) as ICacheClearResult
            if (result?.keyscleared != null) {
                toast.success(
                    `Cleared ${result.keyscleared} keys (${result.bytesfreedformatted} freed)`
                )
            } else {
                toast.success('All caches cleared')
            }
            refreshAll()
        } catch {
            toast.error('Failed to clear all caches')
        }
    }, [refreshAll])

    // Clear browse table when service changes
    useEffect(() => {
        setBrowseTable('')
    }, [browseService])

    return {
        // Auth
        isMsalAvailable,
        handleMsalLogin,

        // Tabs
        mainTab,
        setMainTab,
        monitorSubTab,
        setMonitorSubTab,

        // Data — overall stats
        overall,
        orphanStats,

        // Data — monitor sub-tabs
        byService,
        byTable,
        bySchema,
        topKeys,

        // Data — services
        serviceNames,
        serviceOptions,

        // Data — browse
        browseResults,
        browseTotalPages,
        browseTotalCount,
        browsePage,
        browseTableOptions,

        // Key detail modal
        keyDetail,
        isKeyDetailOpen,
        isKeyDetailLoading,
        handleShowKeyDetail,
        handleCloseKeyDetail,

        // Loading states
        isLoadingAll: allStatsQuery.isLoading,
        isLoadingServices: servicesQuery.isLoading,
        isLoadingTopKeys: topKeysQuery.isLoading,
        isLoadingOrphans: orphansQuery.isLoading,
        isLoadingBrowse: browseQuery.isLoading,

        // Browse controls
        browseService,
        setBrowseService,
        browseTable,
        setBrowseTable,
        browsePattern,
        setBrowsePattern,
        browseSort,
        setBrowseSort,
        handleBrowse,
        setBrowsePage,

        // Manage controls
        clearService,
        setClearService,
        clearTableService,
        setClearTableService,
        clearTableName,
        setClearTableName,
        clearPatternService,
        setClearPatternService,
        clearPattern,
        setClearPattern,

        // Actions
        refreshAll,
        handleDeleteKey,
        handleClearService,
        handleClearByTable,
        handleClearByPattern,
        handleCleanupOrphans,
        handleClearAll,
    }
}
