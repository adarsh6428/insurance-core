import {
    Upload,
    Download,
    Trash2,
    Edit,
    Settings2Icon,
    Copy,
    Eye,
    Clock,
    CheckCircle,
    Plus,
    Table,
    FileUp,
    RefreshCw,
} from 'lucide-react'
import { useMemo } from 'react'

import {
    ListingHeader,
    LoadingOverlay,
    DeleteConfirmModal,
} from '@/components/ui'
import { Badge } from '@/components/ui/Badge'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { PopoverMenu } from '@/components/ui/PopoverMenu'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store'
import { formatDate } from '@/utils/formatters'

import {
    useRateTableConfigList,
    useRateTableActions,
    useRateTableFilters,
} from '../../hooks'
import type { RateTableConfig, RateTableRawResponse } from '../../types'
import { RateTableListProps } from '../../types/RateTable/RateTableList.types'

import ApplicabilityModal from './ApplicabilityModal'
import RateTableDataPanel from './RateTableDataPanel'
import RateTableSidePanel from './RateTableSidePanel'

// Status badge configuration based on rate table status
const getStatusConfig = (status: string) => {
    if (status === 'rate file is pending') {
        return {
            icon: <Clock className="w-3.5 h-3.5" />,
            variant: 'warning' as const,
        }
    }
    if (status === 'rate file is uploaded') {
        return {
            icon: <CheckCircle className="w-3.5 h-3.5" />,
            variant: 'success' as const,
        }
    }
    return {
        icon: <Clock className="w-3.5 h-3.5" />,
        variant: 'default' as const,
    }
}

// Transforms API response to the format needed for the component
const transformRateTableApiData = (
    apiData: RateTableRawResponse[]
): RateTableConfig[] => {
    return apiData.map((item) => ({
        ratetableid: item.ratetabletypeuid || item.ratetabledetailuid || 0,
        ratetabledetailuid: item.ratetabledetailuid || 0,
        ratetabletypeuid: item.ratetabletypeuid || 0,
        ratetablename: item.validationratetype || '',
        productid: item.productid || 0,
        status: item.status as RateTableConfig['status'],
        fromeffectivedate: item.fromeffectivedate || '',
        toeffectivedate: item.toeffectivedate || null,
        ismaxmatch: item.ratefiltertype === 'maxmatch',
        istemplate: item.template === 'template',
        addedby: item.editableby || '',
        addeddate: item.fromeffectivedate || '',
        editableby: item.editableby || '',
    }))
}

// ============================================================================
// Main Component
// ============================================================================

