import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GitBranch, Plus, Eye, Pencil, Trash2 } from 'lucide-react'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { DraggableTable } from '@/components/ui/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable/types/column.types'
import { Modal } from '@/components/ui/Modal'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { LoadingOverlay } from '@/components/ui/loading/LoadingOverlay'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import {
    useProcessTypes,
    useWorkflowCrud,
    workflowConfigKeys,
} from '../../hooks/WorkflowConfig/useWorkflowConfig'
import { ProcessTypeForm } from './components/ProcessTypeForm'
import type { WFProcessTypeMaster } from '../../types/WorkflowConfig/workflowConfig.types'
import { useAuthStore } from '@/store/authStore'

export function WorkflowSetupList() {
    const navigate = useNavigate()
    const { selectedConfig } = useAuthStore()
    const [searchTerm, setSearchTerm] = useState('')
    const [panelOpen, setPanelOpen] = useState(false)
    const [editingItem, setEditingItem] = useState<WFProcessTypeMaster | null>(
        null
    )
    const [deleteItem, setDeleteItem] = useState<WFProcessTypeMaster | null>(
        null
    )

    const params = useMemo(
        () => ({
            companycode: selectedConfig?.companycode || undefined,
        }),
        [selectedConfig?.companycode]
    )

    const { data, isLoading } = useProcessTypes(params)
    const crudMutation = useWorkflowCrud()

    const processTypes = data?.response || []

    const filteredData = useMemo(() => {
        if (!searchTerm) return processTypes
        const term = searchTerm.toLowerCase()
        return processTypes.filter(
            (item) =>
                item.processtypecode?.toLowerCase().includes(term) ||
                item.processtypedescription?.toLowerCase().includes(term)
        )
    }, [processTypes, searchTerm])

    const handleAdd = () => {
        setEditingItem(null)
        setPanelOpen(true)
    }

    const handleEdit = (item: WFProcessTypeMaster) => {
        setEditingItem(item)
        setPanelOpen(true)
    }

    const handleView = (item: WFProcessTypeMaster) => {
        navigate(`/config/workflow-setup/${item.processtypecode}`)
    }

    const handleDelete = () => {
        if (!deleteItem) return
        crudMutation.mutate(
            {
                methodname: 'DeleteWFProcessTypeMaster',
                req: deleteItem,
            },
            {
                onSuccess: () => setDeleteItem(null),
            }
        )
    }

    const handleFormSubmit = (formData: Partial<WFProcessTypeMaster>) => {
        const methodname = editingItem
            ? 'UpdateWFProcessTypeMaster'
            : 'SaveWFProcessTypeMaster'
        crudMutation.mutate(
            { methodname, req: formData },
            {
                onSuccess: () => {
                    setPanelOpen(false)
                    setEditingItem(null)
                },
            }
        )
    }

    const columns: IDraggableColumn<WFProcessTypeMaster>[] = useMemo(
        () => [
            {
                key: 'processtypedescription',
                header: 'Description',
                sortable: true,
                render: (item: WFProcessTypeMaster) => (
                    <div className="flex items-center gap-2">
                        <span>{item.processtypedescription}</span>
                        <span className="text-xs text-slate-400 uppercase">
                            {item.processtypecode}
                        </span>
                    </div>
                ),
            },
            {
                key: 'actions',
                header: 'Actions',
                align: 'center' as const,
                width: '150px',
                render: (item: WFProcessTypeMaster) => (
                    <div className="flex items-center justify-center gap-1">
                        <TooltipIconButton
                            icon={<Eye className="h-4 w-4" />}
                            tooltip="View Details"
                            onClick={() => handleView(item)}
                        />
                        <TooltipIconButton
                            icon={<Pencil className="h-4 w-4" />}
                            tooltip="Edit"
                            onClick={() => handleEdit(item)}
                        />
                        <TooltipIconButton
                            icon={<Trash2 className="h-4 w-4" />}
                            tooltip="Delete"
                            onClick={() => setDeleteItem(item)}
                            className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                        />
                    </div>
                ),
            },
        ],
        []
    )

    return (
        <>
            <LoadingOverlay isLoading={crudMutation.isPending} />
            <ListingHeader
                title="Process Types"
                subtitle="Configure workflow process types, states, actions, and transitions"
                icon={GitBranch}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                actions={[
                    {
                        key: 'add',
                        label: 'Add Process Type',
                        icon: <Plus className="h-4 w-4" />,
                        onClick: handleAdd,
                        variant: 'primary',
                    },
                ]}
            />
            <DraggableTable
                columns={columns}
                data={filteredData}
                keyExtractor={(item) => String(item.id)}
                loading={isLoading}
                stickyHeader
                emptyMessage="No process types found"
                config={{ enableSort: true }}
            />
            <Modal
                isOpen={panelOpen}
                onClose={() => {
                    setPanelOpen(false)
                    setEditingItem(null)
                }}
                title={editingItem ? 'Edit Process Type' : 'Add Process Type'}
                size="lg"
            >
                <ProcessTypeForm
                    initialData={editingItem}
                    onSubmit={handleFormSubmit}
                    onCancel={() => {
                        setPanelOpen(false)
                        setEditingItem(null)
                    }}
                    isSubmitting={crudMutation.isPending}
                />
            </Modal>
            <DeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                isDeleting={crudMutation.isPending}
                title="Delete Process Type"
                message={`Are you sure you want to delete process type "${deleteItem?.processtypecode}"?`}
            />
        </>
    )
}
