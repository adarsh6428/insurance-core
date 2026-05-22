import { Trash2, Eye } from 'lucide-react'
import { Button, Tabs } from '@/components/ui'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import { UtilizationBar } from './StatCard'
import type {
    MonitorSubTab,
    ICacheServiceStat,
    ICacheTableStat,
    ICacheSchemaStat,
    ICacheTopKey,
    IMonitorTabProps,
} from '../types'

const SCHEMA_COLUMNS: IDraggableColumn<ICacheSchemaStat>[] = [
    { key: 'schemaname', header: 'Schema' },
    { key: 'servicename', header: 'Service' },
    { key: 'tablecount', header: 'Tables' },
    { key: 'keycount', header: 'Keys' },
    { key: 'sizeformatted', header: 'Size' },
]

export const MonitorTab = ({
    monitorSubTab,
    setMonitorSubTab,
    byService,
    byTable,
    bySchema,
    topKeys,
    isLoadingAll,
    isLoadingTopKeys,
    refreshAll,
    handleShowKeyDetail,
    handleDeleteKey,
    setConfirmAction,
}: IMonitorTabProps) => {
    const { t } = useTranslation()

    const monitorSubTabs = [
        {
            id: 'services' as const,
            label: t('config.cache.byService', 'By Service'),
        },
        { id: 'tables' as const, label: t('config.cache.byTable', 'By Table') },
        {
            id: 'schemas' as const,
            label: t('config.cache.bySchema', 'By Schema'),
        },
        {
            id: 'topkeys' as const,
            label: t('config.cache.topKeys', 'Top Keys'),
        },
    ]

    const SERVICE_COLUMNS: IDraggableColumn<ICacheServiceStat>[] = [
        { key: 'servicename', header: 'Service' },
        { key: 'keycount', header: 'Keys' },
        { key: 'sizeformatted', header: 'Size' },
        {
            key: 'utilizationpercent',
            header: 'Utilization',
            render: (item) => (
                <UtilizationBar percent={item?.utilizationpercent ?? 0} />
            ),
        },
        {
            key: 'actions',
            header: 'Actions',
            render: (item) => (
                <Button
                    size="xs"
                    variant="ghost"
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={() =>
                        setConfirmAction({
                            message: `Clear all cache for ${item.servicename}?`,
                            onConfirm: async () => {
                                const { deleteCacheService } =
                                    await import('@/modules/config/services/cacheService')
                                await deleteCacheService(item.servicename)
                                refreshAll()
                            },
                        })
                    }
                    className="text-slate-400 hover:text-rose-500 transition-colors"
                />
            ),
        },
    ]

    const TABLE_COLUMNS: IDraggableColumn<ICacheTableStat>[] = [
        { key: 'tablename', header: 'Table Name' },
        { key: 'servicename', header: 'Service' },
        { key: 'keycount', header: 'Keys' },
        { key: 'sizeformatted', header: 'Size' },
        {
            key: 'actions',
            header: 'Actions',
            render: (item) => (
                <Button
                    size="xs"
                    variant="ghost"
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={() =>
                        setConfirmAction({
                            message: `Clear cache for table "${item.tablename}"?`,
                            onConfirm: async () => {
                                const { deleteCacheByTable } =
                                    await import('@/modules/config/services/cacheService')
                                await deleteCacheByTable(
                                    item.tablename,
                                    item.servicename
                                )
                                refreshAll()
                            },
                        })
                    }
                    className="text-slate-400 hover:text-rose-500 transition-colors"
                />
            ),
        },
    ]

    const TOP_KEY_COLUMNS: IDraggableColumn<ICacheTopKey>[] = [
        { key: 'key', header: 'Key', width: '40%' },
        { key: 'tablename', header: 'Table' },
        { key: 'servicename', header: 'Service' },
        { key: 'sizeformatted', header: 'Size' },
        {
            key: 'actions',
            header: 'Actions',
            render: (item) => (
                <div className="flex items-center gap-0.5">
                    <Button
                        size="xs"
                        variant="ghost"
                        icon={<Eye className="w-3.5 h-3.5" />}
                        onClick={() =>
                            handleShowKeyDetail(item.key, item.servicename)
                        }
                        className="text-slate-400 hover:text-primary-500 transition-colors"
                    />
                    <Button
                        size="xs"
                        variant="ghost"
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() =>
                            setConfirmAction({
                                message: `Delete cache key "${item.key}" from service "${item.servicename}"?`,
                                onConfirm: () =>
                                    handleDeleteKey(item.key, item.servicename),
                            })
                        }
                        className="text-slate-400 hover:text-rose-500 transition-colors"
                    />
                </div>
            ),
        },
    ]

    return (
        <div>
            <Tabs
                tabs={monitorSubTabs}
                activeTab={monitorSubTab}
                onChange={(id) => setMonitorSubTab(id as MonitorSubTab)}
                variant="pills"
                size="sm"
            />
            <div className="mt-4">
                {monitorSubTab === 'services' ? (
                    <DraggableTable<ICacheServiceStat>
                        columns={SERVICE_COLUMNS}
                        data={byService}
                        keyExtractor={(item) => item.servicename}
                        loading={isLoadingAll}
                        emptyMessage={t(
                            'config.cache.noCachedServices',
                            'No cached services'
                        )}
                        config={{ enableSearch: true, enablePagination: true }}
                        searchKeys={['servicename']}
                    />
                ) : null}
                {monitorSubTab === 'tables' ? (
                    <DraggableTable<ICacheTableStat>
                        columns={TABLE_COLUMNS}
                        data={byTable}
                        keyExtractor={(item) =>
                            `${item.servicename}-${item.tablename}`
                        }
                        loading={isLoadingAll}
                        emptyMessage={t(
                            'config.cache.noCachedTables',
                            'No cached tables'
                        )}
                        config={{ enableSearch: true, enablePagination: true }}
                        searchKeys={['tablename', 'servicename']}
                    />
                ) : null}
                {monitorSubTab === 'schemas' ? (
                    <DraggableTable<ICacheSchemaStat>
                        columns={SCHEMA_COLUMNS}
                        data={bySchema}
                        keyExtractor={(item) =>
                            `${item.servicename}-${item.schemaname}`
                        }
                        loading={isLoadingAll}
                        emptyMessage={t(
                            'config.cache.noCachedSchemas',
                            'No cached schemas'
                        )}
                        config={{ enableSearch: true, enablePagination: true }}
                        searchKeys={['schemaname', 'servicename']}
                    />
                ) : null}
                {monitorSubTab === 'topkeys' ? (
                    <DraggableTable<ICacheTopKey>
                        columns={TOP_KEY_COLUMNS}
                        data={topKeys}
                        keyExtractor={(item) => item.key}
                        loading={isLoadingTopKeys}
                        emptyMessage={t(
                            'config.cache.noTopKeys',
                            'No top keys found'
                        )}
                        config={{ enableSearch: true, enablePagination: true }}
                        searchKeys={['key', 'tablename', 'servicename']}
                    />
                ) : null}
            </div>
        </div>
    )
}
