import { useMemo, useState } from 'react'
import { Zap, Pencil, Trash2, Plus } from 'lucide-react'
import { DraggableTable } from '@/components/ui/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable/types/column.types'
import { Modal } from '@/components/ui/Modal'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { LoadingOverlay } from '@/components/ui/loading/LoadingOverlay'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { Badge } from '@/components/ui/Badge'
import { SectionCard } from '@/components/ui/SectionCard'
import {
    useWFActions,
    useWorkflowCrud,
} from '../../../hooks/WorkflowConfig/useWorkflowConfig'
import { ActionForm } from './ActionForm'
import type { WFActionMaster } from '../../../types/WorkflowConfig/workflowConfig.types'
import { useAuthStore } from '@/store/authStore'

interface WorkflowSectionProps {
    processtypecode: string
    lob: string
    sublob: string | null
    productid: number | null
}

export function ActionsSection({
    processtypecode,
    lob,
    sublob,
    productid,
}: WorkflowSectionProps) {
    const { selectedConfig } = useAuthStore()
    const [panelOpen, setPanelOpen] = useState(false)
    const [editingItem, setEditingItem] = useState<WFActionMaster | null>(null)
    const [deleteItem, setDeleteItem] = useState<WFActionMaster | null>(null)

    const params = useMemo(
        () => ({
            processtypecode,
            companycode: selectedConfig?.companycode || undefined,
            lob: lob || undefined,
            sublob: sublob || undefined,
            productid: productid || undefined,
            transactioncode: selectedConfig?.transactioncode || undefined,
            calcstep: selectedConfig?.calcstep || undefined,
        }),
        [
            processtypecode,
            selectedConfig?.companycode,
            lob,
            sublob,
            productid,
            selectedConfig?.transactioncode,
            selectedConfig?.calcstep,
        ]
    )

    const { data, isLoading } = useWFActions(params)
    const crudMutation = useWorkflowCrud()

    const actions = data?.response || []

    const handleFormSubmit = (formData: Partial<WFActionMaster>) => {
        const methodname = editingItem
            ? 'UpdateWFActionMaster'
            : 'SaveWFActionMaster'
        crudMutation.mutate(
            { methodname, req: { ...formData, processtypecode } },
            {
                onSuccess: () => {
                    setPanelOpen(false)
                    setEditingItem(null)
                },
            }
        )
    }

    const handleDelete = () => {
        if (!deleteItem) return
        crudMutation.mutate(
            { methodname: 'DeleteWFActionMaster', req: deleteItem },
            { onSuccess: () => setDeleteItem(null) }
        )
    }

    const actionTypeBadge = (type: string) => {
        const variants: Record<string, string> = {
            NEEW: 'primary',
            INPR: 'warning',
            FINAL: 'success',
        }
        return (
            <Badge variant={(variants[type] || 'secondary') as any}>
                {type}
            </Badge>
        )
    }

    const columns: IDraggableColumn<WFActionMaster>[] = useMemo(
        () => [
            { key: 'actioncode', header: 'Action Code', sortable: true },
            { key: 'actionname', header: 'Action Name', sortable: true },
            {
                key: 'actiontype',
                header: 'Type',
                sortable: true,
                render: (item: WFActionMaster) =>
                    actionTypeBadge(item.actiontype),
            },
            { key: 'systemmanual', header: 'System/Manual', sortable: true },
            { key: 'actioncategory', header: 'Category', sortable: true },
            {
                key: 'actions',
                header: 'Actions',
                align: 'center' as const,
                render: (item: WFActionMaster) => (
                    <div className="flex items-center justify-center gap-1">
                        <TooltipIconButton
                            icon={<Pencil className="h-4 w-4" />}
                            tooltip="Edit"
                            onClick={() => {
                                setEditingItem(item)
                                setPanelOpen(true)
                            }}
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

    const handleAddClick = () => {
        setEditingItem(null)
        setPanelOpen(true)
    }

    const addButton = (
        <button
            onClick={(e) => {
                e.stopPropagation()
                handleAddClick()
            }}
            className="inline-flex items-center gap-1.5 font-medium rounded-lg px-3.5 py-2 text-sm bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-slate-700 active:scale-[0.98] transition-colors duration-200 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-offset-slate-900"
        >
            <Plus className="w-4 h-4" />
            <span>Add Action</span>
        </button>
    )

    return (
        <>
            <LoadingOverlay isLoading={crudMutation.isPending} />
            <SectionCard
                title="Actions"
                subtitle="Define action codes for this process (e.g., New Entry, Approve, Reject)"
                icon={Zap}
                variant="blue"
                totalCount={actions.length}
                showCounter={true}
                collapsible={true}
                defaultCollapsed={actions.length > 0}
                showAction={false}
                headerAction={addButton}
                showheaderAction={false}
            >
                <DraggableTable
                    columns={columns}
                    data={actions}
                    keyExtractor={(item) => String(item.id)}
                    loading={isLoading}
                    stickyHeader
                    emptyMessage="No actions configured"
                    config={{ enableSort: true }}
                />
            </SectionCard>
            <Modal
                isOpen={panelOpen}
                onClose={() => {
                    setPanelOpen(false)
                    setEditingItem(null)
                }}
                title={editingItem ? 'Edit Action' : 'Add Action'}
                size="xl"
            >
                <ActionForm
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
                title="Delete Action"
                message={`Delete action "${deleteItem?.actioncode}"?`}
            />
        </>
    )
}
