/**
 * Cession Config Page
 * Lists RI Cession Groups with search, pagination, and delete actions
 * Also allows selecting an RI Product Group before adding a new cession
 */
import { useMemo, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
    GitMerge,
    Pencil,
    Trash2,
    CheckCircle2,
    XCircle,
    Eye,
    X,
    Search,
    FileText,
    Database,
} from 'lucide-react'

import { IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { PATHS } from '@/routes/paths'
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'

import type { Column } from '../../shared'
import { RiDataTable, RiPageHeader } from '../../shared'

import { useCessionConfig } from './hooks/useCessionConfig'
import type { IRICessionGroup, IDeleteRICessionGroupRequest } from './types'
import { DeleteConfirmModal } from './components/DeleteConfirmModal'

// RI Product Group Master interface
interface RIProductGroupMaster {
    riproductgroupmasterid: number
    riproductgroupcode: string
    riproductgroupname: string
    description: string | null
    status: string
}

interface RIProgramGroup {
    riprogramgroupid: number
    riprogramgroupcode: string
    riprogramgroupname: string
}

function BasisBadge({ basis }: { basis: string | null }) {
    if (!basis) return <span className="text-xs text-gray-400">—</span>
    const upper = basis.toUpperCase()
    const config =
        upper === 'PRODUCT'
            ? {
                  label: 'Product',
                  cls: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
              }
            : upper === 'COVERAGEGROUPCODE'
              ? {
                    label: 'Coverage',
                    cls: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
                }
              : {
                    label: 'Custom',
                    cls: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
                }
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full ${config.cls}`}
        >
            {config.label}
        </span>
    )
}

interface CessionCondition {
    attribute: string
    comparer: string
    values: string
}

interface ParsedCessionRule {
    conditions: CessionCondition[]
    logicalOperator: string | null
}

function parseCessionRule(ruleJson: string | null): ParsedCessionRule {
    if (!ruleJson) return { conditions: [], logicalOperator: null }
    try {
        const parsed = JSON.parse(ruleJson) as {
            conditions?: CessionCondition[]
            logicalOperator?: string
        }
        return {
            conditions: parsed.conditions || [],
            logicalOperator: parsed.logicalOperator || null,
        }
    } catch {
        return { conditions: [], logicalOperator: null }
    }
}

function CessionRuleCell({ ruleJson }: { ruleJson: string | null }) {
    const { conditions, logicalOperator } = parseCessionRule(ruleJson)
    const [tooltipPos, setTooltipPos] = useState<{
        top: number
        left: number
    } | null>(null)
    const triggerRef = useRef<HTMLSpanElement>(null)

    if (conditions.length === 0) {
        return (
            <span className="text-xs text-gray-400 dark:text-gray-500">NA</span>
        )
    }

    const handleMouseEnter = () => {
        if (!triggerRef.current) return
        const rect = triggerRef.current.getBoundingClientRect()
        setTooltipPos({
            top: rect.bottom + window.scrollY + 4,
            left: rect.left + window.scrollX,
        })
    }

    const handleMouseLeave = () => setTooltipPos(null)

    return (
        <>
            <span
                ref={triggerRef}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 cursor-default"
            >
                <FileText className="w-3 h-3" />
                {conditions.length} Rule{conditions.length > 1 ? 's' : ''}
            </span>

            {tooltipPos &&
                createPortal(
                    <div
                        style={{
                            position: 'absolute',
                            top: tooltipPos.top,
                            left: tooltipPos.left,
                            zIndex: 9999,
                        }}
                        onMouseEnter={() => setTooltipPos(tooltipPos)}
                        onMouseLeave={handleMouseLeave}
                    >
                        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl min-w-[360px]">
                            <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                                    Cession Rule Conditions
                                </span>
                                {logicalOperator && (
                                    <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                        {logicalOperator}
                                    </span>
                                )}
                            </div>
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="bg-slate-50 dark:bg-slate-700/50">
                                        <th className="px-3 py-1.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                            Attribute
                                        </th>
                                        <th className="px-3 py-1.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                            Condition
                                        </th>
                                        <th className="px-3 py-1.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                            Value
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                    {conditions.map((c, i) => (
                                        <tr
                                            key={i}
                                            className="hover:bg-slate-50 dark:hover:bg-slate-700/30"
                                        >
                                            <td className="px-3 py-1.5 font-mono text-slate-700 dark:text-slate-300">
                                                {c.attribute || '—'}
                                            </td>
                                            <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">
                                                {c.comparer || '—'}
                                            </td>
                                            <td className="px-3 py-1.5 text-slate-700 dark:text-slate-300">
                                                {c.values || '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    )
}

function formatDate(dateStr: string | null): string | null {
    if (!dateStr) return null
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

function formatDateRange(from: string | null, to: string | null): string {
    const f = formatDate(from)
    const t = formatDate(to)
    if (!f && !t) return '—'
    if (f && !t) return `${f} →`
    if (!f && t) return `→ ${t}`
    return `${f} – ${t}`
}

// Product Selection Modal Component
function ProductSelectionModal({
    isOpen,
    products,
    isLoading,
    searchTerm,
    onSearchChange,
    onSelect,
    onClose,
}: {
    isOpen: boolean
    products: RIProductGroupMaster[]
    isLoading: boolean
    searchTerm: string
    onSearchChange: (term: string) => void
    onSelect: (product: RIProductGroupMaster) => void
    onClose: () => void
}) {
    if (!isOpen) return null

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Select RI Product Group
                    </h2>
                    <IconButton
                        icon={<X />}
                        variant="ghost"
                        size="sm"
                        onClick={onClose}
                        className="text-slate-500"
                        aria-label="Close"
                    />
                </div>

                {/* Search */}
                <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search product groups..."
                            value={searchTerm}
                            onChange={(e) => onSearchChange(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>
                </div>

                {/* Product List */}
                <div className="flex-1 overflow-y-auto p-4">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="text-sm text-slate-500 dark:text-slate-400">
                                Loading products...
                            </div>
                        </div>
                    ) : products.length === 0 ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="text-sm text-slate-500 dark:text-slate-400">
                                No products found
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {products.map((product) => (
                                <button
                                    key={product.riproductgroupmasterid}
                                    onClick={() => {
                                        onSelect(product)
                                        onClose()
                                    }}
                                    className="w-full p-4 text-left border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-700 transition-colors group"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                                                {product.riproductgroupname}
                                            </div>
                                            <div className="text-sm text-slate-500 dark:text-slate-400 font-mono">
                                                {product.riproductgroupcode}
                                            </div>
                                            {product.description && (
                                                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                                                    {product.description}
                                                </div>
                                            )}
                                        </div>
                                        <div className="ml-2 px-2 py-1 rounded text-xs font-medium bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                                            {product.status}
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export function CessionConfig() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    // Product selection modal state
    const [isProductModalOpen, setIsProductModalOpen] = useState(false)
    const [productSearchTerm, setProductSearchTerm] = useState('')

    const { companycode, regcode } = getSelectedConfig()

    const {
        data,
        isLoading,
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        isDeleteConfirmOpen,
        isDeleting,
        selectedGroup,
        handleDeleteRequest,
        handleDeleteCancel,
        handleDeleteConfirm,
        loadData,
    } = useCessionConfig()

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
        }
    )

    const productGroupMap = useMemo(
        () =>
            Object.fromEntries(
                productGroups.map((p) => [
                    p.riproductgroupcode,
                    p.riproductgroupname,
                ])
            ),
        [productGroups]
    )

    // Fetch RI Program Groups for name lookup
    const { data: programGroups = [] } = useQuery({
        queryKey: ['ri', 'programGroups', 'listing'],
        queryFn: async () => {
            const response = await apiClient.post<{
                statusCode: number
                response: RIProgramGroup[]
            }>(API_ENDPOINTS.REINSURANCE.GET_RIGROUP, { companycode, regcode })
            return response.data?.statusCode === 200
                ? response.data.response
                : []
        },
        staleTime: 5 * 60 * 1000,
    })

    const programGroupMap = useMemo(
        () =>
            Object.fromEntries(
                programGroups.map((p) => [
                    p.riprogramgroupcode,
                    p.riprogramgroupname,
                ])
            ),
        [programGroups]
    )

    // Filter product groups based on search
    const filteredProducts = useMemo(() => {
        if (!productSearchTerm) return productGroups
        const searchLower = productSearchTerm.toLowerCase()
        return productGroups.filter(
            (p) =>
                p.riproductgroupcode?.toLowerCase().includes(searchLower) ||
                p.riproductgroupname?.toLowerCase().includes(searchLower)
        )
    }, [productGroups, productSearchTerm])

    const handleProductSelect = (productGroup: RIProductGroupMaster) => {
        setIsProductModalOpen(false)
        setProductSearchTerm('')
        navigate(PATHS.REINSURANCE.MASTERS_CESSION_CONFIG_ADD, {
            state: {
                product: {
                    productCode: productGroup.riproductgroupcode,
                    productName: productGroup.riproductgroupname,
                    productId: productGroup.riproductgroupmasterid,
                },
                // Also pass full productGroup data for future use
                productGroup: {
                    riproductgroupmasterid: productGroup.riproductgroupmasterid,
                    riproductgroupcode: productGroup.riproductgroupcode,
                    riproductgroupname: productGroup.riproductgroupname,
                    description: productGroup.description,
                    status: productGroup.status,
                },
            },
        })
    }

    const handleView = (item: IRICessionGroup) => {
        navigate(`/reinsurance/cessionconfig/${item.ricessiongroupid}/view`, {
            state: {
                cessionGroup: item,
            },
        })
    }

    const handleEdit = (item: IRICessionGroup) => {
        navigate(`/reinsurance/cessionconfig/${item.ricessiongroupid}/edit`, {
            state: {
                cessionGroup: item,
            },
        })
    }

    const handleAttrMap = (item: IRICessionGroup) => {
        navigate(
            `/reinsurance/cessionconfig/${item.ricessiongroupid}/attrmap`,
            {
                state: {
                    cessionGroup: {
                        ricessiongroupid: item.ricessiongroupid,
                        cessiongroupcode: item.cessiongroupcode,
                        cessionname: item.cessionname,
                        riproductgroupcode: item.riproductgroupcode,
                        riproductgroupname:
                            productGroupMap[item.riproductgroupcode] ||
                            item.riproductgroupcode,
                    },
                },
            }
        )
    }

    const handleDeleteClick = (item: IRICessionGroup) => {
        handleDeleteRequest(item)
    }

    const columns: Column<IRICessionGroup>[] = useMemo(
        () => [
            {
                key: 'cessionname',
                header: t(
                    'reinsurance.cessionConfig.cessionName',
                    'Cession Name / Code'
                ),
                width: '200px',
                sortable: true,
                render: (item) => (
                    <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-sm text-gray-900 dark:text-white">
                            {item.cessionname || '—'}
                        </span>
                        <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                            {item.cessiongroupcode}
                        </span>
                    </div>
                ),
            },
            {
                key: 'ricessiongrouprule',
                header: t(
                    'reinsurance.cessionConfig.cessionRule',
                    'Cession Rule'
                ),
                width: '110px',
                render: (item) => (
                    <CessionRuleCell ruleJson={item.ricessiongrouprule} />
                ),
            },
            {
                key: 'riproductgroupcode',
                header: t(
                    'reinsurance.cessionConfig.productGroup',
                    'Product / Program Group'
                ),
                width: '220px',
                render: (item) => (
                    <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                            {productGroupMap[item.riproductgroupcode] || '—'}
                        </span>
                        {item.riprogramgroupcode && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                {programGroupMap[item.riprogramgroupcode] ||
                                    item.riprogramgroupcode}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'cessionbasis',
                header: t('reinsurance.cessionConfig.basis', 'Basis'),
                width: '100px',
                render: (item) => <BasisBadge basis={item.cessionbasis} />,
            },
            {
                key: 'hasadditionalprogramvariation',
                header: t(
                    'reinsurance.cessionConfig.hasAdditionalProgram',
                    'Program Variation'
                ),
                width: '130px',
                render: (item) =>
                    item.hasadditionalprogramvariation ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="w-3 h-3" />
                            {t('common.yes', 'Yes')}
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                            <XCircle className="w-3 h-3" />
                            {t('common.no', 'No')}
                        </span>
                    ),
            },
            {
                key: 'effectivePeriod',
                header: t(
                    'reinsurance.cessionConfig.effectivePeriod',
                    'Effective Period'
                ),
                width: '200px',
                render: (item) => (
                    <span className="text-sm text-gray-600 dark:text-gray-400 tabular-nums">
                        {formatDateRange(
                            item.fromeffectivedate,
                            item.toeffectivedate
                        )}
                    </span>
                ),
            },
            {
                key: 'actions',
                header: t('common.actions', 'Actions'),
                width: '130px',
                render: (item) => (
                    <div className="flex items-center gap-1">
                        <IconButton
                            icon={<Pencil />}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(item)}
                            className="text-blue-600 dark:text-blue-400 hover:bg-blue-50! dark:hover:bg-blue-900/20!"
                            aria-label={t('common.edit', 'Edit')}
                        />
                        <IconButton
                            icon={<Eye />}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleView(item)}
                            className="text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50! dark:hover:bg-indigo-900/20!"
                            aria-label={t('common.view', 'View')}
                        />
                        <IconButton
                            icon={<Database />}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleAttrMap(item)}
                            className="text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50! dark:hover:bg-emerald-900/20!"
                            aria-label={t(
                                'reinsurance.attrMap.pageTitle',
                                'Attribute Mappings'
                            )}
                        />
                        <IconButton
                            icon={<Trash2 />}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteClick(item)}
                            className="text-red-600 dark:text-red-400 hover:bg-red-50! dark:hover:bg-red-900/20!"
                            aria-label={t('common.delete', 'Delete')}
                        />
                    </div>
                ),
            },
        ],
        [
            t,
            handleDeleteRequest,
            handleView,
            handleEdit,
            handleAttrMap,
            handleDeleteClick,
        ]
    )

    return (
        <div className="p-6">
            <RiPageHeader
                title={t('reinsurance.cessionConfig.title', 'Cession Config')}
                subtitle={t(
                    'reinsurance.cessionConfig.subtitle',
                    'Manage RI cession groups and program group mappings'
                )}
                icon={GitMerge}
                searchPlaceholder={t(
                    'reinsurance.cessionConfig.searchPlaceholder',
                    'Search by product group code...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onRefresh={loadData}
                onAdd={() => setIsProductModalOpen(true)}
                addLabel={t(
                    'reinsurance.cessionConfig.addButton',
                    'Add Cession Group'
                )}
            />

            <RiDataTable
                data={data.data}
                columns={columns}
                isLoading={isLoading}
                page={page}
                pageSize={pageSize}
                total={data.total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                emptyMessage={t(
                    'reinsurance.cessionConfig.noData',
                    'No cession groups found'
                )}
                compact
            />

            <DeleteConfirmModal
                isOpen={isDeleteConfirmOpen}
                isDeleting={isDeleting}
                cessionname={selectedGroup?.cessionname ?? null}
                cessiongroupcode={selectedGroup?.cessiongroupcode ?? ''}
                onConfirm={handleDeleteConfirm}
                onCancel={handleDeleteCancel}
            />

            <ProductSelectionModal
                isOpen={isProductModalOpen}
                products={filteredProducts}
                isLoading={isLoadingProducts}
                searchTerm={productSearchTerm}
                onSearchChange={setProductSearchTerm}
                onSelect={handleProductSelect}
                onClose={() => {
                    setIsProductModalOpen(false)
                    setProductSearchTerm('')
                }}
            />
        </div>
    )
}
