import { useState, useMemo, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { ListingHeader, IconButton, Tooltip } from '@/components/ui'
import {
    DraggableTable,
    type DraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { Fingerprint, Calendar, Tag, Shield, Plus, Pencil } from 'lucide-react'

import { useProductUINList } from '../../hooks/UINDetails/useProductUINList'
import { AddEditUINPanel } from './components'
import type { IProductUIN } from '../../types/UINDetails/UINDetails.types'
import { formatDate } from '../../utils/dateFormat'

// ─── Page ────────────────────────────────────────────────────────────────────

export function UINDetailsPage() {
    const { t } = useTranslation()
    const { id } = useParams<{ id: string }>()

    const productId = id ? Number(id) : null
    const [searchTerm, setSearchTerm] = useState('')
    const [isPanelOpen, setIsPanelOpen] = useState(false)
    const [editingItem, setEditingItem] = useState<IProductUIN | null>(null)

    const { selectedConfig } = useAuthStore()
    const {
        data: uinList = [],
        isLoading,
        refetch,
    } = useProductUINList(productId)

    const productName = selectedConfig?.productname ?? ''

    // ─── Filtered UINs ────────────────────────────────────────────────────────

    const filteredUINs = useMemo(() => {
        if (!searchTerm.trim()) return uinList

        const q = searchTerm.toLowerCase()
        return uinList.filter(
            (item: IProductUIN) =>
                (item.uin || '').toLowerCase().includes(q) ||
                (item.coveragecode || '').toLowerCase().includes(q) ||
                String(item.versionid || '')
                    .toLowerCase()
                    .includes(q) ||
                (item.status || '').toLowerCase().includes(q)
        )
    }, [uinList, searchTerm])

    // ─── Handlers ─────────────────────────────────────────────────────────────

    const handleAdd = useCallback(() => {
        setEditingItem(null)
        setIsPanelOpen(true)
    }, [])

    const handleEdit = useCallback((item: IProductUIN) => {
        setEditingItem(item)
        setIsPanelOpen(true)
    }, [])

    const handleClosePanel = useCallback(() => {
        setIsPanelOpen(false)
        setEditingItem(null)
    }, [])

    // ─── Table Columns ───────────────────────────────────────────────────────

    const columns: DraggableColumn<IProductUIN>[] = useMemo(
        () => [
            {
                key: 'uin',
                header: t('config.uinDetails.table.uin', 'UIN'),
                width: '220px',
                render: (item: IProductUIN) => (
                    <div className="flex items-center gap-2">
                        <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-sm font-mono font-medium text-slate-700 dark:text-slate-300">
                            {item.uin || '—'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'coveragecode',
                header: t(
                    'config.uinDetails.table.coverageCode',
                    'Coverage Code'
                ),
                width: '180px',
                render: (item: IProductUIN) => (
                    <div className="flex items-center gap-2">
                        <Shield className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {item.coveragecode || '—'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'versionid',
                header: t('config.uinDetails.table.version', 'Version'),
                width: '140px',
                render: (item: IProductUIN) => (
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
                    'config.uinDetails.table.effectiveDate',
                    'Effective Date'
                ),
                width: '280px',
                render: (item: IProductUIN) => {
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
                                    {t('config.uinDetails.ongoing', 'Ongoing')}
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
                header: t('config.uinDetails.table.actions', 'Actions'),
                width: '80px',
                render: (item: IProductUIN) => (
                    <div className="flex items-center justify-end gap-1">
                        <Tooltip
                            content={t(
                                'config.uinDetails.actions.edit',
                                'Edit UIN'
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
                                aria-label="Edit UIN"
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
                    title={t('config.uinDetails.title', 'UIN Details')}
                    subtitle={
                        productName
                            ? `${productName} (Product ID: ${productId})`
                            : t(
                                  'config.uinDetails.subtitle',
                                  'Manage UIN details for this product'
                              )
                    }
                    icon={Fingerprint}
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder={t(
                        'config.uinDetails.searchPlaceholder',
                        'Search UINs...'
                    )}
                    actions={[
                        {
                            key: 'add-uin',
                            label: t('config.uinDetails.addUin', 'Add UIN'),
                            icon: <Plus className="w-4 h-4" />,
                            onClick: handleAdd,
                            variant: 'primary',
                        },
                    ]}
                />

                <div className="mt-4">
                    <DraggableTable<IProductUIN>
                        columns={columns}
                        data={filteredUINs}
                        keyExtractor={(item) => item.uin}
                        loading={isLoading}
                        emptyMessage={
                            searchTerm
                                ? t('common.noResultsFound', 'No results found')
                                : t(
                                      'config.uinDetails.empty',
                                      'No UIN details found for this product.'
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

            {/* Add / Edit UIN slide panel */}
            <AddEditUINPanel
                isOpen={isPanelOpen}
                onClose={handleClosePanel}
                productId={productId}
                existingItem={editingItem}
                onSaveSuccess={refetch}
            />
        </div>
    )
}

export default UINDetailsPage
