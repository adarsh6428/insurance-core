/**
 * DataSourceSidebar
 * DCDS + DASP implementation — SlidePanel for managing data sources.
 * Includes: All/Active data source tabs, search, add/remove sources.
 */

import { useState, useMemo } from 'react'
import { Database, Search, Plus, Trash2, ChevronRight } from 'lucide-react'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { Tabs } from '@/components/ui/Tabs'
import { Badge } from '@/components/ui'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// Types
// ============================================================================

interface DataSourceItem {
    id?: string | number
    keyname: string
    keytype?: string
    filterdataquery?: string
    masterconfig?: unknown
    isActive?: boolean
    [key: string]: unknown
}

interface DataSourceSidebarProps {
    isOpen: boolean
    onClose: () => void
    allSources: DataSourceItem[]
    activeSources: DataSourceItem[]
    isLoading: boolean
    onAddSource?: (source: DataSourceItem) => void
    onRemoveSource?: (source: DataSourceItem) => void
    onSave?: () => Promise<void>
    isSaving?: boolean
}

type DataSourceTab = 'active' | 'all'

// ============================================================================
// Component
// ============================================================================

export function DataSourceSidebar({
    isOpen,
    onClose,
    allSources,
    activeSources,
    isLoading,
    onAddSource,
    onRemoveSource,
    onSave,
    isSaving,
}: DataSourceSidebarProps) {
    const { t } = useTranslation()
    const [activeTab, setActiveTab] = useState<DataSourceTab>('active')
    const [searchTerm, setSearchTerm] = useState('')

    const tabs = useMemo(
        () => [
            {
                id: 'active' as const,
                label: `${t('config.docConfig.activeDataSources', 'Active')} (${activeSources.length})`,
            },
            {
                id: 'all' as const,
                label: `${t('config.docConfig.allDataSources', 'All')} (${allSources.length})`,
            },
        ],
        [t, activeSources.length, allSources.length]
    )

    const displayedSources = activeTab === 'active' ? activeSources : allSources
    const filteredSources = useMemo(() => {
        if (!searchTerm.trim()) return displayedSources
        const term = searchTerm.toLowerCase()
        return displayedSources.filter(
            (s) =>
                s.keyname?.toLowerCase().includes(term) ||
                s.keytype?.toLowerCase().includes(term)
        )
    }, [displayedSources, searchTerm])

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.docConfig.dataSources', 'Data Sources')}
            headerIcon={<Database className="w-5 h-5" />}
            size="lg"
            position="right"
            showCloseButton={!isSaving}
            footer={
                onSave ? (
                    <div className="flex items-center justify-end gap-3">
                        <Button
                            variant="outline"
                            onClick={onClose}
                            disabled={isSaving}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={onSave}
                            loading={isSaving}
                        >
                            {t('common.save', 'Save')}
                        </Button>
                    </div>
                ) : undefined
            }
        >
            {isLoading ? (
                <SectionLoader />
            ) : (
                <div className="flex flex-col h-full">
                    {/* Tabs */}
                    <div className="px-4 pt-3">
                        <Tabs
                            tabs={tabs}
                            activeTab={activeTab}
                            onChange={(id) => {
                                setActiveTab(id as DataSourceTab)
                                setSearchTerm('')
                            }}
                            variant="boxed"
                            size="sm"
                        />
                    </div>

                    {/* Search */}
                    <div className="px-4 py-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder={t(
                                    'config.docConfig.searchDataSources',
                                    'Search data sources...'
                                )}
                                size="sm"
                                className="pl-9"
                            />
                        </div>
                    </div>

                    {/* Source list */}
                    <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2">
                        {filteredSources.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                                <Database className="w-8 h-8 mb-2 opacity-40" />
                                <p className="text-xs">
                                    {searchTerm
                                        ? t(
                                              'config.docConfig.noSearchResults',
                                              'No results'
                                          )
                                        : t(
                                              'config.docConfig.noDataSources',
                                              'No data sources'
                                          )}
                                </p>
                            </div>
                        ) : (
                            filteredSources.map((source, i) => (
                                <div
                                    key={source.id || source.keyname || i}
                                    className="flex items-center justify-between p-3 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-primary-300 transition-colors group"
                                >
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                                            {source.keyname}
                                        </p>
                                        {source.keytype ? (
                                            <Badge variant="default" size="xs">
                                                {source.keytype}
                                            </Badge>
                                        ) : null}
                                        {source.filterdataquery ? (
                                            <p className="text-[10px] text-slate-400 mt-1 font-mono truncate max-w-xs">
                                                {source.filterdataquery}
                                            </p>
                                        ) : null}
                                    </div>
                                    <div className="shrink-0 ml-2">
                                        {activeTab === 'all' && onAddSource ? (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    onAddSource(source)
                                                }
                                                className="opacity-0 group-hover:opacity-100 transition-opacity"
                                                title={t('common.add', 'Add')}
                                            >
                                                <Plus className="w-3.5 h-3.5 text-emerald-500" />
                                            </Button>
                                        ) : activeTab === 'active' &&
                                          onRemoveSource ? (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    onRemoveSource(source)
                                                }
                                                className="opacity-0 group-hover:opacity-100 transition-opacity"
                                                title={t(
                                                    'common.remove',
                                                    'Remove'
                                                )}
                                            >
                                                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                            </Button>
                                        ) : (
                                            <ChevronRight className="w-4 h-4 text-slate-300" />
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </SlidePanel>
    )
}
