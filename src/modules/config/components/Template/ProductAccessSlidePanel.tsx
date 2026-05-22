import { FileCode, Search } from 'lucide-react'
import React, { useState, useMemo, useCallback } from 'react'

import { Button } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { Input } from '@/components/ui/form-inputs/Input'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'

import type {
    IProductMasterItem,
    ITemplateProductAccessRow,
} from '../../types/Template/template.types'

// ─── Table config ─────────────────────────────────────────────────────────────
const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enablePagination: true,
    enableSearch: false,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

const SEARCH_KEYS = ['productid', 'productname', 'lob', 'sublob']

// ─── Props ────────────────────────────────────────────────────────────────────
interface IProductAccessSlidePanelProps {
    isOpen: boolean
    onClose: () => void
    productMasterList: IProductMasterItem[]
    isLoading: boolean
    existingProducts: ITemplateProductAccessRow[]
    onSave: (selectedProductIds: number[]) => void
    isSaving: boolean
}

// ─── Component ────────────────────────────────────────────────────────────────
export const ProductAccessSlidePanel: React.FC<IProductAccessSlidePanelProps> =
    React.memo(
        ({
            isOpen,
            onClose,
            productMasterList,
            isLoading,
            existingProducts,
            onSave,
            isSaving,
        }) => {
            const { t } = useTranslation()
            const [searchTerm, setSearchTerm] = useState('')
            const [selectedIds, setSelectedIds] = useState<Set<number>>(
                new Set()
            )

            // ─── Already-added product IDs ──────────────────────────────────
            const existingProductIds = useMemo(
                () => new Set(existingProducts.map((p) => p.productid)),
                [existingProducts]
            )

            // ─── Toggle selection ───────────────────────────────────────────
            const handleToggle = useCallback((productId: number) => {
                setSelectedIds((prev) => {
                    const next = new Set(prev)
                    if (next.has(productId)) {
                        next.delete(productId)
                    } else {
                        next.add(productId)
                    }
                    return next
                })
            }, [])

            // ─── Select all / Deselect all ──────────────────────────────────
            const isAllSelected =
                productMasterList.length > 0 &&
                productMasterList.every((p) => selectedIds.has(p.productid))

            const handleToggleAll = useCallback(() => {
                setSelectedIds((prev) => {
                    const next = new Set(prev)
                    if (isAllSelected) {
                        productMasterList.forEach((p) =>
                            next.delete(p.productid)
                        )
                    } else {
                        productMasterList.forEach((p) => next.add(p.productid))
                    }
                    return next
                })
            }, [isAllSelected, productMasterList])

            // ─── Handle save ────────────────────────────────────────────────
            const handleSave = useCallback(() => {
                onSave(Array.from(selectedIds))
            }, [selectedIds, onSave])

            // ─── Pre-select existing products when panel opens ──────────────
            React.useEffect(() => {
                if (isOpen && existingProducts.length > 0) {
                    setSelectedIds(
                        new Set(existingProducts.map((p) => p.productid))
                    )
                }
            }, [isOpen, existingProducts])

            // ─── Reset on close ─────────────────────────────────────────────
            const handleClose = useCallback(() => {
                setSelectedIds(new Set())
                setSearchTerm('')
                onClose()
            }, [onClose])

            // ─── Columns ────────────────────────────────────────────────────
            const columns = useMemo<IDraggableColumn<IProductMasterItem>[]>(
                () => [
                    {
                        key: 'select',
                        header: (
                            <input
                                type="checkbox"
                                checked={isAllSelected}
                                onChange={handleToggleAll}
                                className="w-4 h-4 text-primary-600 border-slate-300 rounded focus:ring-primary-500 cursor-pointer"
                            />
                        ) as unknown as string,
                        width: '3.5rem',
                        render: (item: IProductMasterItem) => (
                            <div className="flex items-center justify-center">
                                <input
                                    type="checkbox"
                                    checked={selectedIds.has(item.productid)}
                                    onChange={() =>
                                        handleToggle(item.productid)
                                    }
                                    className="w-4 h-4 rounded border-slate-300 focus:ring-primary-500 text-primary-600 cursor-pointer"
                                />
                            </div>
                        ),
                    },
                    {
                        key: 'productname',
                        header: t(
                            'config.template.detail.productName',
                            'Product Name'
                        ),
                        render: (item: IProductMasterItem) => (
                            <span className="text-sm text-slate-700 dark:text-slate-300">
                                {item.productname ?? '—'}
                            </span>
                        ),
                    },
                    {
                        key: 'lob',
                        header: t('config.template.detail.lob', 'LOB'),
                        render: (item: IProductMasterItem) => (
                            <span className="text-sm text-slate-600 dark:text-slate-400">
                                {item.lob ?? '—'}
                            </span>
                        ),
                    },
                    {
                        key: 'sublob',
                        header: t('config.template.detail.sublob', 'Sub LOB'),
                        render: (item: IProductMasterItem) => (
                            <span className="text-sm text-slate-600 dark:text-slate-400">
                                {item.sublob ?? '—'}
                            </span>
                        ),
                    },
                ],
                [t, isAllSelected, handleToggleAll, selectedIds, handleToggle]
            )

            return (
                <SlidePanel
                    isOpen={isOpen}
                    onClose={handleClose}
                    title={t(
                        'config.template.detail.addEditProducts',
                        'Add / Edit Products'
                    )}
                    subtitle={`${selectedIds.size} ${t('config.template.detail.selected', 'selected')}`}
                    size="xl"
                    footer={
                        <div className="flex items-center justify-between w-full px-2">
                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                {existingProductIds.size}{' '}
                                {t(
                                    'config.template.detail.alreadyAdded',
                                    'already added'
                                )}
                                {selectedIds.size > 0
                                    ? ` · ${selectedIds.size} ${t('config.template.detail.newSelected', 'new selected')}`
                                    : ''}
                            </span>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleClose}
                                    disabled={isSaving}
                                >
                                    {t('common.cancel', 'Cancel')}
                                </Button>
                                <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={handleSave}
                                    loading={isSaving}
                                    disabled={selectedIds.size === 0}
                                >
                                    {t('common.save', 'Save')} (
                                    {selectedIds.size})
                                </Button>
                            </div>
                        </div>
                    }
                >
                    <div className="flex flex-col h-full p-4 gap-3">
                        {/* Search — fixed at top */}
                        <div className="shrink-0 w-72">
                            <Input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder={t(
                                    'common.searchProducts',
                                    'Search products...'
                                )}
                                size="sm"
                                leftIcon={
                                    <Search className="w-4 h-4 text-slate-400" />
                                }
                            />
                        </div>

                        {/* Table — scrollable body, sticky header */}
                        <div className="flex-1 min-h-0 overflow-auto rounded-lg border border-slate-200 dark:border-slate-700">
                            <DraggableTable<IProductMasterItem>
                                columns={columns}
                                data={productMasterList}
                                keyExtractor={(item) => String(item.productid)}
                                config={TABLE_CONFIG}
                                pagination={PAGINATION_CONFIG}
                                loading={isLoading}
                                searchTerm={searchTerm}
                                searchKeys={SEARCH_KEYS}
                                stickyHeader
                                emptyMessage={t(
                                    'config.template.detail.noProducts',
                                    'No products found'
                                )}
                                emptyIcon={
                                    <FileCode className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                                }
                            />
                        </div>
                    </div>
                </SlidePanel>
            )
        }
    )

ProductAccessSlidePanel.displayName = 'ProductAccessSlidePanel'
