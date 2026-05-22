import { useMemo, useState, useCallback, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    CircleDot,
    Users,
    Zap,
    GitBranch,
    Plus,
    Pencil,
    Trash2,
    ChevronRight,
    X,
    Crown,
    Sparkles,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { LoadingOverlay } from '@/components/ui/loading/LoadingOverlay'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useAuthStore } from '@/store/authStore'
import {
    useWFStates,
    useWFRoleMappings,
    useWFActions,
    useWFStateActionMap,
    useWFTransitions,
    useWorkflowCrud,
    useWorkflowBatchCrud,
} from '../../../hooks/WorkflowConfig/useWorkflowConfig'
import { StateForm } from './StateForm'
import { RoleMappingForm } from './RoleMappingForm'
import { ActionForm } from './ActionForm'
import { StateActionMapForm } from './StateActionMapForm'
import type {
    WFStateMaster,
    WFStateRoleMapping,
    WFActionMaster,
    WFStateActionMap,
    WFTransitionMaster,
} from '../../../types/WorkflowConfig/workflowConfig.types'

interface WorkflowStatesTableProps {
    processtypecode: string
    lob: string
    sublob: string | null
    productid: number | null
}

// ============ POPOVER COMPONENT ============
interface PopoverProps {
    isOpen: boolean
    onClose: () => void
    anchorRef: React.RefObject<HTMLElement | null>
    children: React.ReactNode
    title: string
    width?: string
}

