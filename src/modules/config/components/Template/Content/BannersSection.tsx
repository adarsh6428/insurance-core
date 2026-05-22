import { ChevronRight, ImageIcon, Pencil, Trash2 } from 'lucide-react'
import React, { useCallback, useState } from 'react'

import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import {
    DraggableTable,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'

import { deleteBanner } from '../../../services/Template/templateService'
import type {
    IBannersSectionProps,
    ITemplateBannerItem,
} from '../../../types/Template/template.types'
import { AddBannerModal } from './AddBannerModal'
import { BannerSectionModal } from './BannerSectionModal'
import { useBannersSection } from './useBannersSection'

// ─── Table Config ────────────────────────────────────────────────────────────

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enablePagination: true,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

// ─── Component ───────────────────────────────────────────────────────────────

export const BannersSection: React.FC<IBannersSectionProps> = ({
    templateId,
    companycode,
    isAddModalOpen,
    onCloseAddModal,
}) => {
    const { t, banners, columns, searchKeys, isLoading, refetchBanners } =
        useBannersSection({
            templateId,
            companycode,
        })

    const user = getUser()
    const [editItem, setEditItem] = useState<ITemplateBannerItem | null>(null)
    const [viewItem, setViewItem] = useState<ITemplateBannerItem | null>(null)
    const [deleteItem, setDeleteItem] = useState<ITemplateBannerItem | null>(
        null
    )
    const [isDeleting, setIsDeleting] = useState(false)

    const isEditModalOpen = !!editItem
    const isViewModalOpen = !!viewItem
    const isDeleteModalOpen = !!deleteItem

    // ─── Delete handler ─────────────────────────────────────────────────────
    const handleDeleteConfirm = useCallback(async () => {
        if (!deleteItem) return

        try {
            setIsDeleting(true)

            await deleteBanner({
                bannerid: deleteItem.bannercontentid,
                bannercode: deleteItem.bannercode,
                companycode,
                deletedby: user?.email ?? 'System',
            })

            toast.success(
                t(
                    'config.template.content.banners.deleteSuccess',
                    'Banner deleted successfully'
                )
            )
            refetchBanners()
            setDeleteItem(null)
        } catch (error) {
            console.error('Failed to delete banner:', error)
            toast.error(
                t(
                    'config.template.content.banners.deleteFailed',
                    'Something went wrong while deleting banner'
                )
            )
        } finally {
            setIsDeleting(false)
        }
    }, [deleteItem, companycode, user?.email, refetchBanners, t])

    // Append action columns (delete, edit, view)
    const tableColumns: IDraggableColumn<ITemplateBannerItem>[] = [
        ...columns,
        {
            key: 'actions',
            header: '',
            align: 'right',
            width: '8rem',
            cellType: 'actions',
            render: (item: ITemplateBannerItem) => (
                <div
                    className="flex gap-1 justify-end items-center"
                    onClick={(e) => e.stopPropagation()}
                >
                    <TooltipIconButton
                        tooltip={t('common.delete', 'Delete')}
                        icon={<Trash2 className="w-4 h-4" />}
                        onClick={() => setDeleteItem(item)}
                        className="p-1.5! text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/30 dark:hover:text-red-400"
                    />
                    <TooltipIconButton
                        tooltip={t('common.edit', 'Edit')}
                        icon={<Pencil className="w-4 h-4" />}
                        onClick={() => setEditItem(item)}
                        className="p-1.5! text-slate-400 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-900/30 dark:hover:text-primary-400"
                    />
                    <TooltipIconButton
                        tooltip={t('common.view', 'View')}
                        icon={<ChevronRight className="w-4 h-4" />}
                        onClick={() => setViewItem(item)}
                        className="p-1.5! text-slate-400 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-900/30 dark:hover:text-primary-400"
                    />
                </div>
            ),
        },
    ]

    return (
        <>
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <DraggableTable
                    columns={tableColumns}
                    data={banners}
                    keyExtractor={(item) => item.bannercontentid}
                    config={TABLE_CONFIG}
                    pagination={PAGINATION_CONFIG}
                    loading={isLoading}
                    searchKeys={searchKeys}
                    emptyMessage={t(
                        'config.template.content.banners.noBanners',
                        'No banners found'
                    )}
                    emptyIcon={
                        <ImageIcon className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                    }
                />
            </div>

            {/* Add Banner Modal */}
            <AddBannerModal
                isOpen={isAddModalOpen}
                templateId={templateId}
                companycode={companycode}
                onClose={onCloseAddModal}
                onSaveSuccess={refetchBanners}
            />

            {/* Edit Banner Modal */}
            <AddBannerModal
                isOpen={isEditModalOpen}
                templateId={templateId}
                companycode={companycode}
                editItem={editItem}
                onClose={() => setEditItem(null)}
                onSaveSuccess={refetchBanners}
            />

            {/* View Banner Sections Modal */}
            <BannerSectionModal
                isOpen={isViewModalOpen}
                templateId={templateId}
                companycode={companycode}
                bannerItem={viewItem}
                onClose={() => setViewItem(null)}
                onSaveSuccess={refetchBanners}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                isOpen={isDeleteModalOpen}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDeleteConfirm}
                isDeleting={isDeleting}
                title={t(
                    'config.template.content.banners.deleteBanner',
                    'Delete Banner'
                )}
                message={t(
                    'config.template.content.banners.deleteConfirmMessage',
                    'Are you sure you want to delete this banner? This action cannot be undone.'
                )}
                details={
                    <span className="text-sm font-medium text-rose-700 dark:text-rose-300">
                        {deleteItem?.templatebannername}
                    </span>
                }
            />
        </>
    )
}
