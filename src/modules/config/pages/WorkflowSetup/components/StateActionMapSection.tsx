import { useMemo, useState } from 'react'
import { Calendar, Pencil, Trash2 } from 'lucide-react'
import { SectionCard } from '@/components/ui/SectionCard'
import { DraggableTable } from '@/components/ui/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable/types/column.types'
import { Modal } from '@/components/ui/Modal'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { LoadingOverlay } from '@/components/ui/loading/LoadingOverlay'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import {
    useWFStateActionMap,
    useWFActions,
    useWorkflowCrud,
} from '../../../hooks/WorkflowConfig/useWorkflowConfig'
import { StateActionMapForm } from './StateActionMapForm'
import type { WFStateActionMap } from '../../../types/WorkflowConfig/workflowConfig.types'
import { useAuthStore } from '@/store/authStore'

interface WorkflowSectionProps {
    processtypecode: string
    lob: string
    sublob: string | null
    productid: number | null
}

export function StateActionMapSection({
    processtypecode,
    lob,
    sublob,
    productid,
}: WorkflowSectionProps) {
    const { selectedConfig } = useAuthStore()
    const [panelOpen, setPanelOpen] = useState(false)
    const [editingItem, setEditingItem] = useState<WFStateActionMap | null>(
        null
    )
    const [deleteItem, setDeleteItem] = useState<WFStateActionMap | null>(null)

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

    const { data, isLoading } = useWFStateActionMap(params)
    const { data: actionsData } = useWFActions(params)
    const crudMutation = useWorkflowCrud()
    const stateActionMaps = data?.response || []
    const availableActions = actionsData?.response || []

    const handleFormSubmit = (formData: Partial<WFStateActionMap>) => {
        const methodname = editingItem
            ? 'UpdateWFStateActionMap'
            : 'SaveWFStateActionMap'
        crudMutation.mutate(
            {
                methodname,
                req: { ...formData, processtypecode, lob, sublob, productid },
            },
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
            { methodname: 'DeleteWFStateActionMap', req: deleteItem },
            { onSuccess: () => setDeleteItem(null) }
        )
    }

    const columns: IDraggableColumn<WFStateActionMap>[] = useMemo(
        () => [
            { key: 'statecode', header: 'State', sortable: true },
            { key: 'actioncode', header: 'Action', sortable: true },
            { key: 'fromeffectivedate', header: 'From Date', sortable: true },
            { key: 'toeffectivedate', header: 'To Date', sortable: true },
            {
                key: 'actions',
                header: 'Actions',
                align: 'center' as const,
                render: (item: WFStateActionMap) => (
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
                icon={Calendar}
                variant="rose"
                title="State-Action Availability"
                subtitle="Control which actions are available at which states with effective date ranges"
                totalCount={stateActionMaps.length}
                showCounter={true}
                collapsible={true}
                defaultCollapsed={stateActionMaps.length > 0}
                onAction={() => {
                    setEditingItem(null)
                    setPanelOpen(true)
                }}
                actionLabel="Add Mapping"
                showAction={true}
            >
                <DraggableTable
                    columns={columns}
                    data={stateActionMaps}
                    keyExtractor={(item) => String(item.stateactionid)}
                    loading={isLoading}
                    stickyHeader
                    emptyMessage="No state-action mappings configured"
                    config={{ enableSort: true }}
                />
            </SectionCard>
            <Modal
                isOpen={panelOpen}
                onClose={() => {
                    setPanelOpen(false)
                    setEditingItem(null)
                }}
                title={
                    editingItem
                        ? 'Edit State-Action Map'
                        : 'Add State-Action Map'
                }
                size="xl"
            >
                <StateActionMapForm
                    initialData={editingItem}
                    availableActions={availableActions}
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
                title="Delete State-Action Map"
                message={`Delete mapping "${deleteItem?.statecode} - ${deleteItem?.actioncode}"?`}
            />
        </>
    )
}
