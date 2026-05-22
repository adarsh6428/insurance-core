/**
 * API Mapping View
 * Shows Header, Body, Output mapping tabs for a selected API
 */

import { useMemo, useState } from 'react'
import { GitBranch, Search } from 'lucide-react'
import { Input } from '@/components/ui/form-inputs/Input'
import { Tabs } from '@/components/ui/Tabs'
import { LoadingPlaceholder } from '@/components/ui'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { TAB_COLUMNS_CONFIG } from './constants/apiMappingDefaults'
import { useApiMappingView } from './hooks/useApiMappingView'
import { MappingTable } from './components/MappingTable'
import { MappingActions } from './components/MappingActions'
import { BodyTabContent } from './components/BodyTabContent'

export function ApiMappingView() {
    const {
        t,
        apiDisplayName,
        activeTab,
        setActiveTab,
        bodySubTab,
        setBodySubTab,
        tabs,
        dataTypeOptions,
        replaceTypeOptions,
        keyValueOptions,
        jsonTypeOptions,
        appendTypeOptions,
        headerRows,
        setHeaderRows,
        bodyRows,
        setBodyRows,
        bodyPropertyRows,
        setBodyPropertyRows,
        outputRows,
        setOutputRows,
        isSaving,
        isHeaderLoading,
        isBodyListLoading,
        isBodyPropertyLoading,
        isOutputLoading,
        handleCellChange,
        handleDelete,
        handlePropertyChange,
        handlePropertyAddRow,
        handlePropertyDelete,
        handleSave,
        handleDownload,
        currentAdd,
        handleUpload,
        handleFileChange,
        fileInputRef,
    } = useApiMappingView()

    const [searchTerm, setSearchTerm] = useState('')

    const options = useMemo(
        () => ({
            typeOptions: dataTypeOptions,
            keyValueOptions,
            replaceTypeOptions,
            dataTypeOptions,
            jsonTypeOptions,
            appendTypeOptions,
        }),
        [
            dataTypeOptions,
            keyValueOptions,
            replaceTypeOptions,
            jsonTypeOptions,
            appendTypeOptions,
        ]
    )

    const isLoading =
        activeTab === 'header'
            ? isHeaderLoading
            : activeTab === 'body'
              ? isBodyListLoading || isBodyPropertyLoading
              : isOutputLoading

    return (
        <div className="space-y-4">
            <ListingHeader
                title={t('config.apiConfig.mapping.title', 'Mapping')}
                subtitle={apiDisplayName}
                icon={GitBranch}
                actions={[]}
            />

            <div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2">
                    <Tabs
                        tabs={tabs}
                        activeTab={activeTab}
                        onChange={(tab) => {
                            setActiveTab(tab)
                            setSearchTerm('')
                        }}
                        variant="boxed"
                        size="sm"
                    />
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                            <Input
                                size="sm"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder={t(
                                    'config.apiConfig.mapping.searchPlaceholder',
                                    'Search Key Name, Value...'
                                )}
                                className="pl-8 w-52"
                            />
                        </div>
                        <MappingActions
                            showUpload={
                                activeTab === 'output' ||
                                (activeTab === 'body' &&
                                    bodySubTab === 'map-property')
                            }
                            isSaving={isSaving}
                            onAdd={currentAdd}
                            onSave={handleSave}
                            onDownload={handleDownload}
                            onUpload={handleUpload}
                        />
                    </div>
                </div>

                <div className="pb-4">
                    {isLoading ? (
                        <LoadingPlaceholder
                            size="lg"
                            message={t(
                                'config.apiConfig.mapping.loading',
                                'Loading mapping data...'
                            )}
                        />
                    ) : activeTab === 'header' ? (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                            <MappingTable
                                config={TAB_COLUMNS_CONFIG['header']}
                                rows={headerRows}
                                options={options}
                                onChange={handleCellChange(setHeaderRows)}
                                onReorder={setHeaderRows}
                                onDelete={(id) =>
                                    handleDelete(setHeaderRows, id)
                                }
                                searchTerm={searchTerm}
                                onSearchChange={setSearchTerm}
                            />
                        </div>
                    ) : activeTab === 'body' ? (
                        <BodyTabContent
                            rows={bodyRows}
                            propertyRows={bodyPropertyRows}
                            options={options}
                            bodySubTab={bodySubTab}
                            onBodySubTabChange={setBodySubTab}
                            onChange={handleCellChange(setBodyRows)}
                            onReorder={setBodyRows}
                            onDelete={(id) => handleDelete(setBodyRows, id)}
                            onPropertyChange={handlePropertyChange}
                            onPropertyReorder={setBodyPropertyRows}
                            onPropertyDelete={handlePropertyDelete}
                            onPropertyAddRow={handlePropertyAddRow}
                            searchTerm={searchTerm}
                            onSearchChange={setSearchTerm}
                        />
                    ) : (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                            <MappingTable
                                config={TAB_COLUMNS_CONFIG['output']}
                                rows={outputRows}
                                options={options}
                                onChange={handleCellChange(setOutputRows)}
                                onReorder={setOutputRows}
                                onDelete={(id) =>
                                    handleDelete(setOutputRows, id)
                                }
                                searchTerm={searchTerm}
                                onSearchChange={setSearchTerm}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Hidden file input for Output tab upload */}
            <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.txt"
                className="hidden"
                onChange={handleFileChange}
            />
        </div>
    )
}
