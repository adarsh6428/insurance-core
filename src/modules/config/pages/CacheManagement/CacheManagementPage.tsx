import { useState } from 'react'
import {
    Database,
    RefreshCw,
    AlertTriangle,
    Key,
    Server,
    HardDrive,
    Layers,
    Timer,
    Shield,
} from 'lucide-react'

import { Button, Tabs } from '@/components/ui'
import { Loader } from '@/components/ui/Loader'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { useTranslation } from '@/context/LanguageContext'

import { useCacheManagement } from './hooks/useCacheManagement'
import {
    StatCard,
    MonitorTab,
    BrowseTab,
    ManageTab,
    KeyDetailModal,
} from './components'
import type { MainTab, IConfirmAction } from './types'

// ============ MAIN PAGE ============

export const CacheManagementPage = () => {
    const { t } = useTranslation()

    const [confirmAction, setConfirmAction] = useState<IConfirmAction | null>(
        null
    )

    const cache = useCacheManagement()

    const mainTabs = [
        { id: 'monitor' as const, label: t('config.cache.monitor', 'Monitor') },
        {
            id: 'browse' as const,
            label: t('config.cache.browseKeys', 'Browse Keys'),
        },
        {
            id: 'manage' as const,
            label: t('config.cache.manageCache', 'Manage Cache'),
        },
    ]

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
            <div className="w-full pb-4">
                <ListingHeader
                    title={t('config.cache.title', 'Cache Management')}
                    className="p-2"
                    subtitle={t(
                        'config.cache.subtitle',
                        'Monitor, browse and manage cache entries'
                    )}
                    icon={Database}
                    hiddenControls={['search', 'filter', 'sort']}
                    actions={[
                        {
                            key: 'refresh',
                            label: t('common.refresh', 'Refresh'),
                            icon: <RefreshCw className="w-4 h-4" />,
                            onClick: cache.refreshAll,
                            variant: 'primary',
                        },
                    ]}
                />

                {/* MSAL Auth Fallback */}
                {cache.isMsalAvailable === false ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mb-5">
                            <Shield className="w-8 h-8 text-amber-500" />
                        </div>
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                            {t(
                                'config.cache.signInRequired',
                                'Microsoft Sign-In Required'
                            )}
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-6 leading-relaxed">
                            {t(
                                'config.cache.signInDescription',
                                'Cache Management requires Azure AD authentication. Please sign in with your Microsoft account to continue.'
                            )}
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={cache.handleMsalLogin}
                        >
                            {t(
                                'config.cache.signInWithMicrosoft',
                                'Sign in with Microsoft'
                            )}
                        </Button>
                    </div>
                ) : null}

                {/* Overall Stats Cards */}
                {cache.isMsalAvailable === false ? null : cache.isLoadingAll ? (
                    <div className="flex justify-center py-8">
                        <Loader size="sm" />
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
                        <StatCard
                            label={t(
                                'config.cache.totalCacheSize',
                                'Total Cache Size'
                            )}
                            value={cache.overall?.totalsizeformatted ?? '-'}
                            subValue={
                                cache.overall?.totalsizebytes
                                    ? `${cache.overall.totalsizebytes.toLocaleString()} bytes`
                                    : '-'
                            }
                            icon={
                                <HardDrive className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            }
                            iconBg="bg-blue-50 dark:bg-blue-900/30"
                        />
                        <StatCard
                            label={t('config.cache.totalKeys', 'Total Keys')}
                            value={
                                cache.overall?.totalkeys?.toLocaleString() ??
                                '-'
                            }
                            icon={
                                <Key className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                            }
                            iconBg="bg-violet-50 dark:bg-violet-900/30"
                        />
                        <StatCard
                            label={t('config.cache.services', 'Services')}
                            value={cache.overall?.servicecount ?? '-'}
                            icon={
                                <Server className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            }
                            iconBg="bg-emerald-50 dark:bg-emerald-900/30"
                        />
                        <StatCard
                            label={t('config.cache.keyLimit', 'Key Limit')}
                            value={
                                cache.overall?.keylimitperservice?.toLocaleString() ??
                                '-'
                            }
                            icon={
                                <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                            }
                            iconBg="bg-sky-50 dark:bg-sky-900/30"
                        />
                        <StatCard
                            label={t('config.cache.expiryMin', 'Expiry (min)')}
                            value={cache.overall?.defaultexpiryminutes ?? '-'}
                            icon={
                                <Timer className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                            }
                            iconBg="bg-orange-50 dark:bg-orange-900/30"
                        />
                        <StatCard
                            label={t('config.cache.orphans', 'Orphans')}
                            value={cache.orphanStats?.totalorphans ?? 0}
                            subValue={cache.orphanStats?.totalsizeformatted}
                            icon={
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            }
                            iconBg="bg-amber-50 dark:bg-amber-900/30"
                            className={
                                (cache.orphanStats?.totalorphans ?? 0) > 0
                                    ? 'border-amber-300 dark:border-amber-700'
                                    : ''
                            }
                        />
                    </div>
                )}

                {/* Main Tabs + Content */}
                {cache.isMsalAvailable === false ? null : (
                    <>
                        <Tabs
                            tabs={mainTabs}
                            activeTab={cache.mainTab}
                            onChange={(id) => cache.setMainTab(id as MainTab)}
                            variant="underline"
                            size="sm"
                        />
                        <div className="mt-4">
                            {cache.mainTab === 'monitor' ? (
                                <MonitorTab
                                    monitorSubTab={cache.monitorSubTab}
                                    setMonitorSubTab={cache.setMonitorSubTab}
                                    byService={cache.byService}
                                    byTable={cache.byTable}
                                    bySchema={cache.bySchema}
                                    topKeys={cache.topKeys}
                                    isLoadingAll={cache.isLoadingAll}
                                    isLoadingTopKeys={cache.isLoadingTopKeys}
                                    refreshAll={cache.refreshAll}
                                    handleShowKeyDetail={
                                        cache.handleShowKeyDetail
                                    }
                                    handleDeleteKey={cache.handleDeleteKey}
                                    setConfirmAction={setConfirmAction}
                                />
                            ) : null}
                            {cache.mainTab === 'browse' ? (
                                <BrowseTab
                                    browseService={cache.browseService}
                                    setBrowseService={cache.setBrowseService}
                                    browseTable={cache.browseTable}
                                    setBrowseTable={cache.setBrowseTable}
                                    browsePattern={cache.browsePattern}
                                    setBrowsePattern={cache.setBrowsePattern}
                                    browseSort={cache.browseSort}
                                    setBrowseSort={cache.setBrowseSort}
                                    browseResults={cache.browseResults}
                                    browseTotalPages={cache.browseTotalPages}
                                    browseTotalCount={cache.browseTotalCount}
                                    browsePage={cache.browsePage}
                                    browseTableOptions={
                                        cache.browseTableOptions
                                    }
                                    serviceOptions={cache.serviceOptions}
                                    isLoadingBrowse={cache.isLoadingBrowse}
                                    handleBrowse={cache.handleBrowse}
                                    handleShowKeyDetail={
                                        cache.handleShowKeyDetail
                                    }
                                    handleDeleteKey={cache.handleDeleteKey}
                                    setConfirmAction={setConfirmAction}
                                />
                            ) : null}
                            {cache.mainTab === 'manage' ? (
                                <ManageTab
                                    orphanStats={cache.orphanStats}
                                    serviceOptions={cache.serviceOptions}
                                    clearService={cache.clearService}
                                    setClearService={cache.setClearService}
                                    clearTableService={cache.clearTableService}
                                    setClearTableService={
                                        cache.setClearTableService
                                    }
                                    clearTableName={cache.clearTableName}
                                    setClearTableName={cache.setClearTableName}
                                    clearPatternService={
                                        cache.clearPatternService
                                    }
                                    setClearPatternService={
                                        cache.setClearPatternService
                                    }
                                    clearPattern={cache.clearPattern}
                                    setClearPattern={cache.setClearPattern}
                                    handleClearService={
                                        cache.handleClearService
                                    }
                                    handleClearByTable={
                                        cache.handleClearByTable
                                    }
                                    handleClearByPattern={
                                        cache.handleClearByPattern
                                    }
                                    handleCleanupOrphans={
                                        cache.handleCleanupOrphans
                                    }
                                    handleClearAll={cache.handleClearAll}
                                    setConfirmAction={setConfirmAction}
                                />
                            ) : null}
                        </div>
                    </>
                )}
            </div>

            {/* Confirm Modal */}
            <DeleteConfirmModal
                isOpen={!!confirmAction}
                onClose={() => setConfirmAction(null)}
                onConfirm={async () => {
                    if (confirmAction) {
                        await confirmAction.onConfirm()
                        setConfirmAction(null)
                    }
                }}
                isDeleting={false}
                message={confirmAction?.message ?? 'Are you sure?'}
            />

            {/* Key Detail Modal */}
            <KeyDetailModal
                isOpen={cache.isKeyDetailOpen}
                isLoading={cache.isKeyDetailLoading}
                keyDetail={cache.keyDetail}
                onClose={cache.handleCloseKeyDetail}
                onDelete={(key, service) => {
                    cache.handleCloseKeyDetail()
                    setConfirmAction({
                        message: `Delete cache key "${key}" from service "${service}"?`,
                        onConfirm: () => cache.handleDeleteKey(key, service),
                    })
                }}
            />
        </div>
    )
}
