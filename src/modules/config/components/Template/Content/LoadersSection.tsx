import { ChevronRight, Loader2, Pencil, Trash2 } from 'lucide-react'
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

import { deleteLoader } from '../../../services/Template/templateService'
import type {
    ILoadersSectionProps,
    ITemplateLoaderItem,
} from '../../../types/Template/template.types'
import { AddLoaderModal } from './AddLoaderModal'
import { LoaderSectionModal } from './LoaderSectionModal'
import { useLoadersSection } from './useLoadersSection'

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

export const LoadersSection: React.FC<ILoadersSectionProps> = ({
    templateId,
    companycode,
    isAddModalOpen,
    onCloseAddModal,
}) => {
    const { t, loaders, columns, searchKeys, isLoading, refetchLoaders } =
        useLoadersSection({
            templateId,
            companycode,
        })

    const user = getUser()
    const [editItem, setEditItem] = useState<ITemplateLoaderItem | null>(null)
    const [viewItem, setViewItem] = useState<ITemplateLoaderItem | null>(null)
    const [deleteItem, setDeleteItem] = useState<ITemplateLoaderItem | null>(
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

            await deleteLoader({
                loaderid: deleteItem.loadercontentid,
                loadercode: deleteItem.loadercode,
                companycode,
                deletedby: user?.email ?? 'System',
            })

            toast.success(
                t(
                    'config.template.content.loaders.deleteSuccess',
                    'Loader deleted successfully'
                )
            )
            refetchLoaders()
            setDeleteItem(null)
        } catch (error) {
            console.error('Failed to delete loader:', error)
            toast.error(
                t(
                    'config.template.content.loaders.deleteFailed',
                    'Something went wrong while deleting loader'
                )
            )
        } finally {
            setIsDeleting(false)
        }
    }, [deleteItem, companycode, user?.email, refetchLoaders, t])

    // Append action columns (delete, edit, navigate)
    const tableColumns: IDraggableColumn<ITemplateLoaderItem>[] = [
        ...columns,
        {
            key: 'actions',
            header: '',
            align: 'right',
            width: '8rem',
            cellType: 'actions',
            render: (item: ITemplateLoaderItem) => (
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
                    data={loaders}
                    keyExtractor={(item) => item.loadercontentid}
                    config={TABLE_CONFIG}
                    pagination={PAGINATION_CONFIG}
                    loading={isLoading}
                    searchKeys={searchKeys}
                    emptyMessage={t(
                        'config.template.content.loaders.noLoaders',
                        'No loaders found'
                    )}
                    emptyIcon={
                        <Loader2 className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                    }
                />
            </div>

            {/* Add Loader Modal */}
            <AddLoaderModal
                isOpen={isAddModalOpen}
                templateId={templateId}
                companycode={companycode}
                onClose={onCloseAddModal}
                onSaveSuccess={refetchLoaders}
            />

            {/* Edit Loader Modal */}
            <AddLoaderModal
                isOpen={isEditModalOpen}
                templateId={templateId}
                companycode={companycode}
                editItem={editItem}
                onClose={() => setEditItem(null)}
                onSaveSuccess={refetchLoaders}
            />

            {/* View Loader Sections Modal */}
            <LoaderSectionModal
                isOpen={isViewModalOpen}
                templateId={templateId}
                companycode={companycode}
                loaderItem={viewItem}
                onClose={() => setViewItem(null)}
                onSaveSuccess={refetchLoaders}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                isOpen={isDeleteModalOpen}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDeleteConfirm}
                isDeleting={isDeleting}
                title={t(
                    'config.template.content.loaders.deleteLoader',
                    'Delete Loader'
                )}
                message={t(
                    'config.template.content.loaders.deleteConfirmMessage',
                    'Are you sure you want to delete this loader? This action cannot be undone.'
                )}
                details={
                    <span className="text-sm font-medium text-rose-700 dark:text-rose-300">
                        {deleteItem?.templateloadername}
                    </span>
                }
            />
        </>
    )
}
