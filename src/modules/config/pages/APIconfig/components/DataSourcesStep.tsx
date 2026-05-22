/**
 * DataSourcesStep - Data Sources accordion section of Add API form
 *
 * Two tabs:
 *  - Active Data Sources: shows data sources currently assigned to this API
 *  - All Data Sources: shows all available data sources with checkboxes to add
 */

import { useState, useMemo, useCallback, useEffect } from 'react'
import { Plus } from 'lucide-react'
import { logger } from '@/utils/logger'
import { saveDataSourceToActive } from '../../../services/APIconfig/ApiConfigService'
import { Tabs } from '@/components/ui/Tabs'
import { Button } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { Badge } from '@/components/ui/Badge'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import type {
    DataSourceItem,
    DataSourcesStepProps,
} from '../../../types/apiConfig/apiConfig.types'
import { toast } from '@nvest-solutions/common-react-components'

const PAGE_SIZE = 10

// ============================================================================
// Component
// ============================================================================

// Add unique keys to items to prevent duplicate key warnings
function withUniqueKeys(items: DataSourceItem[]): DataSourceItem[] {
    return items.map((item, index) => ({
        ...item,
        id: item.id ? `${item.id}_${index}` : String(index),
    }))
}

export function DataSourcesStep({
    t,
    apicode,
    allDataSources,
    activeDataSources,
    searchTerm,
    activeTab,
    onActiveTabChange,
}: DataSourcesStepProps) {
    const [isSaving, setIsSaving] = useState(false)
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
    const [activeSources, setActiveSources] = useState<DataSourceItem[]>(
        withUniqueKeys(activeDataSources)
    )
    // Sync active sources when prop changes (e.g. API refetch)
    useEffect(() => {
        setActiveSources(withUniqueKeys(activeDataSources))
    }, [activeDataSources])

    // Track names that are in active sources
    const activeNameSet = useMemo(
        () =>
            new Set(
                activeSources.map((s) => String(s['keyname'] || s.name || ''))
            ),
        [activeSources]
    )

    // Filter all data sources by search
    const keyedAllSources = useMemo(
        () => withUniqueKeys(allDataSources),
        [allDataSources]
    )
    const filteredAllSources = useMemo(() => {
        if (!searchTerm) return keyedAllSources
        const term = searchTerm.toLowerCase()
        return keyedAllSources.filter(
            (s) =>
                String(s['keyname'] || s.name || '')
                    .toLowerCase()
                    .includes(term) ||
                String(s['masterconfig'] || s.sampleReqJson || '')
                    .toLowerCase()
                    .includes(term) ||
                String(s['filterdataquery'] || s.config || '')
                    .toLowerCase()
                    .includes(term)
        )
    }, [searchTerm, keyedAllSources])

    // Select all / deselect all
    const allFilteredIds = filteredAllSources.map((s) => s.id)
    const isAllSelected =
        allFilteredIds.length > 0 &&
        allFilteredIds.every(
            (id) =>
                selectedIds.has(id) ||
                activeNameSet.has(
                    String(
                        filteredAllSources.find((s) => s.id === id)?.[
                            'keyname'
                        ] || ''
                    )
                )
        )

    const handleSelectAll = useCallback(() => {
        setSelectedIds((prev) => {
            const next = new Set(prev)
            if (isAllSelected) {
                // Deselect all on current page
                for (const id of allFilteredIds) next.delete(id)
            } else {
                // Select all on current page that aren't already active
                for (const item of filteredAllSources) {
                    const isActive = activeNameSet.has(
                        String(item['keyname'] || item.name || '')
                    )
                    if (!isActive) next.add(item.id)
                }
            }
            return next
        })
    }, [isAllSelected, allFilteredIds, filteredAllSources, activeNameSet])

    const handleToggleSelect = useCallback((id: string) => {
        setSelectedIds((prev) => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }, [])

    const handleAddToActive = useCallback(async () => {
        const toAdd = keyedAllSources.filter(
            (s) =>
                selectedIds.has(s.id) &&
                !activeNameSet.has(String(s['keyname'] || s.name || ''))
        )
        if (toAdd.length === 0) return
        if (!apicode) {
            toast.error(
                t(
                    'config.apiConfig.addApi.selectCodeFirst',
                    'Please select an API Code in General Details first'
                )
            )
            return
        }

        setIsSaving(true)
        try {
            // Combine existing active + newly selected keynames
            const existingCodes = activeSources
                .map((item) => String(item['keyname'] || item.name || ''))
                .filter(Boolean)
            const newCodes = toAdd
                .map((item) => String(item['keyname'] || item.name || ''))
                .filter(Boolean)
            const allCodes = [...new Set([...existingCodes, ...newCodes])]
            const fieldvaluecode = allCodes.join(',')
            await saveDataSourceToActive(apicode, fieldvaluecode)
            setActiveSources((prev) => [...prev, ...toAdd])
            setSelectedIds(new Set())
            onActiveTabChange('active')
        } catch (error) {
            logger.error(
                'DataSourcesStep',
                'Failed to save data sources:',
                error
            )
            toast.error(
                t(
                    'config.apiConfig.addApi.addToActiveError',
                    'Failed to add data sources to active list. Please try again.'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [
        selectedIds,
        activeNameSet,
        activeSources,
        keyedAllSources,
        apicode,
        onActiveTabChange,
    ])

    const tabs = useMemo(
        () => [
            {
                id: 'active',
                label: t(
                    'config.apiConfig.addApi.activeDataSources',
                    'Active Data Sources'
                ),
            },
            {
                id: 'all',
                label: t(
                    'config.apiConfig.addApi.allDataSources',
                    'All Data Sources'
                ),
            },
        ],
        [t]
    )

    // ============================================================================
    // Table columns
    // ============================================================================

    // Helper to get field value with fallback names
    const field = (item: DataSourceItem, ...keys: string[]): string => {
        for (const key of keys) {
            const val = item[key]
            if (val !== undefined && val !== null) return String(val)
        }
        return ''
    }

    const handleReorder = useCallback((reordered: DataSourceItem[]) => {
        setActiveSources(reordered)
    }, [])

    const baseColumns: IDraggableColumn<DataSourceItem>[] = useMemo(
        () => [
            {
                key: 'name',
                header: t('common.name', 'Name'),
                width: '140px',
                render: (item) => (
                    <span className="text-xs text-slate-700 dark:text-slate-300">
                        {field(item, 'keyname', 'name')}
                    </span>
                ),
            },
            {
                key: 'type',
                header: t('common.type', 'Type'),
                width: '80px',
                render: (item) => {
                    const val = field(item, 'keytype', 'type')
                    return (
                        <Badge variant="outline" size="xs">
                            {val || 'null'}
                        </Badge>
                    )
                },
            },
            {
                key: 'sampleReqJson',
                header: t(
                    'config.apiConfig.addApi.sampleReqJson',
                    'Sample Req JSON'
                ),
                render: (item) => (
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-400 break-all">
                        {field(item, 'masterconfig', 'sampleReqJson')}
                    </span>
                ),
            },
            {
                key: 'config',
                header: t('common.config', 'Config'),
                width: '200px',
                render: (item) => (
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-400 break-all">
                        {field(item, 'filterdataquery', 'config') || '—'}
                    </span>
                ),
            },
        ],
        [t]
    )

    const allColumns: IDraggableColumn<DataSourceItem>[] = useMemo(
        () => [
            {
                key: 'select',
                header: (
                    <Checkbox
                        checked={isAllSelected}
                        onChange={handleSelectAll}
                        size="sm"
                    />
                ) as unknown as string,
                width: '40px',
                render: (item) => {
                    const isAlreadyActive = activeNameSet.has(
                        String(item['keyname'] || item.name || '')
                    )
                    const isChecked =
                        selectedIds.has(item.id) || isAlreadyActive
                    return (
                        <Checkbox
                            checked={isChecked}
                            onChange={() => {
                                if (isAlreadyActive) {
                                    // Remove from active sources
                                    const itemName = String(
                                        item['keyname'] || item.name || ''
                                    )
                                    setActiveSources((prev) =>
                                        prev.filter(
                                            (s) =>
                                                String(
                                                    s['keyname'] || s.name || ''
                                                ) !== itemName
                                        )
                                    )
                                } else {
                                    handleToggleSelect(item.id)
                                }
                            }}
                            size="sm"
                        />
                    )
                },
            },
            ...baseColumns,
        ],
        [
            baseColumns,
            activeNameSet,
            selectedIds,
            handleToggleSelect,
            handleSelectAll,
            isAllSelected,
        ]
    )

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            {/* Tab header */}
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={onActiveTabChange}
                    variant="boxed"
                    size="sm"
                />
            </div>

            {/* Tab content */}
            {activeTab === 'active' ? (
                <div className="p-[15px]">
                    <DraggableTable<DataSourceItem>
                        columns={baseColumns}
                        data={activeSources}
                        keyExtractor={(item) => item.id}
                        onReorder={handleReorder}
                        config={{
                            enableDragDrop: true,
                            enablePagination: true,
                        }}
                        pagination={{
                            pageSize: PAGE_SIZE,
                            type: 'page',
                        }}
                        emptyMessage={t(
                            'config.apiConfig.addApi.noDataSources',
                            'No data sources found'
                        )}
                    />
                </div>
            ) : (
                <div className="p-[15px] space-y-3">
                    <DraggableTable<DataSourceItem>
                        columns={allColumns}
                        data={filteredAllSources}
                        keyExtractor={(item) => item.id}
                        config={{
                            enablePagination: true,
                        }}
                        pagination={{
                            pageSize: PAGE_SIZE,
                            type: 'page',
                        }}
                        emptyMessage={t(
                            'config.apiConfig.addApi.noDataSources',
                            'No data sources found'
                        )}
                    />

                    {/* Add to Active footer */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-700">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'config.apiConfig.addApi.addSelectedToActive',
                                'Add selected items to active data sources'
                            )}
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleAddToActive}
                            disabled={selectedIds.size === 0 || isSaving}
                            loading={isSaving}
                        >
                            {!isSaving ? (
                                <Plus className="w-3.5 h-3.5 mr-1" />
                            ) : null}
                            {t(
                                'config.apiConfig.addApi.addToActive',
                                'Add To Active'
                            )}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    )
}
