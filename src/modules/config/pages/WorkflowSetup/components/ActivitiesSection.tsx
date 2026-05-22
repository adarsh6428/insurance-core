import { useMemo, useState } from 'react'
import { Activity, Pencil, Trash2, Plus } from 'lucide-react'
import { SectionCard } from '@/components/ui/SectionCard'
import { DraggableTable } from '@/components/ui/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable/types/column.types'
import { Modal } from '@/components/ui/Modal'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { LoadingOverlay } from '@/components/ui/loading/LoadingOverlay'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import {
    useWFActivities,
    useWorkflowCrud,
} from '../../../hooks/WorkflowConfig/useWorkflowConfig'
import { ActivityForm } from './ActivityForm'
import type { WFActivityMaster } from '../../../types/WorkflowConfig/workflowConfig.types'
import { useAuthStore } from '@/store/authStore'

interface WorkflowSectionProps {
    processtypecode: string
    lob: string
    sublob: string | null
    productid: number | null
}

export function ActivitiesSection({
    lob,
    sublob,
    productid,
}: WorkflowSectionProps) {
    const { selectedConfig } = useAuthStore()
    const [panelOpen, setPanelOpen] = useState(false)
    const [editingItem, setEditingItem] = useState<WFActivityMaster | null>(
        null
    )
    const [deleteItem, setDeleteItem] = useState<WFActivityMaster | null>(null)

    const params = useMemo(
        () => ({
            companycode: selectedConfig?.companycode || undefined,
            lob: lob || undefined,
            sublob: sublob || undefined,
            productid: productid || undefined,
            transactioncode: selectedConfig?.transactioncode || undefined,
            calcstep: selectedConfig?.calcstep || undefined,
        }),
        [
            selectedConfig?.companycode,
            lob,
            sublob,
            productid,
            selectedConfig?.transactioncode,
            selectedConfig?.calcstep,
        ]
    )

    const { data, isLoading } = useWFActivities(params)
    const crudMutation = useWorkflowCrud()
    const activities = data?.response || []

    const handleFormSubmit = (formData: Partial<WFActivityMaster>) => {
        const methodname = editingItem
            ? 'UpdateWFActivityMaster'
            : 'SaveWFActivityMaster'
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

    const handleDelete = () => {
        if (!deleteItem) return
        crudMutation.mutate(
            { methodname: 'DeleteWFActivityMaster', req: deleteItem },
            { onSuccess: () => setDeleteItem(null) }
        )
    }

    const handleAddClick = () => {
        setEditingItem(null)
        setPanelOpen(true)
    }

    const columns: IDraggableColumn<WFActivityMaster>[] = useMemo(
        () => [
            { key: 'activitycode', header: 'Activity Code', sortable: true },
            { key: 'activityname', header: 'Activity Name', sortable: true },
            {
                key: 'actions',
                header: 'Actions',
                align: 'center' as const,
                render: (item: WFActivityMaster) => (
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

    return (
        <>
            <LoadingOverlay isLoading={crudMutation.isPending} />
            <SectionCard
                icon={Activity}
                title="Activities"
                subtitle="Define reusable activities triggered by actions or transitions (e.g., Send Email, Run STP)"
                variant="purple"
                totalCount={activities.length}
                showCounter={true}
                collapsible={true}
                defaultCollapsed={activities.length > 0}
                onAction={handleAddClick}
                actionLabel="Add Activity"
                showAction={true}
                headerAction={
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            handleAddClick()
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 dark:bg-purple-900/20 dark:text-purple-400 dark:hover:bg-purple-900/30 transition-colors"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Add Activity
                    </button>
                }
            >
                <DraggableTable
                    columns={columns}
                    data={activities}
                    keyExtractor={(item) => String(item.id)}
                    loading={isLoading}
                    stickyHeader
                    emptyMessage="No activities configured"
                    config={{ enableSort: true }}
                />
            </SectionCard>
            <Modal
                isOpen={panelOpen}
                onClose={() => {
                    setPanelOpen(false)
                    setEditingItem(null)
                }}
                title={editingItem ? 'Edit Activity' : 'Add Activity'}
                size="lg"
            >
                <ActivityForm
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
                title="Delete Activity"
                message={`Delete activity "${deleteItem?.activitycode}"?`}
            />
        </>
    )
}
