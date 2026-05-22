/**
 * RI Product Config Page
 * Manages RI Product Group Master and Product Mappings
 */
import { GitMerge, Info, Link2, Package } from 'lucide-react'
import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'

import { useTranslation } from '@/context/LanguageContext'
import { PATHS } from '@/routes/paths'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { useProductsList } from '@/hooks/queries/useProductsList'

import type { Column, FilterGroup, TableAction } from '../../shared'
import {
    ActiveBadge,
    deleteAction,
    editAction,
    RiDataTable,
    RiPageHeader,
} from '../../shared'

import {
    DeleteRIProductConfigModal,
    SaveRIProductConfigModal,
} from './Components'
import type {
    IRIProductGroupMaster,
    IRIProductGroupMap,
} from './Components/types'
import { useRIProductConfig } from './hooks/useRIProductConfig'

export function RIProductConfig() {
    const { t } = useTranslation()
    const navigate = useNavigate()

    // State for mapped products popover
    const [hoveredCode, setHoveredCode] = useState<string | null>(null)
    const [popoverPos, setPopoverPos] = useState({ top: 0, left: 0 })

    const {
        data,
        isLoading,
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        statusFilter,
        setStatusFilter,
        selectedGroup,
        isEditModalOpen,
        setIsEditModalOpen,
        isDeleteModalOpen,
        setIsDeleteModalOpen,
        formData,
        formErrors,
        isSaving,
        wizardStep,
        setWizardStep,
        productMappings,
        handleAdd,
        handleEdit,
        handleDeleteClick,
        handleMappingClick,
        handleUpdateField,
        handleSaveWithoutMapping,
        handleNextStep,
        handleSaveProductMappings,
        handleDeleteConfirm,
        handleAddProductMapping,
        handleUpdateProductMapping,
        handleDeleteProductMapping,
        handleEditProductMapping,
        handleSaveProductMappingRow,
        loadData,
    } = useRIProductConfig()

    const { regcode, companycode } = getSelectedConfig()

    // Batch-fetch product mappings for all groups on current page
    const groupCodes = data.data.map((g) => g.riproductgroupcode)
    const { data: allProductMaps = {} } = useQuery<
        Record<string, IRIProductGroupMap[]>
    >({
        queryKey: ['ri', 'product-group-maps-batch', groupCodes],
        queryFn: async () => {
            const results = await Promise.all(
                groupCodes.map((code) =>
                    apiClient
                        .post(
                            API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MAP,
                            {
                                riproductgroupcode: code,
                                companycode,
                                regcode,
                            }
                        )
                        .then((res) =>
                            res.data?.statusCode === 200
                                ? (res.data.response as IRIProductGroupMap[]) ||
                                  []
                                : []
                        )
                        .catch(() => [] as IRIProductGroupMap[])
                )
            )
            return Object.fromEntries(
                groupCodes.map((code, i) => [code, results[i]])
            )
        },
        enabled: groupCodes.length > 0,
        staleTime: 2 * 60 * 1000,
    })

    // Batch-fetch cession counts for all groups on current page
    const { data: allCessionCounts = {} } = useQuery<Record<string, number>>({
        queryKey: ['ri', 'cession-counts-batch', groupCodes],
        queryFn: async () => {
            const results = await Promise.all(
                groupCodes.map((code) =>
                    apiClient
                        .post(API_ENDPOINTS.REINSURANCE.GET_RI_CESSION_GROUP, {
                            riproductgroupcode: code,
                            companycode,
                            regcode,
                        })
                        .then((res) =>
                            res.data?.statusCode === 200 &&
                            Array.isArray(res.data.response)
                                ? (res.data.response as unknown[]).length
                                : 0
                        )
                        .catch(() => 0)
                )
            )
            return Object.fromEntries(
                groupCodes.map((code, i) => [code, results[i]])
            )
        },
        enabled: groupCodes.length > 0,
        staleTime: 0, // Always refetch to get latest cession counts
    })

    // Build productid → productname and productid → lob lookup maps
    const { data: productsList = [] } = useProductsList()
    const { productNameMap, productLobMap } = useMemo(() => {
        const nameMap: Record<number, string> = {}
        const lobMap: Record<number, string> = {}
        for (const p of productsList) {
            nameMap[p.productid] = p.productname
            lobMap[p.productid] = p.lob ?? ''
        }
        return { productNameMap: nameMap, productLobMap: lobMap }
    }, [productsList])

    const formatDate = (date: string | null) => {
        if (!date) return '—'
        return new Date(date).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
    }

    // Table columns
    const columns: Column<IRIProductGroupMaster>[] = [
        {
            key: 'riproductgroupcode',
            header: t('reinsurance.riProductConfig.code', 'Group Code'),
            width: '130px',
            sortable: true,
            render: (item) => (
                <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded">
                    {item.riproductgroupcode}
                </span>
            ),
        },
        {
            key: 'riproductgroupname',
            header: t('reinsurance.riProductConfig.name', 'Group Name'),
            sortable: true,
            render: (item) => (
                <div className="flex items-center gap-1">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.riproductgroupname}
                    </span>
                    {item.description && (
                        <div className="relative group/info self-start mt-0.5">
                            <Info className="w-3 h-3 text-slate-400 dark:text-slate-500 cursor-pointer hover:text-primary-500 dark:hover:text-primary-400 transition-colors" />
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 opacity-0 group-hover/info:opacity-100 transition-opacity pointer-events-none z-20">
                                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg overflow-hidden">
                                    <div className="px-3 py-2 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                            Description
                                        </span>
                                    </div>
                                    <div className="px-3 py-2 text-xs text-slate-700 dark:text-slate-300 whitespace-normal leading-relaxed">
                                        {item.description}
                                    </div>
                                </div>
                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-200 dark:border-t-slate-700" />
                            </div>
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: 'productMappedCount',
            header: t(
                'reinsurance.riProductConfig.productsMapped',
                'Mapped Products'
            ),
            width: '140px',
            render: (item) => {
                const maps = allProductMaps[item.riproductgroupcode] ?? []
                const count = maps.length
                return (
                    <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 cursor-default"
                        onMouseEnter={(e) => {
                            if (count === 0) return
                            const rect = e.currentTarget.getBoundingClientRect()
                            const popoverWidth = 580
                            const left = Math.min(
                                rect.left,
                                window.innerWidth - popoverWidth - 16
                            )
                            setPopoverPos({ top: rect.top - 8, left })
                            setHoveredCode(item.riproductgroupcode)
                        }}
                        onMouseLeave={() => setHoveredCode(null)}
                    >
                        {count} {count === 1 ? 'Product' : 'Products'}
                    </span>
                )
            },
        },
        {
            key: 'cessionCount',
            header: t(
                'reinsurance.riProductConfig.cessions',
                'Cessions Configured'
            ),
            width: '150px',
            render: (item) => {
                const count = allCessionCounts[item.riproductgroupcode] ?? 0
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 cursor-default">
                        {count} {count === 1 ? 'Cession' : 'Cessions'}
                    </span>
                )
            },
        },
        {
            key: 'status',
            header: t('reinsurance.common.status', 'Status'),
            width: '100px',
            render: (item) => <ActiveBadge isActive={item.status === 'ACTV'} />,
        },
    ]

    // Filter groups
    const filterGroups: FilterGroup[] = useMemo(
        () => [
            {
                key: 'status',
                label: t('reinsurance.common.status', 'Status'),
                options: [
                    {
                        label: t('reinsurance.common.active', 'Active'),
                        value: 'ACTV',
                    },
                    {
                        label: t('reinsurance.common.inactive', 'Inactive'),
                        value: 'INACTV',
                    },
                ],
                value: statusFilter,
                onChange: setStatusFilter,
                placeholder: t(
                    'reinsurance.filters.selectStatus',
                    'Select Status'
                ),
            },
        ],
        [t, statusFilter, setStatusFilter]
    )

    // Custom mapping action builder
    const mappingAction: TableAction<IRIProductGroupMaster> = {
        icon: Link2,
        label: t('reinsurance.riProductConfig.mapping', 'Mapping'),
        onClick: (item: IRIProductGroupMaster) => handleMappingClick(item),
    }

    // Cession config action builder
    const cessionConfigAction: TableAction<IRIProductGroupMaster> = {
        icon: GitMerge,
        label: t('reinsurance.riProductConfig.cessionConfig', 'Cession Config'),
        onClick: (item: IRIProductGroupMaster) => {
            const mappedProducts = allProductMaps[item.riproductgroupcode] ?? []
            const lob =
                mappedProducts.length > 0
                    ? (productLobMap[mappedProducts[0].productid] ?? '')
                    : ''
            navigate(
                PATHS.REINSURANCE.MASTERS_RI_PRODUCT_CESSIONS.replace(
                    ':code',
                    item.riproductgroupcode
                ),
                {
                    state: {
                        productName: item.riproductgroupname,
                        productGroup: item,
                        lob,
                    },
                }
            )
        },
    }

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.riProductConfig.title',
                    'Reinsurance Products'
                )}
                subtitle={t(
                    'reinsurance.riProductConfig.subtitle',
                    'Manage Reinsurance Products groups and product mappings'
                )}
                icon={Package}
                searchPlaceholder={t(
                    'reinsurance.riProductConfig.searchPlaceholder',
                    'Search product groups...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onAdd={handleAdd}
                addLabel={t(
                    'reinsurance.riProductConfig.addNew',
                    'Add Reinsurance Product'
                )}
                onRefresh={loadData}
                filterGroups={filterGroups}
            />

            <RiDataTable
                data={data.data.map((item, index) => ({
                    ...item,
                    id:
                        item.riproductgroupmasterid != null
                            ? `${item.riproductgroupmasterid}-${index}`
                            : `group-${index}`,
                }))}
                columns={columns}
                isLoading={isLoading}
                compact
                actionsVariant="inline"
                page={page}
                pageSize={pageSize}
                total={data.total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                actions={[
                    editAction<IRIProductGroupMaster>(handleEdit),
                    mappingAction,
                    cessionConfigAction,
                    deleteAction<IRIProductGroupMaster>(handleDeleteClick),
                ]}
                emptyMessage={t(
                    'reinsurance.riProductConfig.noData',
                    'No product groups found'
                )}
            />

            {/* Save/Edit Modal with Wizard */}
            <SaveRIProductConfigModal
                isOpen={isEditModalOpen}
                onClose={() => {
                    setIsEditModalOpen(false)
                    setWizardStep(1)
                }}
                selectedGroup={selectedGroup}
                formData={formData}
                formErrors={formErrors}
                isSaving={isSaving}
                wizardStep={wizardStep}
                setWizardStep={setWizardStep}
                productMappings={productMappings}
                onUpdateField={handleUpdateField}
                onSaveWithoutMapping={handleSaveWithoutMapping}
                onNextStep={handleNextStep}
                onSaveProductMappings={handleSaveProductMappings}
                onAddProductMapping={handleAddProductMapping}
                onUpdateProductMapping={handleUpdateProductMapping}
                onDeleteProductMapping={handleDeleteProductMapping}
                onEditProductMapping={handleEditProductMapping}
                onSaveProductMappingRow={handleSaveProductMappingRow}
            />

            {/* Delete Modal */}
            <DeleteRIProductConfigModal
                isOpen={isDeleteModalOpen}
                group={selectedGroup}
                isDeleting={isSaving}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDeleteConfirm}
            />

            {/* Mapped Products portal popover */}
            {hoveredCode &&
                createPortal(
                    <div
                        className="fixed z-[9999] pointer-events-none"
                        style={{
                            top: popoverPos.top,
                            left: popoverPos.left,
                            transform: 'translateY(-100%)',
                        }}
                    >
                        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl overflow-hidden min-w-[560px]">
                            {/* Header */}
                            <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Mapped Products (
                                    {(allProductMaps[hoveredCode] ?? []).length}
                                    )
                                </span>
                            </div>
                            {/* Table */}
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-slate-100 dark:border-slate-700">
                                        {[
                                            'Product Name (ID)',
                                            'From Effective',
                                            'To Effective',
                                            'From UW',
                                            'To UW',
                                        ].map((h) => (
                                            <th
                                                key={h}
                                                className="px-3 py-2 text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap"
                                            >
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                    {(allProductMaps[hoveredCode] ?? []).map(
                                        (map, idx) => (
                                            <tr key={idx}>
                                                <td className="px-3 py-2 text-xs font-medium text-slate-800 dark:text-white whitespace-nowrap">
                                                    {productNameMap[
                                                        map.productid
                                                    ]
                                                        ? `${productNameMap[map.productid]} (${map.productid})`
                                                        : `ID: ${map.productid}`}
                                                </td>
                                                <td className="px-3 py-2 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                                    {formatDate(
                                                        map.fromeffectivedate
                                                    )}
                                                </td>
                                                <td className="px-3 py-2 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                                    {formatDate(
                                                        map.toeffectivedate
                                                    )}
                                                </td>
                                                <td className="px-3 py-2 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                                    {formatDate(map.fromuwdate)}
                                                </td>
                                                <td className="px-3 py-2 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                                    {formatDate(map.touwdate)}
                                                </td>
                                            </tr>
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-slate-200 dark:border-t-slate-700 ml-4" />
                    </div>,
                    document.body
                )}
        </div>
    )
}

export default RIProductConfig
