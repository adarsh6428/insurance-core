/**
 * BodyTabContent - Body tab with Map List / Map Property sub-tabs
 */

import { useTranslation } from '@/context/LanguageContext'
import { Tabs } from '@/components/ui/Tabs'
import { MappingTable } from './MappingTable'
import { TAB_COLUMNS_CONFIG } from '../constants/apiMappingDefaults'
import type {
    ApiMappingRow,
    MapPropertyRow,
    OptionMap,
} from '../../../types/apiConfig/apiConfig.types'

export function BodyTabContent({
    rows,
    propertyRows,
    options,
    bodySubTab,
    onBodySubTabChange,
    onChange,
    onReorder,
    onDelete,
    onPropertyChange,
    onPropertyReorder,
    onPropertyDelete,
    onPropertyAddRow,
    searchTerm,
    onSearchChange,
}: {
    rows: ApiMappingRow[]
    propertyRows: MapPropertyRow[]
    options: OptionMap
    bodySubTab: string
    onBodySubTabChange: (tab: string) => void
    onChange: (item: ApiMappingRow, key: string, newValue: string) => void
    onReorder: (items: ApiMappingRow[]) => void
    onDelete: (id: string) => void
    onPropertyChange: (
        item: MapPropertyRow,
        key: string,
        newValue: string
    ) => void
    onPropertyReorder: (items: MapPropertyRow[]) => void
    onPropertyDelete: (id: string) => void
    onPropertyAddRow: (afterIndex: number) => void
    searchTerm?: string
    onSearchChange?: (value: string) => void
}) {
    const { t } = useTranslation()
    const bodySubTabs = [
        {
            id: 'map-list',
            label: t('config.apiConfig.mapping.mapList', 'Map List'),
        },
        {
            id: 'map-property',
            label: t('config.apiConfig.mapping.mapProperty', 'Map Property'),
        },
    ]

    const configKey =
        bodySubTab === 'map-list' ? 'body-map-list' : 'body-map-property'

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                <Tabs
                    tabs={bodySubTabs}
                    activeTab={bodySubTab}
                    onChange={onBodySubTabChange}
                    variant="boxed"
                    size="sm"
                />
            </div>
            {bodySubTab === 'map-list' ? (
                <div className="p-[15px]">
                    <MappingTable<ApiMappingRow>
                        config={TAB_COLUMNS_CONFIG[configKey]}
                        rows={rows}
                        options={options}
                        onChange={onChange}
                        onReorder={onReorder}
                        onDelete={onDelete}
                        searchTerm={searchTerm}
                        onSearchChange={onSearchChange}
                    />
                </div>
            ) : (
                <div className="p-[15px]">
                    <MappingTable<MapPropertyRow>
                        config={TAB_COLUMNS_CONFIG[configKey]}
                        rows={propertyRows}
                        options={options}
                        onChange={onPropertyChange}
                        onReorder={onPropertyReorder}
                        onDelete={onPropertyDelete}
                        onAddRow={onPropertyAddRow}
                        searchTerm={searchTerm}
                        onSearchChange={onSearchChange}
                    />
                </div>
            )}
        </div>
    )
}
