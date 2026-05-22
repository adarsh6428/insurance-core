import { useMemo, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { IconButton } from '@/components/ui'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import {
    DraggableTable,
    type IDraggableColumn,
    type IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import type { MasterItem, MasterTableProps } from './types'
import { MasterEditModal } from './MasterEditModal'

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableArrowReorder: false,
    enableSequenceInput: false,
    enableSearch: false,
    enableSave: false,
    enablePagination: true,
    enableSort: true,
}

export function MasterTable({
    items,
    searchTerm,
    loading = false,
    emptyMessage,
    masterLabel = 'Master',
    keywordName,
    onDelete,
    isDeleting = false,
    onSave,
    isSaving = false,
}: MasterTableProps) {
    const { t } = useTranslation()
    const [editingItem, setEditingItem] = useState<MasterItem | null>(null)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [deleteItem, setDeleteItem] = useState<MasterItem | null>(null)

    const handleEditClick = (item: MasterItem) => {
        setEditingItem(item)
        setIsModalOpen(true)
    }

    const handleModalClose = () => {
        setIsModalOpen(false)
        setEditingItem(null)
    }

    const handleSave = (
        data: {
            entries: Array<{
                keyword: string
                keyworddisplay: string
                keywordvalue: string
                keyworddescription: string
                defaultselected: boolean
            }>
        },
        item: MasterItem | null
    ) => {
        if (onSave) {
            onSave(data, item)
        }
        handleModalClose()
    }

    const columns: IDraggableColumn<MasterItem>[] = useMemo(
        () => [
            {
                key: 'name',
                header: masterLabel?.toUpperCase() || 'MODE',
                width: '40%',
                sortable: true,
            },
            {
                key: 'status',
                header: t('config.masters.columns.status', 'STATUS'),
                width: '15%',
                cellType: 'chip' as const,
                chipVariant: (value: unknown) =>
                    value === 'ACTV' ? 'success' : 'default',
                sortable: true,
            },
            {
                key: 'description',
                header: t('config.masters.columns.description', 'DESCRIPTION'),
                width: '30%',
                render: (item: MasterItem) => (
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {item.description || '—'}
                    </span>
                ),
            },
            {
                key: 'actions',
                header: t('config.masters.columns.actions', 'ACTIONS'),
                align: 'right' as const,
                width: '15%',
                render: (item: MasterItem) => (
                    <div className="flex items-center justify-end gap-1.5">
                        <IconButton
                            icon={<Pencil className="w-4 h-4" />}
                            size="sm"
                            variant="ghost"
                            aria-label={t('common.edit', 'Edit')}
                            onClick={() => handleEditClick(item)}
                        />
                        <IconButton
                            icon={<Trash2 className="w-4 h-4" />}
                            size="sm"
                            variant="ghost"
                            className="hover:text-rose-600 dark:hover:text-rose-400"
                            aria-label={t('common.delete', 'Delete')}
                            onClick={() => setDeleteItem(item)}
                        />
                    </div>
                ),
            },
        ],
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [t, onDelete]
    )

    return (
        <>
            <DraggableTable<MasterItem>
                columns={columns}
                data={items}
                keyExtractor={(item) => String(item.id)}
                config={TABLE_CONFIG}
                loading={loading}
                searchTerm={searchTerm}
                searchKeys={['name', 'description']}
                emptyMessage={
                    emptyMessage ??
                    t('config.masters.noResults', 'No records found')
                }
                pagination={{
                    type: 'arrowpage',
                    pageSize: 10,
                    pageSizeOptions: [10, 25, 50],
                }}
            />

            <MasterEditModal
                isOpen={isModalOpen}
                item={editingItem}
                masterLabel={masterLabel}
                keywordName={keywordName}
                isSaving={isSaving}
                onClose={handleModalClose}
                onSave={handleSave}
            />

            <DeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={() => {
                    if (deleteItem) {
                        onDelete?.(deleteItem)
                    }
                    setDeleteItem(null)
                }}
                isDeleting={isDeleting}
                title={t('config.masters.deleteTitle', 'Delete {{master}}', {
                    master: masterLabel,
                })}
                message={t(
                    'config.masters.deleteMessage',
                    'Do you want to delete "{{name}}"?',
                    { name: deleteItem?.name ?? '' }
                )}
            />
        </>
    )
}
