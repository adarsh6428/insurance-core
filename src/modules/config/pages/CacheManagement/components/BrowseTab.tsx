import { Trash2, Eye, Search } from 'lucide-react'
import { Button } from '@/components/ui'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import type { SelectValue } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'
import type { ICacheBrowseItem, IBrowseTabProps } from '../types'

export const BrowseTab = ({
    browseService,
    setBrowseService,
    browseTable,
    setBrowseTable,
    browsePattern,
    setBrowsePattern,
    browseSort,
    setBrowseSort,
    browseResults,
    browseTableOptions,
    serviceOptions,
    isLoadingBrowse,
    handleBrowse,
    handleShowKeyDetail,
    handleDeleteKey,
    setConfirmAction,
}: IBrowseTabProps) => {
    const { t } = useTranslation()

    const serviceSelectOptions = [
        { value: 'all', label: t('config.cache.allServices', 'All Services') },
        ...serviceOptions.map((o) => ({ value: o.value, label: o.label })),
    ]
    const tableSelectOptions = [
        { value: 'all', label: t('config.cache.allTables', 'All Tables') },
        ...browseTableOptions.map((tbl) => ({ value: tbl, label: tbl })),
    ]

    const sortOptions = [
        {
            value: 'size',
            label: t('config.cache.sizeLargest', 'Size (Largest)'),
        },
        { value: 'key', label: t('config.cache.keyAZ', 'Key (A-Z)') },
        { value: 'table', label: t('config.cache.table', 'Table') },
    ]

    const BROWSE_COLUMNS: IDraggableColumn<ICacheBrowseItem>[] = [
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

    const handleSelectChange =
        (setter: (v: string) => void) => (val: SelectValue | SelectValue[]) => {
            const str = String(val ?? '')
            setter(str === 'all' ? '' : str)
        }

    return (
        <div>
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 mb-4 shadow-sm">
                <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-40">
                        <Select
                            label={t('config.cache.service', 'Service')}
                            value={browseService || 'all'}
                            onChange={handleSelectChange(setBrowseService)}
                            options={serviceSelectOptions}
                            size="sm"
                        />
                    </div>
                    <div className="min-w-40">
                        <Select
                            label={t('config.cache.table', 'Table')}
                            value={browseTable || 'all'}
                            onChange={handleSelectChange(setBrowseTable)}
                            options={tableSelectOptions}
                            size="sm"
                        />
                    </div>
                    <div className="min-w-44">
                        <Input
                            label={t(
                                'config.cache.patternGlob',
                                'Pattern (glob)'
                            )}
                            value={browsePattern}
                            onChange={(e) => setBrowsePattern(e.target.value)}
                            placeholder={t(
                                'config.cache.patternPlaceholder',
                                'e.g., masterkeyword*'
                            )}
                            size="sm"
                        />
                    </div>
                    <div className="min-w-36">
                        <Select
                            label={t('config.cache.sortBy', 'Sort By')}
                            value={browseSort}
                            onChange={handleSelectChange(setBrowseSort)}
                            options={sortOptions}
                            size="sm"
                        />
                    </div>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleBrowse(1)}
                        icon={<Search className="w-4 h-4" />}
                        loading={isLoadingBrowse}
                    >
                        {t('common.search', 'Search')}
                    </Button>
                </div>
            </div>

            <DraggableTable<ICacheBrowseItem>
                columns={BROWSE_COLUMNS}
                data={browseResults}
                keyExtractor={(item) => item.key}
                loading={isLoadingBrowse}
                emptyMessage={t(
                    'config.cache.enterSearchCriteria',
                    'Enter search criteria and click Search'
                )}
                config={{ enableSearch: true, enablePagination: true }}
                searchKeys={['key', 'tablename', 'servicename']}
            />
        </div>
    )
}
