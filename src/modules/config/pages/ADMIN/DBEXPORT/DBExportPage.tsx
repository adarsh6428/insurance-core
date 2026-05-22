import React from 'react'
import { HardDrive } from 'lucide-react'
import { DataChangesTab } from './Components/DataChangesTab'
import { FullSchemaDownloadTab } from './Components/FullSchemaDownloadTab'
import { SchemaChangesTab } from './Components/SchemaChangesTab'
import { DeploymentLogTab } from './Components/DeploymentLogTab'
import { useDBExport } from './hooks/useDBExport'
import { DB_EXPORT_TABS } from '@modules/config/constants/ADMIN/dbExport.constants'
import type { DBExportTab } from '@modules/config/types/ADMIN/dbExport.types'
import { ListingHeader } from '@/components/ui'

const DBExportPage: React.FC = () => {
    const {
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
    } = useDBExport()

    return (
        <div className="pb-4">
            {/* Page header with integrated tab navigation — consistent with ProductSetupList design */}
            <ListingHeader
                title="DB Export"
                subtitle="Export database scripts, schema definitions, and deploy configuration changes"
                icon={HardDrive}
                tabGroups={[
                    {
                        key: 'dbExportTabs',
                        tabs: DB_EXPORT_TABS,
                        activeTab,
                        onTabChange: (id) => setActiveTab(id as DBExportTab),
                    },
                ]}
            />

            <div className="animate-in fade-in duration-200">
                {activeTab === 'data-changes' && (
                    <DataChangesTab
                        filters={filters}
                        dropdownOptions={dropdownOptions}
                        isDownloading={isDownloading}
                        isDeploying={isDeploying}
                        isFetchingData={isFetchingData}
                        fetchedData={fetchedData}
                        onFilterChange={handleFilterChange}
                        onExportTypeChange={handleExportTypeChange}
                        onFetchData={handleFetchData}
                        onDownloadScript={handleDownloadScript}
                        onDirectDeploy={handleDirectDeploy}
                    />
                )}
                {activeTab === 'full-schema' && (
                    <FullSchemaDownloadTab
                        dropdownOptions={dropdownOptions}
                        isFetchingFullSchema={isFetchingFullSchema}
                        fullSchemaFetchedData={fullSchemaFetchedData}
                        onFetchFullSchemaData={fetchFullSchemaData}
                        isDownloading={isDownloadingFullSchema}
                        onDownloadScript={handleFullSchemaDownloadScript}
                    />
                )}
                {activeTab === 'schema-changes' && (
                    <SchemaChangesTab
                        dropdownOptions={dropdownOptions}
                        onDownload={handleDownloadDDLScript}
                        isDownloadingDDL={isDownloadingDDL}
                    />
                )}
                {activeTab === 'deployment-log' && (
                    <DeploymentLogTab
                        deploymentLogs={deploymentLogs}
                        isLoading={isLoadingDeploymentLog}
                        onRefresh={fetchDeploymentLog}
                    />
                )}
            </div>
        </div>
    )
}

export { DBExportPage }