export default function RateTableList({
    useConfigApi = true,
    hideHeaderActions = false,
    editableby,
    onViewOverride,
    configApiParams,
}: RateTableListProps = {}) {
    const { t } = useTranslation()
    const { panel, actions, deleteConfirm, loading, dataPanel, applicability } =
        useRateTableActions()
    const { handleDeleteCancel, handleDeleteConfirm, deletingRateTable } =
        deleteConfirm
    const { selectedConfig } = useAuthStore()
    // Default API params if not provided via props
    const DEFAULT_CONFIG_PARAMS = {
        productid: selectedConfig?.productid ?? null,
        riderid: selectedConfig?.riderid ?? null,
        lob: selectedConfig?.lob || null,
        sublob: selectedConfig?.sublob || null,
        transactioncode: selectedConfig?.transactioncode || null,
        calcstep: selectedConfig?.calcstep || null,
        effectivedate: null,
        prodtype: selectedConfig?.prodtype || null,
        companycode: selectedConfig?.companycode || '',
        versionid: selectedConfig?.versionid || null,
        fieldsToMatch: ['productid', 'riderid', 'calcstep', 'transactioncode'],
        ratetype: selectedConfig?.ratetype || 'RATE',
        fromEffectiveDate: '',
        toEffectiveDate: '',
        ...(editableby && { editableby }),
        skipDateFilter: true,
    }

    // Fetch data
    const { data: configData = [], isLoading } = useRateTableConfigList(
        configApiParams || DEFAULT_CONFIG_PARAMS,
        useConfigApi
    )

    const rateTables = useMemo(
        () => transformRateTableApiData(useConfigApi ? configData : []),
        [useConfigApi, configData]
    )

    // Filter & sort
    const {
        searchTerm,
        setSearchTerm,
        filterFields,
        filterValues,
        handleFilterChange,
        handleFilterClear,
        sortedRateTables,
    } = useRateTableFilters(rateTables)

    // Column definitions
    const columns: IDraggableColumn<RateTableConfig>[] = useMemo(
        () => [
            {
                key: 'ratetablename',
                header: t('config.rateTables.name', 'RATE TABLE NAME'),
                sortable: true,
                width: '120px',
                render: (item) => (
                    <div className="font-medium text-gray-900 dark:text-white">
                        {item.ratetablename}
                    </div>
                ),
            },
            {
                key: 'status',
                header: t('config.rateTables.status.title', 'STATUS'),
                sortable: true,
                width: '120px',
                render: (item) => {
                    const statusConfig = getStatusConfig(item.status)
                    return (
                        <Badge
                            variant={statusConfig.variant}
                            icon={statusConfig.icon}
                        >
                            {item.status || '-'}
                        </Badge>
                    )
                },
            },
            {
                key: 'fromeffectivedate',
                header: t('config.rateTables.effectiveFrom', 'EFFECTIVE FROM'),
                sortable: true,
                width: '140px',
                render: (item) => formatDate(item.fromeffectivedate),
            },
            {
                key: 'toeffectivedate',
                sortable: true,
                header: t('config.rateTables.effectiveTo', 'EFFECTIVE TO'),
                width: '140px',
                render: (item) =>
                    item.toeffectivedate
                        ? formatDate(item.toeffectivedate as string)
                        : t('common.ongoing', 'Ongoing'),
            },
            {
                key: 'actions',
                header: '',
                width: '200px',
                render: (item) => {
                    // Action buttons configuration
                    const actionButtons = [
                        ...(!hideHeaderActions
                            ? [
                                  {
                                      tooltip: t('common.edit', 'Edit'),
                                      icon: <Edit className="w-4 h-4" />,
                                      onClick: () => actions.handleEdit(item),
                                  },
                              ]
                            : []),
                        {
                            tooltip: t('config.rateTables.viewData', 'View'),
                            icon: <Eye className="w-4 h-4" />,
                            onClick: () =>
                                onViewOverride
                                    ? onViewOverride(item)
                                    : actions.handleView(item),
                        },
                        {
                            tooltip: t('config.rateTables.upload', 'Upload'),
                            icon: <Upload className="w-4 h-4" />,
                            onClick: () => actions.handleUpload(item),
                            isUpload: true,
                        },
                        ...(!hideHeaderActions
                            ? [
                                  {
                                      tooltip: t(
                                          'config.rateTables.download',
                                          'Download data(.xlsx)'
                                      ),
                                      icon: <Download className="w-4 h-4" />,
                                      onClick: () =>
                                          actions.handleDownload(item),
                                  },
                              ]
                            : []),
                        {
                            tooltip: t('common.settings', 'Edit Applicability'),
                            icon: <Settings2Icon className="w-4 h-4" />,
                            onClick: () => actions.handleApplicability(item),
                        },
                        {
                            tooltip: t(
                                'common.copy',
                                'Add rate Table with new Effective Date'
                            ),
                            icon: <Copy className="w-4 h-4" />,
                            onClick: () => actions.handleCopyRateTable(item),
                        },
                        {
                            tooltip: t('common.delete', 'Delete'),
                            icon: <Trash2 className="w-4 h-4" />,
                            onClick: () => actions.handleDelete(item),
                        },
                    ]
                    return (
                        <div className="flex items-center gap-1">
                            {actionButtons.map((action, index) =>
                                action.isUpload && editableby ? (
                                    <PopoverMenu
                                        key={index}
                                        trigger={
                                            <TooltipIconButton
                                                tooltip={action.tooltip}
                                                icon={action.icon}
                                            />
                                        }
                                        items={[
                                            {
                                                key: 'bulkUpload',
                                                label: t(
                                                    'config.rateTables.bulkUpload',
                                                    'Bulk Upload'
                                                ),
                                                description: t(
                                                    'config.rateTables.bulkUploadDesc',
                                                    'Append new records'
                                                ),
                                                icon: FileUp,
                                                onClick: () =>
                                                    actions.handleUpload(item),
                                            },
                                            {
                                                key: 'bulkReplace',
                                                label: t(
                                                    'config.rateTables.bulkReplace',
                                                    'Bulk Replace'
                                                ),
                                                description: t(
                                                    'config.rateTables.bulkReplaceDesc',
                                                    'Replace all existing data'
                                                ),
                                                icon: RefreshCw,
                                                onClick: () =>
                                                    actions.handleBulkReplace(
                                                        item
                                                    ),
                                            },
                                        ]}
                                    />
                                ) : (
                                    <TooltipIconButton
                                        key={index}
                                        tooltip={action.tooltip}
                                        icon={action.icon}
                                        onClick={action.onClick}
                                    />
                                )
                            )}
                        </div>
                    )
                },
            },
        ],
        [t, actions, hideHeaderActions, editableby, onViewOverride]
    )

    const headerActions = useMemo(
        () => [
            {
                key: 'add',
                label: t('config.rateTables.addRateTable', 'Add Rate Table'),
                icon: <Plus className="w-4 h-4" />,
                onClick: actions.handleAdd,
                variant: 'primary' as const,
            },
        ],
        [t, actions.handleAdd]
    )

    return (
        <div className="space-y-6">
            {/* Header */}
            <ListingHeader
                title={t('config.rateTables.title', 'Rate Tables')}
                subtitle={t(
                    'config.rateTables.subtitle',
                    'Manage Rate Table And Sequence'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t(
                    'config.rateTables.searchPlaceholder',
                    'Search rate tables...'
                )}
                filters={hideHeaderActions ? undefined : filterFields}
                filterValues={hideHeaderActions ? undefined : filterValues}
                onFilterChange={
                    hideHeaderActions ? undefined : handleFilterChange
                }
                onFilterClear={
                    hideHeaderActions ? undefined : handleFilterClear
                }
                filterMode="sidebar"
                icon={Table}
                actions={hideHeaderActions ? undefined : headerActions}
            />
            <LoadingOverlay
                isLoading={loading.isActionLoading}
                message={
                    loading.isDownloading
                        ? t(
                              'config.rateTables.downloading',
                              'Downloading Excel...'
                          )
                        : t('config.rateTables.deleting', 'Deleting...')
                }
            >
                {/* rate table listing table */}
                <DraggableTable<RateTableConfig>
                    data={sortedRateTables}
                    columns={columns}
                    keyExtractor={(item) => `${item.ratetabledetailuid}`}
                    loading={isLoading}
                    emptyMessage={t(
                        'config.rateTables.noRateTables',
                        'No rate tables found'
                    )}
                    config={{
                        enablePagination: true,
                        enableSort: true,
                    }}
                    pagination={{
                        type: 'arrowpage',
                        pageSize: 10,
                        pageSizeOptions: [10, 20, 50],
                        showPageSize: true,
                    }}
                    stickyHeader
                />
            </LoadingOverlay>
            {/* rate table sidepanel */}
            <RateTableSidePanel
                isOpen={panel.isOpen}
                onClose={panel.close}
                editingRateTable={panel.editingRateTable}
                panelMode={panel.panelMode}
                editableby={editableby}
            />
            {/* rate table data panel (view) */}
            {dataPanel?.viewingRateTable ? (
                <RateTableDataPanel
                    isOpen={dataPanel.isDataPanelOpen}
                    onClose={dataPanel.closeDataPanel}
                    ratetabletypeuid={
                        dataPanel.viewingRateTable.ratetabletypeuid
                    }
                    ratetabledetailuid={
                        dataPanel.viewingRateTable.ratetabledetailuid
                    }
                    ratetablename={dataPanel.viewingRateTable.ratetablename}
                />
            ) : null}
            {/* edit applicability / add new rate table modal */}
            <ApplicabilityModal
                isOpen={applicability.isOpen}
                onClose={applicability.close}
                onSave={applicability.handleSave}
                isSaving={applicability.isSaving}
                mode={applicability.mode}
                rateTable={applicability.rateTable}
            />
            {/* delete confirmation modal */}
            <DeleteConfirmModal
                isOpen={!!deletingRateTable}
                onClose={handleDeleteCancel}
                onConfirm={handleDeleteConfirm}
                isDeleting={loading.isDeleting}
                title={t('config.rateTables.deleteTitle', 'Delete Rate Table')}
                message={t(
                    'config.rateTables.deleteWarning',
                    'Are you sure you want to delete this rate table? This action cannot be undone.'
                )}
                details={
                    deletingRateTable && (
                        <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
                            {deletingRateTable.ratetablename}
                        </p>
                    )
                }
            />
        </div>
    )
}
