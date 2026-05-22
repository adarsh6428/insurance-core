/**
 * Reinsurance Product Page - Cession Config
 * Displays cession configurations with Product/Coverage/Custom mappings
 * Uses GetRICessionGroup API for listing
 */
import { useNavigate } from 'react-router-dom'
import { useCallback, useState, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import {
    Calendar,
    Eye,
    Layers,
    Package,
    Pencil,
    Search,
    Trash2,
    X,
    AlertCircle,
    Loader2,
} from 'lucide-react'
import { Modal, Button } from '@/components/ui'
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import type { Column } from '../../shared'
import { RiDataTable, RiPageHeader } from '../../shared'

// ============================================================================
// TYPES
// ============================================================================

// RI Product Group Master interface
interface RIProductGroupMaster {
    riproductgroupmasterid: number
    riproductgroupcode: string
    riproductgroupname: string
    description: string | null
    status: string
    metadata: unknown
    regcode: string
    companycode: string
    addedby: string
    addedon: string
    updatedby: string | null
    updatedon: string | null
}

// RI Cession Group interface (from API)
interface RICessionGroup {
    ricessiongroupid: number
    cessiongroupcode: string
    cessionname: string | null
    cessionbasis: string | null
    riproductgroupcode: string
    riprogramgroupcode: string
    ricessiongrouprule: string | null
    cessionvariation: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromuwdate: string | null
    touwdate: string | null
    hasadditionalprogramvariation: boolean
    sitype: string | null
    siattribute: string | null
    premiumtype: string | null
    premiumattribute: string | null
    metadata: unknown
    regcode: string
    companycode: string
}

// ============================================================================
// HELPERS
// ============================================================================

function formatDate(dateString: string | null): string {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

function formatCessionBasis(
    basis: string | null
): 'Product' | 'Coverage' | 'Custom' {
    if (!basis) return 'Product'
    const lower = basis.toLowerCase()
    if (lower === 'product') return 'Product'
    if (lower === 'coveragegroup' || lower === 'coverage') return 'Coverage'
    return 'Custom'
}

// ============================================================================
// COMPONENT
// ============================================================================

export function ReinsuranceProduct() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const { companycode, regcode } = getSelectedConfig()

    // State
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    // Product selection modal state
    const [isProductModalOpen, setIsProductModalOpen] = useState(false)
    const [productSearchTerm, setProductSearchTerm] = useState('')

    // Delete modal state
    const [deleteItem, setDeleteItem] = useState<RICessionGroup | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    // ========================================================================
    // DATA FETCHING
    // ========================================================================

    // Fetch RI Cession Group list
    const {
        data: cessionGroups = [],
        isLoading,
        refetch,
    } = useQuery({
        queryKey: ['ri', 'cessionGroup', 'list', { companycode, regcode }],
        queryFn: async () => {
            const response = await apiClient.post<{
                statusCode: number
                response: RICessionGroup[]
                message?: Array<{ key: string; value: string }>
            }>(API_ENDPOINTS.REINSURANCE.GET_RI_CESSION_GROUP, {
                ricessiongroupid: null,
                cessiongroupcode: null,
                riproductgroupcode: null,
                riprogramgroupcode: null,
                companycode,
                regcode,
            })

            if (response.data?.statusCode === 200 && response.data?.response) {
                return response.data.response
            }
            return []
        },
        staleTime: 30 * 1000,
    })

    // Fetch RI Product Group Master list for modal
    const { data: productGroups = [], isLoading: isLoadingProducts } = useQuery(
        {
            queryKey: ['ri', 'productGroupMaster', 'modal'],
            queryFn: async () => {
                const response = await apiClient.post<{
                    statusCode: number
                    response: RIProductGroupMaster[]
                    message?: Array<{ key: string; value: string }>
                }>(API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MASTER, {
                    riproductgroupmasterid: null,
                    riproductgroupcode: null,
                    riproductgroupname: null,
                    status: 'ACTV',
                    companycode,
                    regcode,
                    appcode: 'INSURANCEAPP',
                })

                if (
                    response.data?.statusCode === 200 &&
                    response.data?.response
                ) {
                    return response.data.response
                }
                return []
            },
            staleTime: 5 * 60 * 1000,
            enabled: isProductModalOpen,
        }
    )

    // ========================================================================
    // FILTERED DATA
    // ========================================================================

    // Filter cession groups based on search
    const filteredData = useMemo(() => {
        if (!searchTerm) return cessionGroups
        const searchLower = searchTerm.toLowerCase()
        return cessionGroups.filter(
            (item) =>
                item.cessionname?.toLowerCase().includes(searchLower) ||
                item.cessiongroupcode?.toLowerCase().includes(searchLower) ||
                item.riproductgroupcode?.toLowerCase().includes(searchLower)
        )
    }, [cessionGroups, searchTerm])

    // Filter product groups based on search
    const filteredProducts = useMemo(() => {
        if (!productSearchTerm) return productGroups
        const searchLower = productSearchTerm.toLowerCase()
        return productGroups.filter(
            (p) =>
                p.riproductgroupname?.toLowerCase().includes(searchLower) ||
                p.riproductgroupcode?.toLowerCase().includes(searchLower)
        )
    }, [productGroups, productSearchTerm])

    // ========================================================================
    // HANDLERS
    // ========================================================================

    const handleAddCession = useCallback(() => {
        setIsProductModalOpen(true)
    }, [])

    const handleProductSelect = useCallback(
        (productGroup: RIProductGroupMaster) => {
            setIsProductModalOpen(false)
            setProductSearchTerm('')
            // Map to format expected by AddCessionPage
            navigate('/reinsurance/cessionconfig/addcession', {
                state: {
                    product: {
                        productCode: productGroup.riproductgroupcode,
                        productName: productGroup.riproductgroupname,
                        productId: productGroup.riproductgroupmasterid,
                    },
                    // Also pass full productGroup data for future use
                    productGroup: {
                        riproductgroupmasterid:
                            productGroup.riproductgroupmasterid,
                        riproductgroupcode: productGroup.riproductgroupcode,
                        riproductgroupname: productGroup.riproductgroupname,
                        description: productGroup.description,
                        status: productGroup.status,
                    },
                },
            })
        },
        [navigate]
    )

    const handleView = useCallback(
        (item: RICessionGroup) => {
            navigate(
                `/reinsurance/cessionconfig/${item.ricessiongroupid}/view`,
                {
                    state: {
                        cessionGroup: item,
                        // Map to product format for compatibility
                        product: {
                            productCode: item.riproductgroupcode,
                            productName: item.riproductgroupcode, // Will be enriched in AddCessionPage
                            productId: item.ricessiongroupid,
                        },
                    },
                }
            )
        },
        [navigate]
    )

    const handleEdit = useCallback(
        (item: RICessionGroup) => {
            navigate(
                `/reinsurance/cessionconfig/${item.ricessiongroupid}/edit`,
                {
                    state: {
                        cessionGroup: item,
                        // Map to product format for compatibility
                        product: {
                            productCode: item.riproductgroupcode,
                            productName: item.riproductgroupcode, // Will be enriched in AddCessionPage
                            productId: item.ricessiongroupid,
                        },
                    },
                }
            )
        },
        [navigate]
    )

    const handleDeleteClick = useCallback((item: RICessionGroup) => {
        setDeleteItem(item)
    }, [])

    const handleDeleteConfirm = useCallback(async () => {
        if (!deleteItem) return

        setIsDeleting(true)
        try {
            const response = await apiClient.post<{
                statusCode: number
                response: boolean
                message?: Array<{ key: string; value: string }>
            }>(API_ENDPOINTS.REINSURANCE.DELETE_RI_CESSION_GROUP, {
                ricessiongroupid: deleteItem.ricessiongroupid,
                companycode,
            })

            if (response.data?.statusCode === 200) {
                setDeleteItem(null)
                queryClient.invalidateQueries({
                    queryKey: ['ri', 'cessionGroup'],
                })
            } else {
                const errorMsg =
                    response.data?.message?.[0]?.value || 'Failed to delete'
                console.error('Delete failed:', errorMsg)
                alert(errorMsg)
            }
        } catch (error) {
            console.error('Delete error:', error)
            alert('Failed to delete cession group')
        } finally {
            setIsDeleting(false)
        }
    }, [deleteItem, companycode, queryClient])

    // ========================================================================
    // TABLE COLUMNS
    // ========================================================================

    const columns: Column<RICessionGroup>[] = useMemo(
        () => [
            {
                key: 'cessionname',
                header: t(
                    'reinsurance.pages.cessionConfig.columns.cessionName',
                    'Cession Name / Group Code'
                ),
                sortable: true,
                render: (item) => (
                    <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg shrink-0 bg-blue-100 dark:bg-blue-900/30">
                            <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                                {item.cessionname || 'Unnamed'}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                                {item.cessiongroupcode}
                            </div>
                            <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                Product: {item.riproductgroupcode}
                            </div>
                        </div>
                    </div>
                ),
            },
            {
                key: 'cessionbasis',
                header: t(
                    'reinsurance.pages.cessionConfig.columns.basisOfCession',
                    'Basis of Cession'
                ),
                width: '140px',
                render: (item) => {
                    const basis = formatCessionBasis(item.cessionbasis)
                    return (
                        <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                                basis === 'Product'
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                    : basis === 'Coverage'
                                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                                      : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                            }`}
                        >
                            {basis}
                        </span>
                    )
                },
            },
            {
                key: 'riprogramgroupcode',
                header: t(
                    'reinsurance.pages.cessionConfig.columns.programGroup',
                    'Program Group'
                ),
                width: '140px',
                render: (item) => (
                    <span className="text-sm text-slate-700 dark:text-slate-300 font-mono">
                        {item.riprogramgroupcode}
                    </span>
                ),
            },
            {
                key: 'hasadditionalprogramvariation',
                header: t(
                    'reinsurance.pages.cessionConfig.columns.hasVariation',
                    'Has Variation'
                ),
                width: '120px',
                render: (item) => (
                    <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                            item.hasadditionalprogramvariation
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                    >
                        {item.hasadditionalprogramvariation ? 'Yes' : 'No'}
                    </span>
                ),
            },
            {
                key: 'sitype',
                header: t(
                    'reinsurance.pages.cessionConfig.columns.siType',
                    'SI Type'
                ),
                width: '120px',
                render: (item) => (
                    <span className="text-sm text-slate-700 dark:text-slate-300">
                        {item.sitype || '-'}
                    </span>
                ),
            },
            {
                key: 'effectivePeriod',
                header: t(
                    'reinsurance.pages.cessionConfig.columns.effectivePeriod',
                    'Effective Period'
                ),
                width: '170px',
                render: (item) => (
                    <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        <div className="text-sm">
                            <div className="text-gray-900 dark:text-white">
                                {formatDate(item.fromeffectivedate)}
                            </div>
                            <div className="text-gray-500 dark:text-gray-400">
                                to {formatDate(item.toeffectivedate)}
                            </div>
                        </div>
                    </div>
                ),
            },
            {
                key: 'actions',
                header: t('common.actions', 'Actions'),
                width: '120px',
                render: (item) => (
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => handleView(item)}
                            className="p-1.5 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-600 dark:text-blue-400 transition-colors"
                            title={t('common.view', 'View')}
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => handleEdit(item)}
                            className="p-1.5 rounded hover:bg-amber-50 dark:hover:bg-amber-900/20 text-amber-600 dark:text-amber-400 transition-colors"
                            title={t('common.edit', 'Edit')}
                        >
                            <Pencil className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => handleDeleteClick(item)}
                            className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 transition-colors"
                            title={t('common.delete', 'Delete')}
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                ),
            },
        ],
        [t, handleView, handleEdit, handleDeleteClick]
    )

    // ========================================================================
    // RENDER
    // ========================================================================

    return (
        <div className="p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.cessionConfig.title',
                    'Cession Config'
                )}
                subtitle={t(
                    'reinsurance.pages.cessionConfig.subtitle',
                    'Manage cession configurations with product, coverage, and custom mappings'
                )}
                icon={Layers}
                searchPlaceholder={t(
                    'reinsurance.pages.cessionConfig.searchPlaceholder',
                    'Search cessions...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onRefresh={refetch}
                onAdd={handleAddCession}
                addLabel={t(
                    'reinsurance.pages.cessionConfig.addButton',
                    'Add Cession'
                )}
            />

            <RiDataTable
                data={filteredData}
                columns={columns}
                isLoading={isLoading}
                page={page}
                pageSize={pageSize}
                total={filteredData.length}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                emptyMessage={t(
                    'reinsurance.pages.cessionConfig.noData',
                    'No cession configurations found'
                )}
            />

            {/* Product Group Selection Modal */}
            <Modal
                isOpen={isProductModalOpen}
                onClose={() => {
                    setIsProductModalOpen(false)
                    setProductSearchTerm('')
                }}
                title={t(
                    'reinsurance.pages.cessionConfig.selectProductGroup',
                    'Select Product Group'
                )}
                icon={<Package className="w-5 h-5" />}
                size="2xl"
            >
                <div className="space-y-4">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            value={productSearchTerm}
                            onChange={(e) =>
                                setProductSearchTerm(e.target.value)
                            }
                            placeholder={t(
                                'reinsurance.pages.cessionConfig.searchProductGroups',
                                'Search product groups...'
                            )}
                            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                        {productSearchTerm && (
                            <button
                                onClick={() => setProductSearchTerm('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
                            >
                                <X className="w-4 h-4 text-slate-400" />
                            </button>
                        )}
                    </div>

                    {/* Product Groups List */}
                    <div className="max-h-[400px] overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg">
                        {isLoadingProducts ? (
                            <div className="p-8 text-center text-slate-500">
                                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                                {t('common.loading', 'Loading...')}
                            </div>
                        ) : filteredProducts.length === 0 ? (
                            <div className="p-8 text-center text-slate-500">
                                {t(
                                    'reinsurance.pages.cessionConfig.noProductGroupsFound',
                                    'No product groups found'
                                )}
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {filteredProducts.map((productGroup) => (
                                    <button
                                        key={
                                            productGroup.riproductgroupmasterid
                                        }
                                        onClick={() =>
                                            handleProductSelect(productGroup)
                                        }
                                        className="w-full flex items-center gap-3 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-left"
                                    >
                                        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg shrink-0">
                                            <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="font-medium text-slate-900 dark:text-white truncate">
                                                {
                                                    productGroup.riproductgroupname
                                                }
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                                {
                                                    productGroup.riproductgroupcode
                                                }
                                            </div>
                                            {productGroup.description && (
                                                <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 truncate">
                                                    {productGroup.description}
                                                </div>
                                            )}
                                        </div>
                                        <span
                                            className={`px-2 py-1 text-xs font-medium rounded ${
                                                productGroup.status === 'ACTV'
                                                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                            }`}
                                        >
                                            {productGroup.status === 'ACTV'
                                                ? 'Active'
                                                : productGroup.status}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                title={t(
                    'reinsurance.pages.cessionConfig.deleteTitle',
                    'Delete Cession Group'
                )}
                icon={<AlertCircle className="w-5 h-5 text-red-500" />}
                size="md"
            >
                <div className="space-y-4">
                    <p className="text-slate-600 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.cessionConfig.deleteConfirmation',
                            'Are you sure you want to delete this cession group?'
                        )}
                    </p>
                    {deleteItem && (
                        <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                            <div className="font-medium text-slate-900 dark:text-white">
                                {deleteItem.cessionname || 'Unnamed'}
                            </div>
                            <div className="text-sm text-slate-500 dark:text-slate-400 font-mono">
                                {deleteItem.cessiongroupcode}
                            </div>
                        </div>
                    )}
                    <p className="text-sm text-red-600 dark:text-red-400">
                        {t(
                            'reinsurance.pages.cessionConfig.deleteWarning',
                            'This action cannot be undone.'
                        )}
                    </p>
                    <div className="flex justify-end gap-3 pt-2">
                        <Button
                            variant="outline"
                            onClick={() => setDeleteItem(null)}
                            disabled={isDeleting}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteConfirm}
                            loading={isDeleting}
                        >
                            {t('common.delete', 'Delete')}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    )
}

export default ReinsuranceProduct
