import { useMemo, useState } from 'react'
import {
    CircleDot,
    ChevronDown,
    ChevronUp,
    Pencil,
    Trash2,
    Plus,
} from 'lucide-react'
import { SectionCard } from '@/components/ui/SectionCard'
import { Modal } from '@/components/ui/Modal'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { LoadingOverlay } from '@/components/ui/loading/LoadingOverlay'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import {
    useWFStates,
    useWFRoleMappings,
    useWorkflowCrud,
} from '../../../hooks/WorkflowConfig/useWorkflowConfig'
import { StateForm } from './StateForm'
import { RoleMappingForm } from './RoleMappingForm'
import type {
    WFStateMaster,
    WFStateRoleMapping,
} from '../../../types/WorkflowConfig/workflowConfig.types'
import { useAuthStore } from '@/store/authStore'

interface WorkflowSectionProps {
    processtypecode: string
    lob: string
    sublob: string | null
    productid: number | null
}

export function StatesSection({
    processtypecode,
    lob,
    sublob,
    productid,
}: WorkflowSectionProps) {
    const { selectedConfig } = useAuthStore()

    // ============ STATE CRUD STATE ============
    const [statePanelOpen, setStatePanelOpen] = useState(false)
    const [editingState, setEditingState] = useState<WFStateMaster | null>(null)
    const [deleteStateItem, setDeleteStateItem] =
        useState<WFStateMaster | null>(null)

    // ============ ROLE MAPPING CRUD STATE ============
    const [rolePanelOpen, setRolePanelOpen] = useState(false)
    const [editingRole, setEditingRole] = useState<WFStateRoleMapping | null>(
        null
    )
    const [deleteRoleItem, setDeleteRoleItem] =
        useState<WFStateRoleMapping | null>(null)
    const [preselectedStateForRole, setPreselectedStateForRole] =
        useState<WFStateMaster | null>(null)

    // ============ EXPANSION STATE ============
    const [expandedStateId, setExpandedStateId] = useState<string | null>(null)

    // ============ DATA HOOKS ============
    const stateParams = useMemo(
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
        useWFStates(stateParams)
    const states = statesData?.response || []

    const { data: roleMappingsData } = useWFRoleMappings({
        companycode: selectedConfig?.companycode || undefined,
    })
    const allRoleMappings = roleMappingsData?.response || []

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

    const crudMutation = useWorkflowCrud()

    // ============ HELPERS ============
    const getRolesForState = (wfstateid: string) =>
        filteredRoleMappings.filter((rm) => rm.wfstateid === wfstateid)

    const toggleExpanded = (wfstateid: string) =>
        setExpandedStateId((prev) => (prev === wfstateid ? null : wfstateid))

    // ============ STATE HANDLERS ============
    const handleStateFormSubmit = (formData: Partial<WFStateMaster>) => {
        const methodname = editingState
            ? 'UpdateWFStateMaster'
            : 'SaveWFStateMaster'
        crudMutation.mutate(
            { methodname, req: { ...formData, processtypecode } },
            {
                onSuccess: () => {
                    setStatePanelOpen(false)
                    setEditingState(null)
                },
            }
        )
    }

    const handleStateDelete = () => {
        if (!deleteStateItem) return
        crudMutation.mutate(
            { methodname: 'DeleteWFStateMaster', req: deleteStateItem },
            { onSuccess: () => setDeleteStateItem(null) }
        )
    }

    const openAddState = () => {
        setEditingState(null)
        setStatePanelOpen(true)
    }

    const openEditState = (state: WFStateMaster) => {
        setEditingState(state)
        setStatePanelOpen(true)
    }

    // ============ ROLE MAPPING HANDLERS ============
    const handleRoleFormSubmit = (formData: Partial<WFStateRoleMapping>) => {
        const methodname = editingRole
            ? 'UpdateWFStateRoleMapping'
            : 'SaveWFStateRoleMapping'
        crudMutation.mutate(
            { methodname, req: formData },
            {
                onSuccess: () => {
                    setRolePanelOpen(false)
                    setEditingRole(null)
                    setPreselectedStateForRole(null)
                },
            }
        )
    }

    const handleRoleDelete = () => {
        if (!deleteRoleItem) return
        crudMutation.mutate(
            { methodname: 'DeleteWFStateRoleMapping', req: deleteRoleItem },
            { onSuccess: () => setDeleteRoleItem(null) }
        )
    }

    const openAddRoleForState = (state: WFStateMaster) => {
        setEditingRole(null)
        setPreselectedStateForRole(state)
        setRolePanelOpen(true)
    }

    const openEditRole = (rm: WFStateRoleMapping) => {
        setEditingRole(rm)
        setPreselectedStateForRole(null)
        setRolePanelOpen(true)
    }

    // ============ ROLE FORM: available states ============
    // When adding a role from within an expanded state, restrict state dropdown to that state only
    const roleMappingAvailableStates: WFStateMaster[] = useMemo(() => {
        if (preselectedStateForRole) return [preselectedStateForRole]
        if (editingRole?.wfstateid) {
            const found = states.find(
                (s) => s.wfstateid === editingRole.wfstateid
            )
            return found ? [found] : states
        }
        return states
    }, [preselectedStateForRole, editingRole, states])

    return (
        <>
            <LoadingOverlay isLoading={crudMutation.isPending} />

            <SectionCard
                icon={CircleDot}
                variant="emerald"
                title="States & Roles"
                subtitle="Define states where requests reside and assign roles to each state"
                totalCount={states.length}
                showCounter
                collapsible
                defaultCollapsed={states.length > 0}
                showAction
                actionLabel="Add State"
                onAction={openAddState}
                loading={statesLoading}
            >
                {states.length === 0 ? (
                    <p className="px-4 py-6 text-center text-sm text-gray-400 italic">
                        No states configured
                    </p>
                ) : (
                    <div className="divide-y divide-gray-100 dark:divide-slate-700">
                        {states.map((state) => {
                            const roles = getRolesForState(state.wfstateid)
                            const isExpanded =
                                expandedStateId === state.wfstateid

                            return (
                                <div key={state.wfstateid}>
                                    {/* State row */}
                                    <div className="flex items-center justify-between px-4 py-3">
                                        <div className="flex items-center gap-3 flex-wrap">
                                            <span className="font-mono text-sm font-medium text-gray-800 dark:text-gray-200">
                                                {state.statecode}
                                            </span>
                                            <div className="flex flex-wrap gap-1">
                                                {roles.map((rm) => (
                                                    <Badge
                                                        key={rm.wfstateroleid}
                                                        variant={
                                                            rm.owner === 'Y'
                                                                ? 'success'
                                                                : 'secondary'
                                                        }
                                                        size="xs"
                                                    >
                                                        {rm.rolecode}
                                                    </Badge>
                                                ))}
                                                {roles.length === 0 && (
                                                    <span className="text-xs text-gray-400 italic">
                                                        No roles
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <TooltipIconButton
                                                icon={
                                                    isExpanded ? (
                                                        <ChevronUp className="h-4 w-4" />
                                                    ) : (
                                                        <ChevronDown className="h-4 w-4" />
                                                    )
                                                }
                                                tooltip={
                                                    isExpanded
                                                        ? 'Collapse roles'
                                                        : 'Expand roles'
                                                }
                                                onClick={() =>
                                                    toggleExpanded(
                                                        state.wfstateid
                                                    )
                                                }
                                            />
                                            <TooltipIconButton
                                                icon={
                                                    <Pencil className="h-4 w-4" />
                                                }
                                                tooltip="Edit"
                                                onClick={() =>
                                                    openEditState(state)
                                                }
                                            />
                                            <TooltipIconButton
                                                icon={
                                                    <Trash2 className="h-4 w-4" />
                                                }
                                                tooltip="Delete"
                                                onClick={() =>
                                                    setDeleteStateItem(state)
                                                }
                                                className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                            />
                                        </div>
                                    </div>

                                    {/* Inline role mappings expansion */}
                                    {isExpanded && (
                                        <div className="px-6 py-3 bg-emerald-50/50 dark:bg-emerald-900/10 border-t border-emerald-100 dark:border-emerald-800/30">
                                            <div className="flex items-center justify-between mb-3">
                                                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                                    Role Mappings
                                                </span>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        openAddRoleForState(
                                                            state
                                                        )
                                                    }
                                                >
                                                    <Plus className="h-3 w-3 mr-1" />{' '}
                                                    Add Role
                                                </Button>
                                            </div>
                                            {roles.length === 0 ? (
                                                <p className="text-sm text-gray-400 italic">
                                                    No roles assigned
                                                </p>
                                            ) : (
                                                <div className="space-y-2">
                                                    {roles.map((rm) => (
                                                        <div
                                                            key={
                                                                rm.wfstateroleid
                                                            }
                                                            className="flex items-center justify-between bg-white dark:bg-slate-800 rounded-lg px-3 py-2 border border-gray-200 dark:border-slate-700"
                                                        >
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                                    {
                                                                        rm.rolecode
                                                                    }
                                                                </span>
                                                                {rm.owner ===
                                                                    'Y' && (
                                                                    <Badge
                                                                        variant="success"
                                                                        size="xs"
                                                                    >
                                                                        Owner
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <TooltipIconButton
                                                                    icon={
                                                                        <Pencil className="h-3.5 w-3.5" />
                                                                    }
                                                                    tooltip="Edit"
                                                                    onClick={() =>
                                                                        openEditRole(
                                                                            rm
                                                                        )
                                                                    }
                                                                />
                                                                <TooltipIconButton
                                                                    icon={
                                                                        <Trash2 className="h-3.5 w-3.5" />
                                                                    }
                                                                    tooltip="Delete"
                                                                    onClick={() =>
                                                                        setDeleteRoleItem(
                                                                            rm
                                                                        )
                                                                    }
                                                                    className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                                                />
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                )}
            </SectionCard>

            {/* State CRUD Modal */}
            <Modal
                isOpen={statePanelOpen}
                onClose={() => {
                    setStatePanelOpen(false)
                    setEditingState(null)
                }}
                title={editingState ? 'Edit State' : 'Add State'}
                size="lg"
            >
                <StateForm
                    initialData={editingState}
                    onSubmit={handleStateFormSubmit}
                    onCancel={() => {
                        setStatePanelOpen(false)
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
                message={`Delete state "${deleteStateItem?.statecode}"?`}
            />

            {/* Role Mapping CRUD Modal */}
            <Modal
                isOpen={rolePanelOpen}
                onClose={() => {
                    setRolePanelOpen(false)
                    setEditingRole(null)
                    setPreselectedStateForRole(null)
                }}
                title={editingRole ? 'Edit Role Mapping' : 'Add Role Mapping'}
                size="lg"
            >
                <RoleMappingForm
                    initialData={editingRole}
                    availableStates={roleMappingAvailableStates}
                    onSubmit={handleRoleFormSubmit}
                    onCancel={() => {
                        setRolePanelOpen(false)
                        setEditingRole(null)
                        setPreselectedStateForRole(null)
                    }}
                    isSubmitting={crudMutation.isPending}
                />
            </Modal>

            <DeleteConfirmModal
                isOpen={!!deleteRoleItem}
                onClose={() => setDeleteRoleItem(null)}
                onConfirm={handleRoleDelete}
                isDeleting={crudMutation.isPending}
                title="Delete Role Mapping"
                message={`Delete role mapping for "${deleteRoleItem?.rolecode}"?`}
            />
        </>
    )
}