function Popover({
    isOpen,
    onClose,
    anchorRef,
    children,
    title,
    width = 'w-80',
}: PopoverProps) {
    const popoverRef = useRef<HTMLDivElement>(null)
    const [position, setPosition] = useState<{ top: number; left: number }>({
        top: 0,
        left: 0,
    })

    useEffect(() => {
        if (!isOpen || !anchorRef.current) return

        const rect = anchorRef.current.getBoundingClientRect()
        const popWidth = 320
        let left = rect.left
        if (left + popWidth > window.innerWidth) {
            left = window.innerWidth - popWidth - 16
        }
        setPosition({
            top: rect.bottom + 8,
            left: Math.max(8, left),
        })
    }, [isOpen, anchorRef])

    useEffect(() => {
        if (!isOpen) return
        const handler = (e: MouseEvent) => {
            if (
                popoverRef.current &&
                !popoverRef.current.contains(e.target as Node) &&
                anchorRef.current &&
                !anchorRef.current.contains(e.target as Node)
            ) {
                onClose()
            }
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [isOpen, onClose, anchorRef])

    if (!isOpen) return null

    return (
        <div
            ref={popoverRef}
            className={`fixed z-50 ${width} bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-gray-200 dark:border-slate-700 overflow-hidden`}
            style={{ top: position.top, left: position.left }}
        >
            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-slate-800/80 border-b border-gray-100 dark:border-slate-700">
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                    {title}
                </span>
                <button
                    onClick={onClose}
                    className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                    <X className="h-3.5 w-3.5" />
                </button>
            </div>
            <div className="max-h-72 overflow-y-auto">{children}</div>
        </div>
    )
}

// ============ PILL BUTTON ============
interface PillButtonProps {
    icon: React.ReactNode
    count: number
    label: string
    colorClass: string
    bgClass: string
    onClick: (e: React.MouseEvent) => void
    buttonRef: React.RefObject<HTMLButtonElement | null>
}

function PillButton({
    icon,
    count,
    label,
    colorClass,
    bgClass,
    onClick,
    buttonRef,
}: PillButtonProps) {
    return (
        <button
            ref={buttonRef}
            onClick={onClick}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer border ${bgClass} ${colorClass}`}
        >
            {icon}
            <span className="font-semibold">{count}</span>
            <span className="opacity-75">
                {count === 1 ? label : `${label}s`}
            </span>
        </button>
    )
}

// ============ MAIN COMPONENT ============
export function WorkflowStatesTable({
    processtypecode,
    lob,
    sublob,
    productid,
}: WorkflowStatesTableProps) {
    const { selectedConfig } = useAuthStore()
    const navigate = useNavigate()

    // ============ MODAL STATE ============
    const [stateModalOpen, setStateModalOpen] = useState(false)
    const [editingState, setEditingState] = useState<WFStateMaster | null>(null)
    const [deleteStateItem, setDeleteStateItem] =
        useState<WFStateMaster | null>(null)

    const [roleModalOpen, setRoleModalOpen] = useState(false)
    const [editingRole, setEditingRole] = useState<WFStateRoleMapping | null>(
        null
    )
    const [deleteRoleItem, setDeleteRoleItem] =
        useState<WFStateRoleMapping | null>(null)
    const [rolePreselectedState, setRolePreselectedState] =
        useState<WFStateMaster | null>(null)

    const [actionModalOpen, setActionModalOpen] = useState(false)
    const [editingAction, setEditingAction] = useState<WFActionMaster | null>(
        null
    )
    const [deleteActionItem, setDeleteActionItem] =
        useState<WFActionMaster | null>(null)

    const [mapModalOpen, setMapModalOpen] = useState(false)
    const [editingMap, setEditingMap] = useState<WFStateActionMap | null>(null)
    const [deleteMapItem, setDeleteMapItem] = useState<WFStateActionMap | null>(
        null
    )
    const [mapPreselectedState, setMapPreselectedState] = useState<
        string | null
    >(null)

    // ============ POPOVER STATE ============
    const [activePopover, setActivePopover] = useState<{
        stateId: string
        type: 'roles' | 'actions'
    } | null>(null)
    const popoverAnchorRef = useRef<HTMLButtonElement | null>(null)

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

    const { data: statesData, isLoading: statesLoading } =
        useWFStates(baseParams)
    const { data: roleMappingsData } = useWFRoleMappings({
        companycode: selectedConfig?.companycode || undefined,
    })
    const { data: actionsData } = useWFActions(baseParams)
    const { data: stateActionMapData } = useWFStateActionMap(baseParams)
    const { data: transitionsData } = useWFTransitions(baseParams)
    const crudMutation = useWorkflowCrud()
    const batchMutation = useWorkflowBatchCrud()

    const states = statesData?.response || []
    const allRoleMappings = roleMappingsData?.response || []
    const allActions = actionsData?.response || []
    const allStateActionMaps = stateActionMapData?.response || []
    const allTransitions = transitionsData?.response || []

    // ============ DERIVED DATA ============
    const stateIds = useMemo(
        () => new Set(states.map((s) => s.wfstateid)),
        [states]
    )
    const filteredRoleMappings = useMemo(
        () =>
            allRoleMappings.filter(
                (rm) => rm.wfstateid && stateIds.has(rm.wfstateid)
            ),
        [allRoleMappings, stateIds]
    )

    const getRolesForState = useCallback(
        (wfstateid: string) =>
            filteredRoleMappings.filter((rm) => rm.wfstateid === wfstateid),
        [filteredRoleMappings]
    )

    const getActionsForState = useCallback(
        (statecode: string) =>
            allStateActionMaps.filter((m) => m.statecode === statecode),
        [allStateActionMaps]
    )

    const getTransitionsForState = useCallback(
        (statecode: string) =>
            allTransitions.filter((t) => t.fromstate === statecode),
        [allTransitions]
    )

    const getActionName = useCallback(
        (actioncode: string) => {
            const action = allActions.find((a) => a.actioncode === actioncode)
            return action?.actionname || actioncode
        },
        [allActions]
    )

    // ============ STATE HANDLERS ============
    const handleStateSubmit = useCallback(
        (formData: Partial<WFStateMaster>) => {
            const methodname = editingState
                ? 'UpdateWFStateMaster'
                : 'SaveWFStateMaster'
            crudMutation.mutate(
                { methodname, req: { ...formData, processtypecode } },
                {
                    onSuccess: () => {
                        setStateModalOpen(false)
                        setEditingState(null)
                    },
                }
            )
        },
        [editingState, crudMutation, processtypecode]
    )

    const handleStateDelete = useCallback(() => {
        if (!deleteStateItem) return
        crudMutation.mutate(
            { methodname: 'DeleteWFStateMaster', req: deleteStateItem },
            { onSuccess: () => setDeleteStateItem(null) }
        )
    }, [deleteStateItem, crudMutation])

    // ============ ROLE HANDLERS ============
    const handleRoleSubmit = useCallback(
        (formData: Partial<WFStateRoleMapping>) => {
            const methodname = editingRole
                ? 'UpdateWFStateRoleMapping'
                : 'SaveWFStateRoleMapping'
            crudMutation.mutate(
                { methodname, req: formData },
                {
                    onSuccess: () => {
                        setRoleModalOpen(false)
                        setEditingRole(null)
                        setRolePreselectedState(null)
                    },
                }
            )
        },
        [editingRole, crudMutation]
    )

    const handleRoleSubmitMultiple = useCallback(
        (items: Partial<WFStateRoleMapping>[]) => {
            batchMutation.mutate(
                items.map((item) => ({
                    methodname: 'SaveWFStateRoleMapping',
                    req: item,
                })),
                {
                    onSuccess: () => {
                        setRoleModalOpen(false)
                        setEditingRole(null)
                        setRolePreselectedState(null)
                    },
                }
            )
        },
        [batchMutation]
    )

    const handleRoleDelete = useCallback(() => {
        if (!deleteRoleItem) return
        crudMutation.mutate(
            { methodname: 'DeleteWFStateRoleMapping', req: deleteRoleItem },
            { onSuccess: () => setDeleteRoleItem(null) }
        )
    }, [deleteRoleItem, crudMutation])

    // ============ ACTION HANDLERS ============
    const handleActionSubmit = useCallback(
        (formData: Partial<WFActionMaster>) => {
            const methodname = editingAction
                ? 'UpdateWFActionMaster'
                : 'SaveWFActionMaster'
            crudMutation.mutate(
                { methodname, req: { ...formData, processtypecode } },
                {
                    onSuccess: () => {
                        setActionModalOpen(false)
                        setEditingAction(null)
                    },
                }
            )
        },
        [editingAction, crudMutation, processtypecode]
    )

    const handleActionDelete = useCallback(() => {
        if (!deleteActionItem) return
        crudMutation.mutate(
            { methodname: 'DeleteWFActionMaster', req: deleteActionItem },
            { onSuccess: () => setDeleteActionItem(null) }
        )
    }, [deleteActionItem, crudMutation])

    // ============ STATE-ACTION MAP HANDLERS ============
    const handleMapSubmit = useCallback(
        (formData: Partial<WFStateActionMap>) => {
            const methodname = editingMap
                ? 'UpdateWFStateActionMap'
                : 'SaveWFStateActionMap'
            crudMutation.mutate(
                {
                    methodname,
                    req: {
                        ...formData,
                        processtypecode,
                        lob,
                        sublob,
                        productid,
                        transactioncode:
                            selectedConfig?.transactioncode || null,
                        calcstep: selectedConfig?.calcstep || null,
                    },
                },
                {
                    onSuccess: () => {
                        setMapModalOpen(false)
                        setEditingMap(null)
                        setMapPreselectedState(null)
                    },
                }
            )
        },
        [
            editingMap,
            crudMutation,
            processtypecode,
            lob,
            sublob,
            productid,
            selectedConfig?.transactioncode,
            selectedConfig?.calcstep,
        ]
    )

    const handleMapSubmitMultiple = useCallback(
        (items: Partial<WFStateActionMap>[]) => {
            batchMutation.mutate(
                items.map((item) => ({
                    methodname: 'SaveWFStateActionMap',
                    req: {
                        ...item,
                        processtypecode,
                        lob,
                        sublob,
                        productid,
                        transactioncode:
                            selectedConfig?.transactioncode || null,
                        calcstep: selectedConfig?.calcstep || null,
                    },
                })),
                {
                    onSuccess: () => {
                        setMapModalOpen(false)
                        setEditingMap(null)
                        setMapPreselectedState(null)
                    },
                }
            )
        },
        [
            batchMutation,
            processtypecode,
            lob,
            sublob,
            productid,
            selectedConfig?.transactioncode,
            selectedConfig?.calcstep,
        ]
    )

    const handleMapDelete = useCallback(() => {
        if (!deleteMapItem) return
        crudMutation.mutate(
            { methodname: 'DeleteWFStateActionMap', req: deleteMapItem },
            { onSuccess: () => setDeleteMapItem(null) }
        )
    }, [deleteMapItem, crudMutation])

    // ============ NAVIGATION HELPERS ============
    const navigateToTransitions = useCallback(
        (statecode: string) => {
            navigate(
                `/config/workflow-setup/${processtypecode}/${lob}/${sublob || '_'}/${productid || '_'}/transitions/${statecode}`
            )
        },
        [navigate, processtypecode, lob, sublob, productid]
    )

    // ============ POPOVER HELPERS ============
    const openPopover = useCallback(
        (
            stateId: string,
            type: 'roles' | 'actions',
            ref: HTMLButtonElement
        ) => {
            popoverAnchorRef.current = ref
            setActivePopover({ stateId, type })
        },
        []
    )

    const closePopover = useCallback(() => {
        setActivePopover(null)
        popoverAnchorRef.current = null
    }, [])

    // ============ ROLE FORM AVAILABLE STATES ============
    const roleMappingAvailableStates = useMemo(() => {
        if (rolePreselectedState) return [rolePreselectedState]
        if (editingRole?.wfstateid) {
            const found = states.find(
                (s) => s.wfstateid === editingRole.wfstateid
            )
            return found ? [found] : states
        }
        return states
    }, [rolePreselectedState, editingRole, states])

    if (statesLoading) return <SectionLoader />

    return (
        <>
            <LoadingOverlay
                isLoading={crudMutation.isPending || batchMutation.isPending}
            />

            {/* ============ STATES TABLE ============ */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden shadow-sm">
                {/* Header */}
                <div className="px-6 py-5 border-b border-gray-100 dark:border-slate-700">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                                <CircleDot className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                    States
                                </h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                    Configure workflow states with roles,
                                    actions, and transitions
                                </p>
                            </div>
                        </div>
                        <Badge variant="secondary" size="sm">
                            {states.length}{' '}
                            {states.length === 1 ? 'state' : 'states'}
                        </Badge>
                    </div>
                </div>

                {/* Table */}
                {states.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-slate-700 flex items-center justify-center mx-auto mb-4">
                            <Sparkles className="w-7 h-7 text-gray-400 dark:text-gray-500" />
                        </div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                            No states configured yet
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mb-5">
                            States define where requests reside in your workflow
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                                setEditingState(null)
                                setStateModalOpen(true)
                            }}
                        >
                            <Plus className="h-4 w-4 mr-1.5" />
                            Add First State
                        </Button>
                    </div>
                ) : (
                    <>
                        {/* Column headers */}
                        <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-700">
                            <div className="col-span-3 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                State Name
                            </div>
                            <div className="col-span-3 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                Roles
                            </div>
                            <div className="col-span-3 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                Actions
                            </div>
                            <div className="col-span-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                Transitions
                            </div>
                            <div className="col-span-1 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 text-right">
                                Action
                            </div>
                        </div>

                        {/* State rows */}
                        <div className="divide-y divide-gray-100 dark:divide-slate-700/50">
                            {states.map((state) => (
                                <StateRow
                                    key={state.wfstateid}
                                    state={state}
                                    roles={getRolesForState(state.wfstateid)}
                                    actionMaps={getActionsForState(
                                        state.statecode
                                    )}
                                    transitions={getTransitionsForState(
                                        state.statecode
                                    )}
                                    getActionName={getActionName}
                                    activePopover={activePopover}
                                    onOpenPopover={openPopover}
                                    onClosePopover={closePopover}
                                    onEditState={(s) => {
                                        setEditingState(s)
                                        setStateModalOpen(true)
                                    }}
                                    onDeleteState={setDeleteStateItem}
                                    onAddRole={(s) => {
                                        setRolePreselectedState(s)
                                        setEditingRole(null)
                                        setRoleModalOpen(true)
                                        closePopover()
                                    }}
                                    onEditRole={(rm) => {
                                        setEditingRole(rm)
                                        setRolePreselectedState(null)
                                        setRoleModalOpen(true)
                                        closePopover()
                                    }}
                                    onDeleteRole={(rm) => {
                                        setDeleteRoleItem(rm)
                                        closePopover()
                                    }}
                                    onAddAction={() => {
                                        setEditingAction(null)
                                        setActionModalOpen(true)
                                        closePopover()
                                    }}
                                    onAddActionMap={(statecode) => {
                                        setMapPreselectedState(statecode)
                                        setEditingMap(null)
                                        setMapModalOpen(true)
                                        closePopover()
                                    }}
                                    onEditMap={(m) => {
                                        setEditingMap(m)
                                        setMapModalOpen(true)
                                        closePopover()
                                    }}
                                    onDeleteMap={(m) => {
                                        setDeleteMapItem(m)
                                        closePopover()
                                    }}
                                    onNavigateTransitions={(statecode) =>
                                        navigateToTransitions(statecode)
                                    }
                                />
                            ))}
                        </div>

                        {/* Add new state footer */}
                        <div className="border-t border-gray-100 dark:border-slate-700">
                            <button
                                onClick={() => {
                                    setEditingState(null)
                                    setStateModalOpen(true)
                                }}
                                className="w-full py-4 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/10 transition-colors flex items-center justify-center gap-2 uppercase tracking-wider"
                            >
                                <Plus className="h-4 w-4" />
                                Add New State
                            </button>
                        </div>
                    </>
                )}
            </div>

            {/* ============ ALL MODALS ============ */}

            {/* State Modal */}
            <Modal
                isOpen={stateModalOpen}
                onClose={() => {
                    setStateModalOpen(false)
                    setEditingState(null)
                }}
                title={editingState ? 'Edit State' : 'Add State'}
                size="lg"
            >
                <StateForm
                    initialData={editingState}
                    onSubmit={handleStateSubmit}
                    onCancel={() => {
                        setStateModalOpen(false)
                        setEditingState(null)
                    }}
                    isSubmitting={crudMutation.isPending}
                />
            </Modal>

            <DeleteConfirmModal
                isOpen={!!deleteStateItem}
                onClose={() => setDeleteStateItem(null)}
                onConfirm={handleStateDelete}
                isDeleting={crudMutation.isPending}
                title="Delete State"
                message={`Delete state "${deleteStateItem?.statecode}"? All associated roles, actions, and transitions will be affected.`}
            />

            {/* Role Modal */}
            <Modal
                isOpen={roleModalOpen}
                onClose={() => {
                    setRoleModalOpen(false)
                    setEditingRole(null)
                    setRolePreselectedState(null)
                }}
                title={
                    editingRole
                        ? `Edit Role — ${editingRole.rolecode}`
                        : `Add Roles — ${rolePreselectedState?.statecode || ''}`
                }
                size="lg"
            >
                <RoleMappingForm
                    initialData={editingRole}
                    availableStates={roleMappingAvailableStates}
                    existingRoleCodes={
                        rolePreselectedState
                            ? getRolesForState(
                                  rolePreselectedState.wfstateid
                              ).map((rm) => rm.rolecode)
                            : []
                    }
                    onSubmit={handleRoleSubmit}
                    onSubmitMultiple={handleRoleSubmitMultiple}
                    onCancel={() => {
                        setRoleModalOpen(false)
                        setEditingRole(null)
                        setRolePreselectedState(null)
                    }}
                    isSubmitting={crudMutation.isPending}
                />
            </Modal>

            <DeleteConfirmModal
                isOpen={!!deleteRoleItem}
                onClose={() => setDeleteRoleItem(null)}
                onConfirm={handleRoleDelete}
                isDeleting={crudMutation.isPending}
                title="Remove Role"
                message={`Remove role "${deleteRoleItem?.rolecode}" from this state?`}
            />

            {/* Action Modal */}
            <Modal
                isOpen={actionModalOpen}
                onClose={() => {
                    setActionModalOpen(false)
                    setEditingAction(null)
                }}
                title={editingAction ? 'Edit Action' : 'Add New Action'}
                size="xl"
            >
                <ActionForm
                    initialData={editingAction}
                    onSubmit={handleActionSubmit}
                    onCancel={() => {
                        setActionModalOpen(false)
                        setEditingAction(null)
                    }}
                    isSubmitting={crudMutation.isPending}
                />
            </Modal>

            <DeleteConfirmModal
                isOpen={!!deleteActionItem}
                onClose={() => setDeleteActionItem(null)}
                onConfirm={handleActionDelete}
                isDeleting={crudMutation.isPending}
                title="Delete Action"
                message={`Delete action "${deleteActionItem?.actioncode}"?`}
            />

            {/* State-Action Map Modal */}
            <Modal
                isOpen={mapModalOpen}
                onClose={() => {
                    setMapModalOpen(false)
                    setEditingMap(null)
                    setMapPreselectedState(null)
                }}
                title={
                    editingMap
                        ? `Edit Action Mapping — ${editingMap.statecode}`
                        : `Map Action to State — ${mapPreselectedState || ''}`
                }
                size="xl"
            >
                <StateActionMapForm
                    initialData={
                        editingMap ||
                        (mapPreselectedState
                            ? ({
                                  stateactionid: 0,
                                  statecode: mapPreselectedState,
                                  actioncode: '',
                                  processtypecode,
                                  lob,
                                  sublob,
                                  productid,
                                  transactioncode:
                                      selectedConfig?.transactioncode || null,
                                  calcstep: selectedConfig?.calcstep || null,
                              } as WFStateActionMap)
                            : null)
                    }
                    availableActions={allActions}
                    existingActionCodes={
                        mapPreselectedState
                            ? getActionsForState(mapPreselectedState).map(
                                  (m) => m.actioncode
                              )
                            : []
                    }
                    onSubmit={handleMapSubmit}
                    onSubmitMultiple={handleMapSubmitMultiple}
                    onCancel={() => {
                        setMapModalOpen(false)
                        setEditingMap(null)
                        setMapPreselectedState(null)
                    }}
                    isSubmitting={crudMutation.isPending}
                />
            </Modal>

            <DeleteConfirmModal
                isOpen={!!deleteMapItem}
                onClose={() => setDeleteMapItem(null)}
                onConfirm={handleMapDelete}
                isDeleting={crudMutation.isPending}
                title="Remove Action from State"
                message={`Remove action "${deleteMapItem?.actioncode}" from state "${deleteMapItem?.statecode}"?`}
            />
        </>
    )
}

// ============ STATE ROW COMPONENT ============
interface StateRowProps {
    state: WFStateMaster
    roles: WFStateRoleMapping[]
    actionMaps: WFStateActionMap[]
    transitions: WFTransitionMaster[]
    getActionName: (code: string) => string
    activePopover: { stateId: string; type: 'roles' | 'actions' } | null
    onOpenPopover: (
        stateId: string,
        type: 'roles' | 'actions',
        ref: HTMLButtonElement
    ) => void
    onClosePopover: () => void
    onEditState: (state: WFStateMaster) => void
    onDeleteState: (state: WFStateMaster) => void
    onAddRole: (state: WFStateMaster) => void
    onEditRole: (rm: WFStateRoleMapping) => void
    onDeleteRole: (rm: WFStateRoleMapping) => void
    onAddAction: () => void
    onAddActionMap: (statecode: string) => void
    onEditMap: (m: WFStateActionMap) => void
    onDeleteMap: (m: WFStateActionMap) => void
    onNavigateTransitions: (statecode: string) => void
}

function StateRow({
    state,
    roles,
    actionMaps,
    transitions,
    getActionName,
    activePopover,
    onOpenPopover,
    onClosePopover,
    onEditState,
    onDeleteState,
    onAddRole,
    onEditRole,
    onDeleteRole,
    onAddAction,
    onAddActionMap,
    onEditMap,
    onDeleteMap,
    onNavigateTransitions,
}: StateRowProps) {
    const rolesRef = useRef<HTMLButtonElement | null>(null)
    const actionsRef = useRef<HTMLButtonElement | null>(null)

    const isRolesOpen =
        activePopover?.stateId === state.wfstateid &&
        activePopover?.type === 'roles'
    const isActionsOpen =
        activePopover?.stateId === state.wfstateid &&
        activePopover?.type === 'actions'

    return (
        <div className="grid grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors group">
            {/* State Name */}
            <div className="col-span-3 flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-indigo-400 dark:bg-indigo-500 flex-shrink-0" />
                <span className="font-medium text-sm text-gray-900 dark:text-gray-100">
                    {state.statecode}
                </span>
            </div>

            {/* Roles */}
            <div className="col-span-3">
                {roles.length > 0 ? (
                    <PillButton
                        buttonRef={rolesRef}
                        icon={<Users className="h-3.5 w-3.5" />}
                        count={roles.length}
                        label="Role"
                        colorClass="text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800"
                        bgClass="bg-violet-50 dark:bg-violet-900/20 hover:bg-violet-100 dark:hover:bg-violet-900/30"
                        onClick={(e) => {
                            e.stopPropagation()
                            onOpenPopover(
                                state.wfstateid,
                                'roles',
                                e.currentTarget as HTMLButtonElement
                            )
                        }}
                    />
                ) : (
                    <button
                        ref={rolesRef}
                        onClick={(e) => {
                            e.stopPropagation()
                            onOpenPopover(
                                state.wfstateid,
                                'roles',
                                e.currentTarget as HTMLButtonElement
                            )
                        }}
                        className="text-xs text-gray-400 dark:text-gray-500 hover:text-violet-600 dark:hover:text-violet-400 italic transition-colors"
                    >
                        + Add roles
                    </button>
                )}
                <Popover
                    isOpen={isRolesOpen}
                    onClose={onClosePopover}
                    anchorRef={rolesRef}
                    title={`Roles — ${state.statecode}`}
                >
                    <div className="divide-y divide-gray-100 dark:divide-slate-700">
                        {roles.map((rm) => (
                            <div
                                key={rm.wfstateroleid}
                                className="flex items-center justify-between px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
                            >
                                <div className="flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-full bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center">
                                        <Users className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                                    </div>
                                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                        {rm.rolecode}
                                    </span>
                                    {rm.owner === 'Y' && (
                                        <Crown className="h-3.5 w-3.5 text-amber-500" />
                                    )}
                                </div>
                                <div
                                    className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 hover:!opacity-100"
                                    style={{ opacity: 1 }}
                                >
                                    <button
                                        onClick={() => onEditRole(rm)}
                                        className="p-1 rounded hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                        onClick={() => onDeleteRole(rm)}
                                        className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 transition-colors"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <button
                        onClick={() => onAddRole(state)}
                        className="w-full px-4 py-2.5 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-900/10 transition-colors flex items-center justify-center gap-1.5 border-t border-gray-100 dark:border-slate-700"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Add Role
                    </button>
                </Popover>
            </div>

            {/* Actions */}
            <div className="col-span-3">
                {actionMaps.length > 0 ? (
                    <PillButton
                        buttonRef={actionsRef}
                        icon={<Zap className="h-3.5 w-3.5" />}
                        count={actionMaps.length}
                        label="Action"
                        colorClass="text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                        bgClass="bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30"
                        onClick={(e) => {
                            e.stopPropagation()
                            onOpenPopover(
                                state.wfstateid,
                                'actions',
                                e.currentTarget as HTMLButtonElement
                            )
                        }}
                    />
                ) : (
                    <button
                        ref={actionsRef}
                        onClick={(e) => {
                            e.stopPropagation()
                            onOpenPopover(
                                state.wfstateid,
                                'actions',
                                e.currentTarget as HTMLButtonElement
                            )
                        }}
                        className="text-xs text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 italic transition-colors"
                    >
                        + Map actions
                    </button>
                )}
                <Popover
                    isOpen={isActionsOpen}
                    onClose={onClosePopover}
                    anchorRef={actionsRef}
                    title={`Actions — ${state.statecode}`}
                    width="w-96"
                >
                    <div className="divide-y divide-gray-100 dark:divide-slate-700">
                        {actionMaps.map((m) => (
                            <div
                                key={m.stateactionid}
                                className="flex items-center justify-between px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
                            >
                                <div className="flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                                        <Zap className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                                    </div>
                                    <div>
                                        <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                            {getActionName(m.actioncode)}
                                        </span>
                                        <span className="text-xs text-gray-400 ml-2 font-mono">
                                            {m.actioncode}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-0.5">
                                    <button
                                        onClick={() => onEditMap(m)}
                                        className="p-1 rounded hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                        onClick={() => onDeleteMap(m)}
                                        className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 transition-colors"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="border-t border-gray-100 dark:border-slate-700 flex">
                        <button
                            onClick={() => onAddActionMap(state.statecode)}
                            className="flex-1 px-4 py-2.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors flex items-center justify-center gap-1.5"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Map Existing Action
                        </button>
                        <div className="w-px bg-gray-100 dark:bg-slate-700" />
                        <button
                            onClick={onAddAction}
                            className="flex-1 px-4 py-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 transition-colors flex items-center justify-center gap-1.5"
                        >
                            <Sparkles className="h-3.5 w-3.5" />
                            Create New Action
                        </button>
                    </div>
                </Popover>
            </div>

            {/* Transitions */}
            <div className="col-span-2">
                {transitions.length > 0 ? (
                    <button
                        onClick={() => onNavigateTransitions(state.statecode)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer border bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                    >
                        <GitBranch className="h-3.5 w-3.5" />
                        <span className="font-semibold">
                            {transitions.length}
                        </span>
                        <span className="opacity-75">
                            {transitions.length === 1
                                ? 'Transition'
                                : 'Transitions'}
                        </span>
                        <ChevronRight className="h-3 w-3 opacity-50" />
                    </button>
                ) : (
                    <button
                        onClick={() => onNavigateTransitions(state.statecode)}
                        className="text-xs text-gray-400 dark:text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 italic transition-colors"
                    >
                        + Add transitions
                    </button>
                )}
            </div>

            {/* Row Actions */}
            <div className="col-span-1 flex items-center justify-end gap-1">
                <button
                    onClick={() => onEditState(state)}
                    className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors opacity-0 group-hover:opacity-100"
                >
                    <Pencil className="h-4 w-4" />
                </button>
                <button
                    onClick={() => onDeleteState(state)}
                    className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                    <Trash2 className="h-4 w-4" />
                </button>
            </div>
        </div>
    )
}
