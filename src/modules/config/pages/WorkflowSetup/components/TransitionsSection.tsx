import { useMemo, useState } from 'react'
import {
    GitBranch,
    Info,
    Plus,
    Pencil,
    Trash2,
    ChevronDown,
    ChevronRight,
} from 'lucide-react'
import { SectionCard } from '@/components/ui/SectionCard'
import { Modal } from '@/components/ui/Modal'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { LoadingOverlay } from '@/components/ui/loading/LoadingOverlay'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import {
    useWFTransitions,
    useWFStates,
    useWFActions,
    useWFAllowedActions,
    useWFStateActionMap,
    useWorkflowCrud,
} from '../../../hooks/WorkflowConfig/useWorkflowConfig'
import { TransitionForm } from './TransitionForm'
import { AllowedActionForm } from './AllowedActionForm'
import type {
    WFTransitionMaster,
    WFTransitionAllowedAction,
} from '../../../types/WorkflowConfig/workflowConfig.types'
import { useAuthStore } from '@/store/authStore'

interface WorkflowSectionProps {
    processtypecode: string
    lob: string
    sublob: string | null
    productid: number | null
}

export function TransitionsSection({
    processtypecode,
    lob,
    sublob,
    productid,
}: WorkflowSectionProps) {
    const { selectedConfig } = useAuthStore()

    // ============ TRANSITION STATE ============
    const [transitionPanelOpen, setTransitionPanelOpen] = useState(false)
    const [editingTransition, setEditingTransition] =
        useState<WFTransitionMaster | null>(null)
    const [deleteTransitionItem, setDeleteTransitionItem] =
        useState<WFTransitionMaster | null>(null)

    // ============ ALLOWED ACTION STATE ============
    const [allowedActionPanelOpen, setAllowedActionPanelOpen] = useState(false)
    const [editingAllowedAction, setEditingAllowedAction] =
        useState<WFTransitionAllowedAction | null>(null)
    const [deleteAllowedItem, setDeleteAllowedItem] =
        useState<WFTransitionAllowedAction | null>(null)
    const [preselectedTransition, setPreselectedTransition] =
        useState<WFTransitionMaster | null>(null)

    // ============ EXPANSION STATE ============
    const [expandedTransitionId, setExpandedTransitionId] = useState<
        string | null
    >(null)

    // ============ DATA ============
    const baseParams = useMemo(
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

    const { data: transitionsData, isLoading: transitionsLoading } =
        useWFTransitions(baseParams)
    const { data: statesData } = useWFStates(baseParams)
    const { data: actionsData } = useWFActions(baseParams)
    const { data: allowedActionsData } = useWFAllowedActions({
        companycode: selectedConfig?.companycode || undefined,
    })
    const { data: stateActionMapData } = useWFStateActionMap(baseParams)
    const crudMutation = useWorkflowCrud()

    const transitions = transitionsData?.response || []
    const availableStates = statesData?.response || []
    const availableActions = actionsData?.response || []
    const allAllowedActions = allowedActionsData?.response || []
    const stateActionMaps = stateActionMapData?.response || []

    const hasStates = availableStates.length > 0

    // ============ HELPERS ============
    const getAllowedActionsForTransition = (transitionid: string) =>
        allAllowedActions.filter((aa) => aa.transitionid === transitionid)

    // ============ TRANSITION HANDLERS ============
    const handleTransitionSubmit = (formData: Partial<WFTransitionMaster>) => {
        const methodname = editingTransition
            ? 'UpdateWFTransitionMaster'
            : 'SaveWFTransitionMaster'
        crudMutation.mutate(
            {
                methodname,
                req: {
                    ...formData,
                    processtypecode,
                    postrules: null,
                    prerules: null,
                },
            },
            {
                onSuccess: () => {
                    setTransitionPanelOpen(false)
                    setEditingTransition(null)
                },
            }
        )
    }

    const handleTransitionDelete = () => {
        if (!deleteTransitionItem) return
        crudMutation.mutate(
            {
                methodname: 'DeleteWFTransitionMaster',
                req: deleteTransitionItem,
            },
            { onSuccess: () => setDeleteTransitionItem(null) }
        )
    }

    const openAddTransition = () => {
        setEditingTransition(null)
        setTransitionPanelOpen(true)
    }

    const editTransition = (item: WFTransitionMaster) => {
        setEditingTransition(item)
        setTransitionPanelOpen(true)
    }

    // ============ ALLOWED ACTION HANDLERS ============
    const handleAllowedActionSubmit = (
        formData: Partial<WFTransitionAllowedAction>
    ) => {
        const methodname = editingAllowedAction
            ? 'UpdateWFTransitionAllowedActions'
            : 'SaveWFTransitionAllowedActions'
        crudMutation.mutate(
            { methodname, req: formData },
            {
                onSuccess: () => {
                    setAllowedActionPanelOpen(false)
                    setEditingAllowedAction(null)
                    setPreselectedTransition(null)
                },
            }
        )
    }

    const handleAllowedActionDelete = () => {
        if (!deleteAllowedItem) return
        crudMutation.mutate(
            {
                methodname: 'DeleteWFTransitionAllowedActions',
                req: deleteAllowedItem,
            },
            { onSuccess: () => setDeleteAllowedItem(null) }
        )
    }

    const addAllowedAction = (transition: WFTransitionMaster) => {
        setEditingAllowedAction(null)
        setPreselectedTransition(transition)
        setAllowedActionPanelOpen(true)
    }

    const editAllowedAction = (aa: WFTransitionAllowedAction) => {
        setEditingAllowedAction(aa)
        setPreselectedTransition(null)
        setAllowedActionPanelOpen(true)
    }

    // ============ EXPANSION ============
    const toggleExpand = (transitionid: string) => {
        setExpandedTransitionId((prev) =>
            prev === transitionid ? null : transitionid
        )
    }

    // Build initialData for AllowedActionForm when adding from an expanded transition
    const allowedActionInitialData =
        useMemo((): WFTransitionAllowedAction | null => {
            if (editingAllowedAction) return editingAllowedAction
            if (preselectedTransition) {
                return {
                    id: 0,
                    transitionid: preselectedTransition.transitionid,
                    actioncode: '',
                    additionalconditions: null,
                }
            }
            return null
        }, [editingAllowedAction, preselectedTransition])

    return (
        <>
            <LoadingOverlay isLoading={crudMutation.isPending} />

            <SectionCard
                icon={GitBranch}
                variant="amber"
                title="Transitions & Routing"
                subtitle="Define how requests move between states and what actions become available"
                totalCount={transitions.length}
                showCounter
                collapsible
                defaultCollapsed={transitions.length > 0}
                showAction
                actionLabel="Add Transition"
                onAction={openAddTransition}
            >
                {!hasStates ? (
                    <div className="flex items-center gap-2 px-4 py-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-200 dark:border-amber-800/30">
                        <Info className="h-4 w-4 text-amber-500" />
                        <span className="text-sm text-amber-700 dark:text-amber-300">
                            Define states in the section above before creating
                            transitions
                        </span>
                    </div>
                ) : transitionsLoading ? (
                    <div className="py-8 text-center text-sm text-gray-400">
                        Loading transitions...
                    </div>
                ) : transitions.length === 0 ? (
                    <div className="py-8 text-center text-sm text-gray-400">
                        No transitions configured
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-200 dark:border-gray-700">
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-8"></th>
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        From State
                                    </th>
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Action
                                    </th>
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        To State
                                    </th>
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Action Type
                                    </th>
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Category
                                    </th>
                                    <th className="px-4 py-2 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {transitions.map((transition) => (
                                    <>
                                        <tr
                                            key={transition.transitionid}
                                            className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                                        >
                                            <td className="px-4 py-3">
                                                <button
                                                    onClick={() =>
                                                        toggleExpand(
                                                            transition.transitionid
                                                        )
                                                    }
                                                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                                    aria-label={
                                                        expandedTransitionId ===
                                                        transition.transitionid
                                                            ? 'Collapse'
                                                            : 'Expand'
                                                    }
                                                >
                                                    {expandedTransitionId ===
                                                    transition.transitionid ? (
                                                        <ChevronDown className="h-4 w-4" />
                                                    ) : (
                                                        <ChevronRight className="h-4 w-4" />
                                                    )}
                                                </button>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant={
                                                        transition.fromstate
                                                            ? 'secondary'
                                                            : 'outline'
                                                    }
                                                >
                                                    {transition.fromstate ||
                                                        'NEW'}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-gray-700 dark:text-gray-300">
                                                {transition.actioncode}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge variant="primary">
                                                    {transition.tostate}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                                                {transition.actiontype || '—'}
                                            </td>
                                            <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                                                {transition.actioncategory ||
                                                    '—'}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-center gap-1">
                                                    <TooltipIconButton
                                                        icon={
                                                            <Pencil className="h-4 w-4" />
                                                        }
                                                        tooltip="Edit"
                                                        onClick={() =>
                                                            editTransition(
                                                                transition
                                                            )
                                                        }
                                                    />
                                                    <TooltipIconButton
                                                        icon={
                                                            <Trash2 className="h-4 w-4" />
                                                        }
                                                        tooltip="Delete"
                                                        onClick={() =>
                                                            setDeleteTransitionItem(
                                                                transition
                                                            )
                                                        }
                                                        className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                        {expandedTransitionId ===
                                            transition.transitionid && (
                                            <tr
                                                key={`${transition.transitionid}-expanded`}
                                            >
                                                <td colSpan={7} className="p-0">
                                                    <div className="px-6 py-3 bg-amber-50/50 dark:bg-amber-900/10 border-t border-amber-100 dark:border-amber-800/30">
                                                        <div className="flex items-center justify-between mb-3">
                                                            <span className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                                                                Allowed Actions
                                                            </span>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    addAllowedAction(
                                                                        transition
                                                                    )
                                                                }
                                                            >
                                                                <Plus className="h-3 w-3 mr-1" />{' '}
                                                                Add Allowed
                                                                Action
                                                            </Button>
                                                        </div>
                                                        {getAllowedActionsForTransition(
                                                            transition.transitionid
                                                        ).length === 0 ? (
                                                            <p className="text-sm text-gray-400 italic">
                                                                No allowed
                                                                actions
                                                                configured
                                                            </p>
                                                        ) : (
                                                            <div className="space-y-2">
                                                                {getAllowedActionsForTransition(
                                                                    transition.transitionid
                                                                ).map((aa) => (
                                                                    <div
                                                                        key={
                                                                            aa.id
                                                                        }
                                                                        className="flex items-center justify-between bg-white dark:bg-slate-800 rounded-lg px-3 py-2 border"
                                                                    >
                                                                        <div className="flex items-center gap-2">
                                                                            <Badge
                                                                                variant="primary"
                                                                                size="xs"
                                                                            >
                                                                                {
                                                                                    aa.actioncode
                                                                                }
                                                                            </Badge>
                                                                            {aa.additionalconditions && (
                                                                                <span className="text-xs text-gray-400">
                                                                                    Conditions:{' '}
                                                                                    {
                                                                                        aa.additionalconditions
                                                                                    }
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <div className="flex items-center gap-1">
                                                                            <TooltipIconButton
                                                                                icon={
                                                                                    <Pencil className="h-3.5 w-3.5" />
                                                                                }
                                                                                tooltip="Edit"
                                                                                onClick={() =>
                                                                                    editAllowedAction(
                                                                                        aa
                                                                                    )
                                                                                }
                                                                            />
                                                                            <TooltipIconButton
                                                                                icon={
                                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                                }
                                                                                tooltip="Delete"
                                                                                onClick={() =>
                                                                                    setDeleteAllowedItem(
                                                                                        aa
                                                                                    )
                                                                                }
                                                                                className="text-red-500"
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </SectionCard>

            {/* Transition Modal */}
            <Modal
                isOpen={transitionPanelOpen}
                onClose={() => {
                    setTransitionPanelOpen(false)
                    setEditingTransition(null)
                }}
                title={editingTransition ? 'Edit Transition' : 'Add Transition'}
                size="xl"
            >
                <TransitionForm
                    initialData={editingTransition}
                    availableStates={availableStates}
                    availableActions={availableActions}
                    onSubmit={handleTransitionSubmit}
                    onCancel={() => {
                        setTransitionPanelOpen(false)
                        setEditingTransition(null)
                    }}
                    isSubmitting={crudMutation.isPending}
                />
            </Modal>

            {/* Allowed Action Modal */}
            <Modal
                isOpen={allowedActionPanelOpen}
                onClose={() => {
                    setAllowedActionPanelOpen(false)
                    setEditingAllowedAction(null)
                    setPreselectedTransition(null)
                }}
                title={
                    editingAllowedAction
                        ? 'Edit Allowed Action'
                        : 'Add Allowed Action'
                }
                size="lg"
            >
                <AllowedActionForm
                    initialData={allowedActionInitialData}
                    transitions={transitions}
                    availableActions={availableActions}
                    stateActionMaps={stateActionMaps}
                    onSubmit={handleAllowedActionSubmit}
                    onCancel={() => {
                        setAllowedActionPanelOpen(false)
                        setEditingAllowedAction(null)
                        setPreselectedTransition(null)
                    }}
                    isSubmitting={crudMutation.isPending}
                />
            </Modal>

            {/* Delete Transition Modal */}
            <DeleteConfirmModal
                isOpen={!!deleteTransitionItem}
                onClose={() => setDeleteTransitionItem(null)}
                onConfirm={handleTransitionDelete}
                isDeleting={crudMutation.isPending}
                title="Delete Transition"
                message={`Delete transition "${deleteTransitionItem?.fromstate || 'NEW'} → ${deleteTransitionItem?.tostate}"?`}
            />

            {/* Delete Allowed Action Modal */}
            <DeleteConfirmModal
                isOpen={!!deleteAllowedItem}
                onClose={() => setDeleteAllowedItem(null)}
                onConfirm={handleAllowedActionDelete}
                isDeleting={crudMutation.isPending}
                title="Delete Allowed Action"
                message={`Delete allowed action "${deleteAllowedItem?.actioncode}"?`}
            />
        </>
    )
}
