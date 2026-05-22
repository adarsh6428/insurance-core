import { useState, useMemo, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { ListingHeader, IconButton, Tooltip } from '@/components/ui'
import {
    DraggableTable,
    type DraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { MapPin, Calendar, Tag, Plus, Pencil } from 'lucide-react'

import { AddEditProductCodeMapPanel } from './components/AddEditProductCodeMapPanel'
import type { IProductCodeMap } from '../../types/ProductCodeMap/ProductCodeMap.types'
import { formatDate } from '../../utils/dateFormat'

// ─── Static demo data (no API integration) ──────────────────────────────────

const DEMO_DATA: IProductCodeMap[] = []

// ─── Page ────────────────────────────────────────────────────────────────────

export function ProductCodeMapPage() {
    const { t } = useTranslation()
    const { id } = useParams<{ id: string }>()

    const productId = id ? Number(id) : null
    const [searchTerm, setSearchTerm] = useState('')
    const [isPanelOpen, setIsPanelOpen] = useState(false)
    const [editingItem, setEditingItem] = useState<IProductCodeMap | null>(null)
    const [dataList] = useState<IProductCodeMap[]>(DEMO_DATA)

    const { selectedConfig } = useAuthStore()
    const productName = selectedConfig?.productname ?? ''

    // ─── Filtered Product Code Maps ─────────────────────────────────────────

    const filteredItems = useMemo(() => {
        if (!searchTerm.trim()) return dataList

        const q = searchTerm.toLowerCase()
        return dataList.filter(
            (item: IProductCodeMap) =>
                (item.productcodemap || '').toLowerCase().includes(q) ||
                String(item.versionid || '')
                    .toLowerCase()
                    .includes(q) ||
                (item.status || '').toLowerCase().includes(q)
        )
    }, [dataList, searchTerm])

    // ─── Handlers ─────────────────────────────────────────────────────────────

    const handleAdd = useCallback(() => {
        setEditingItem(null)
        setIsPanelOpen(true)
    }, [])

    const handleEdit = useCallback((item: IProductCodeMap) => {
        setEditingItem(item)
        setIsPanelOpen(true)
    }, [])

    const handleClosePanel = useCallback(() => {
        setIsPanelOpen(false)
        setEditingItem(null)
    }, [])

    // ─── Table Columns ───────────────────────────────────────────────────────

    const columns: DraggableColumn<IProductCodeMap>[] = useMemo(
        () => [
            {
                key: 'productcodemap',
                header: t(
                    'config.productCodeMap.table.productCodeMap',
                    'Product Code Map'
                ),
                render: (item: IProductCodeMap) => (
                    <div className="flex items-center gap-2">
                        <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-sm font-mono font-medium text-slate-700 dark:text-slate-300">
                            {item.productcodemap || '—'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'versionid',
                header: t('config.productCodeMap.table.version', 'Version'),
                width: '140px',
                render: (item: IProductCodeMap) => (
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {item.versionid ?? '—'}
                        {' - '}
                        {item.toversionid ?? 'null'}
                    </span>
                ),
            },
            {
                key: 'effectivefromdate',
                header: t(
                    'config.productCodeMap.table.effectiveDate',
                    'Effective Date'
                ),
                render: (item: IProductCodeMap) => {
                    const isOngoing =
                        !item.effectivetilldate ||
                        new Date(item.effectivetilldate) >= new Date()

                    return (
                        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span>{formatDate(item.effectivefromdate)}</span>
                            <span className="text-slate-400 dark:text-slate-500">
                                -
                            </span>
                            {isOngoing ? (
                                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                    {t(
                                        'config.productCodeMap.ongoing',
                                        'Ongoing'
                                    )}
                                </span>
                            ) : (
                                <span>
                                    {formatDate(item.effectivetilldate ?? '')}
                                </span>
                            )}
                        </div>
                    )
                },
            },
            {
                key: 'actions',
                header: t('config.productCodeMap.table.actions', 'Actions'),
                align: 'right' as const,
                width: '80px',
                render: (item: IProductCodeMap) => (
                    <div className="flex items-center justify-end gap-1">
                        <Tooltip
                            content={t(
                                'config.productCodeMap.actions.edit',
                                'Edit Product Code Map'
                            )}
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Pencil className="w-4 h-4" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleEdit(item)
                                }}
                                aria-label="Edit Product Code Map"
                                className="p-1.5! rounded-md! w-auto! h-auto! text-slate-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                            />
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [t, handleEdit]
    )

    // ─── Render ──────────────────────────────────────────────────────────────

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20">
            <div className="pt-0 pb-4 space-y-1 px-2 sm:px-2 lg:px-1">
                <ListingHeader
                    title={t('config.productCodeMap.title', 'Product Code Map')}
                    subtitle={
                        productName
                            ? `${productName} (Product ID: ${productId})`
                            : t(
                                  'config.productCodeMap.subtitle',
                                  'Manage product code mappings for this product'
                              )
                    }
                    icon={MapPin}
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder={t(
                        'config.productCodeMap.searchPlaceholder',
                        'Search product code maps...'
                    )}
                    actions={[
                        {
                            key: 'add-product-code-map',
                            label: t(
                                'config.productCodeMap.addProductCodeMap',
                                'Add Product Code Map'
                            ),
                            icon: <Plus className="w-4 h-4" />,
                            onClick: handleAdd,
                            variant: 'primary',
                        },
                    ]}
                />

                <div className="mt-4">
                    <DraggableTable<IProductCodeMap>
                        columns={columns}
                        data={filteredItems}
                        keyExtractor={(item) => item.productcodemap}
                        loading={false}
                        emptyMessage={
                            searchTerm
                                ? t('common.noResultsFound', 'No results found')
                                : t(
                                      'config.productCodeMap.empty',
                                      'No product code maps found for this product.'
                                  )
                        }
                        stickyHeader
                        disabled
                        config={{
                            enableArrowReorder: false,
                            enableDragDrop: false,
                            enableSequenceInput: false,
                            enablePagination: true,
                        }}
                    />
                </div>
            </div>

            {/* Add / Edit Product Code Map slide panel */}
            <AddEditProductCodeMapPanel
                isOpen={isPanelOpen}
                onClose={handleClosePanel}
                productId={productId}
                existingItem={editingItem}
            />
        </div>
    )
}

export default ProductCodeMapPage
