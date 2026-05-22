import { useMemo, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
    GitBranch,
    ArrowLeft,
    Plus,
    Trash2,
    ArrowRight,
    Save,
    Check,
    Settings,
    Sparkles,
    ChevronDown,
    ChevronRight,
    Zap,
    Pencil,
} from 'lucide-react'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { Modal } from '@/components/ui/Modal'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { LoadingOverlay } from '@/components/ui/loading/LoadingOverlay'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import {
    useWFStates,
    useWFActions,
    useWFStateActionMap,
    useWFTransitions,
    useWFAllowedActions,
    useWorkflowCrud,
} from '../../hooks/WorkflowConfig/useWorkflowConfig'
import { TransitionForm } from './components/TransitionForm'
import { AllowedActionForm } from './components/AllowedActionForm'
import type {
    WFTransitionMaster,
    WFTransitionAllowedAction,
} from '../../types/WorkflowConfig/workflowConfig.types'

export function WorkflowTransitions() {
    const { processtypecode, lob, sublob, productid, statecode } = useParams<{
        processtypecode: string
        lob: string
        sublob: string
        productid: string
        statecode: string
    }>()
    const navigate = useNavigate()
    const { selectedConfig } = useAuthStore()

    const [modalOpen, setModalOpen] = useState(false)
    const [editing, setEditing] = useState<WFTransitionMaster | null>(null)
    const [deleteItem, setDeleteItem] = useState<WFTransitionMaster | null>(
        null
    )
    const [pendingToStates, setPendingToStates] = useState<
        Record<string, string>
    >({})
    const [expandedTransitions, setExpandedTransitions] = useState<Set<string>>(
        new Set()
    )

    // Allowed actions state
    const [allowedActionModalOpen, setAllowedActionModalOpen] = useState(false)
    const [editingAllowedAction, setEditingAllowedAction] =
        useState<WFTransitionAllowedAction | null>(null)
    const [deleteAllowedItem, setDeleteAllowedItem] =
        useState<WFTransitionAllowedAction | null>(null)
    const [allowedActionTransitionId, setAllowedActionTransitionId] = useState<
        string | null
    >(null)

    if (!processtypecode || !lob || !statecode) {
        navigate('/config/workflow-setup')
        return null
    }

    const displaySublob = sublob === '_' || !sublob ? null : sublob
    const displayProductid =
        productid && productid !== '_' ? Number(productid) : null

    const baseParams = useMemo(
        () => ({
            processtypecode,
            companycode: selectedConfig?.companycode || undefined,
            lob: lob || undefined,
            sublob: displaySublob || undefined,
            productid: displayProductid || undefined,
            transactioncode: selectedConfig?.transactioncode || undefined,
            calcstep: selectedConfig?.calcstep || undefined,
        }),
        [
            processtypecode,
            selectedConfig?.companycode,
            lob,
            displaySublob,
            displayProductid,
            selectedConfig?.transactioncode,
            selectedConfig?.calcstep,
        ]
    )

    const { data: statesData, isLoading: statesLoading } =
        useWFStates(baseParams)
    const { data: actionsData } = useWFActions(baseParams)
    const { data: stateActionMapData } = useWFStateActionMap(baseParams)
    const { data: transitionsData, isLoading: transitionsLoading } =
        useWFTransitions(baseParams)
    const { data: allowedActionsData } = useWFAllowedActions({
        companycode: selectedConfig?.companycode || undefined,
    })
    const crudMutation = useWorkflowCrud()

    const states = statesData?.response || []
    const allActions = actionsData?.response || []
    const allStateActionMaps = stateActionMapData?.response || []
    const allTransitions = transitionsData?.response || []
    const allAllowedActions = allowedActionsData?.response || []

    const stateActionMaps = useMemo(
        () => allStateActionMaps.filter((m) => m.statecode === statecode),
        [allStateActionMaps, statecode]
    )

    const existingTransitions = useMemo(
        () => allTransitions.filter((t) => t.fromstate === statecode),
        [allTransitions, statecode]
    )

    const transitionsByAction = useMemo(() => {
        const map = new Map<string, WFTransitionMaster[]>()
        for (const t of existingTransitions) {
            const list = map.get(t.actioncode) || []
            list.push(t)
            map.set(t.actioncode, list)
        }
        return map
    }, [existingTransitions])

    const unmappedActions = useMemo(
        () =>
            stateActionMaps.filter(
                (m) => !transitionsByAction.has(m.actioncode)
            ),
        [stateActionMaps, transitionsByAction]
    )

    const uniqueStates = useMemo(
        () => [...new Set(states.map((s) => s.statecode))],
        [states]
    )

    const getActionName = useCallback(
        (actioncode: string) => {
            const action = allActions.find((a) => a.actioncode === actioncode)
            return action?.actionname || actioncode
        },
        [allActions]
    )

    const getAllowedActionsForTransition = useCallback(
        (transitionid: string) =>
            allAllowedActions.filter((aa) => aa.transitionid === transitionid),
        [allAllowedActions]
    )

    const toggleExpanded = useCallback((transitionid: string) => {
        setExpandedTransitions((prev) => {
            const next = new Set(prev)
            if (next.has(transitionid)) next.delete(transitionid)
            else next.add(transitionid)
            return next
        })
    }, [])

    // ============ TRANSITION HANDLERS ============
    const handleSaveTransition = useCallback(
        (actioncode: string) => {
            const tostate = pendingToStates[actioncode]
            if (!tostate) return
            crudMutation.mutate(
                {
                    methodname: 'SaveWFTransitionMaster',
                    req: {
                        fromstate: statecode,
                        tostate,
                        actioncode,
                        processtypecode,
                        postrules: null,
                        prerules: null,
                    },
                },
                {
                    onSuccess: () => {
                        setPendingToStates((prev) => {
                            const next = { ...prev }
                            delete next[actioncode]
                            return next
                        })
                    },
                }
            )
        },
        [pendingToStates, statecode, processtypecode, crudMutation]
    )

    const handleSubmit = useCallback(
        (formData: Partial<WFTransitionMaster>) => {
            const methodname = editing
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
                        setModalOpen(false)
                        setEditing(null)
                    },
                }
            )
        },
        [editing, crudMutation, processtypecode]
    )

    const handleDelete = useCallback(() => {
        if (!deleteItem) return
        crudMutation.mutate(
            { methodname: 'DeleteWFTransitionMaster', req: deleteItem },
            { onSuccess: () => setDeleteItem(null) }
        )
    }, [deleteItem, crudMutation])

    // ============ ALLOWED ACTION HANDLERS ============
    const handleAllowedActionSubmit = useCallback(
        (formData: Partial<WFTransitionAllowedAction>) => {
            const methodname = editingAllowedAction
                ? 'UpdateWFTransitionAllowedActions'
                : 'SaveWFTransitionAllowedActions'
            crudMutation.mutate(
                { methodname, req: formData },
                {
                    onSuccess: () => {
                        setAllowedActionModalOpen(false)
                        setEditingAllowedAction(null)
                        setAllowedActionTransitionId(null)
                    },
                }
            )
        },
        [editingAllowedAction, crudMutation]
    )

    const handleAllowedActionDelete = useCallback(() => {
        if (!deleteAllowedItem) return
        crudMutation.mutate(
            {
                methodname: 'DeleteWFTransitionAllowedActions',
                req: deleteAllowedItem,
            },
            { onSuccess: () => setDeleteAllowedItem(null) }
        )
    }, [deleteAllowedItem, crudMutation])

    const openAddAllowedAction = useCallback((transitionid: string) => {
        setEditingAllowedAction(null)
        setAllowedActionTransitionId(transitionid)
        setAllowedActionModalOpen(true)
    }, [])

    const openEditAllowedAction = useCallback(
        (aa: WFTransitionAllowedAction) => {
            setEditingAllowedAction(aa)
            setAllowedActionTransitionId(aa.transitionid)
            setAllowedActionModalOpen(true)
        },
        []
    )

    const backPath = `/config/workflow-setup/${processtypecode}/${lob}/${sublob || '_'}/${productid || '_'}`

    if (statesLoading || transitionsLoading) return <SectionLoader />

    const selectClass =
        'w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
    const hasContent =
        existingTransitions.length > 0 || unmappedActions.length > 0

    // For AllowedActionForm: filter transitions to the preselected one
    const allowedActionFormTransitions = allowedActionTransitionId
        ? existingTransitions.filter(
              (t) => t.transitionid === allowedActionTransitionId
          )
        : existingTransitions

    return (
        <div className="flex flex-col h-full">
            <LoadingOverlay isLoading={crudMutation.isPending} />

            <ListingHeader
                title={`Transitions: ${statecode}`}
                subtitle={`${processtypecode} / ${lob}${displaySublob ? ` / ${displaySublob}` : ''} — Manage transitions for state ${statecode}`}
                icon={GitBranch}
                actions={[
                    {
                        key: 'back',
                        label: 'Back',
                        icon: <ArrowLeft className="h-4 w-4" />,
                        onClick: () => navigate(backPath),
                        variant: 'outline',
                    },
                    {
                        key: 'add',
                        label: 'Add Custom Transition',
                        icon: <Plus className="h-4 w-4" />,
                        onClick: () => {
                            setEditing(null)
                            setModalOpen(true)
                        },
                        variant: 'primary',
                    },
                ]}
            />

            <div className="flex-1 p-6 overflow-auto space-y-6">
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden shadow-sm">
                    <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <ArrowRight className="h-4 w-4 text-amber-500" />
                            <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                Outgoing Transitions
                            </h3>
                            <span className="text-xs text-gray-400">
                                from {statecode}
                            </span>
                        </div>
                        <Badge variant="secondary" size="sm">
                            {existingTransitions.length} saved
                            {unmappedActions.length > 0 &&
                                ` · ${unmappedActions.length} pending`}
                        </Badge>
                    </div>

                    {!hasContent ? (
                        <div className="px-6 py-12 text-center">
                            <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-slate-700 flex items-center justify-center mx-auto mb-3">
                                <Sparkles className="w-6 h-6 text-gray-400 dark:text-gray-500" />
                            </div>
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                                No actions mapped to {statecode}
                            </p>
                            <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
                                Map actions to this state first, then
                                transitions will appear here automatically
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => navigate(backPath)}
                            >
                                <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
                                Go Back to Map Actions
                            </Button>
                        </div>
                    ) : (
                        <>
                            {/* Column headers */}
                            <div className="grid grid-cols-12 gap-4 px-6 py-2.5 bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-700">
                                <div className="col-span-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    From State
                                </div>
                                <div className="col-span-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Action
                                </div>
                                <div className="col-span-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    To State
                                </div>
                                <div className="col-span-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Status
                                </div>
                                <div className="col-span-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 text-right">
                                    Actions
                                </div>
                            </div>

                            <div className="divide-y divide-gray-100 dark:divide-slate-700/50">
                                {/* Saved transitions with expandable allowed actions */}
                                {existingTransitions.map((t) => {
                                    const isExpanded = expandedTransitions.has(
                                        t.transitionid
                                    )
                                    const allowedActions =
                                        getAllowedActionsForTransition(
                                            t.transitionid
                                        )

                                    return (
                                        <div key={t.transitionid}>
                                            {/* Transition row */}
                                            <div className="grid grid-cols-12 gap-4 px-6 py-3.5 items-center hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors group">
                                                <div className="col-span-3 flex items-center gap-2">
                                                    <button
                                                        onClick={() =>
                                                            toggleExpanded(
                                                                t.transitionid
                                                            )
                                                        }
                                                        className="p-0.5 rounded hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-400 transition-colors"
                                                    >
                                                        {isExpanded ? (
                                                            <ChevronDown className="h-3.5 w-3.5" />
                                                        ) : (
                                                            <ChevronRight className="h-3.5 w-3.5" />
                                                        )}
                                                    </button>
                                                    <Badge
                                                        variant="secondary"
                                                        size="sm"
                                                    >
                                                        {statecode}
                                                    </Badge>
                                                </div>
                                                <div className="col-span-2">
                                                    <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                        {getActionName(
                                                            t.actioncode
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-gray-400 font-mono">
                                                        {t.actioncode}
                                                    </div>
                                                </div>
                                                <div className="col-span-3 flex items-center gap-2">
                                                    <ArrowRight className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                                                    <Badge
                                                        variant="primary"
                                                        size="sm"
                                                    >
                                                        {t.tostate}
                                                    </Badge>
                                                    {allowedActions.length >
                                                        0 && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                toggleExpanded(
                                                                    t.transitionid
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-colors cursor-pointer"
                                                        >
                                                            <Zap className="h-2.5 w-2.5" />
                                                            {
                                                                allowedActions.length
                                                            }
                                                        </button>
                                                    )}
                                                </div>
                                                <div className="col-span-2 flex items-center gap-1.5">
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 border border-green-200 dark:border-green-800">
                                                        <Check className="h-3 w-3" />
                                                        Saved
                                                    </span>
                                                </div>
                                                <div className="col-span-2 flex items-center justify-end gap-0.5">
                                                    <button
                                                        onClick={() =>
                                                            openAddAllowedAction(
                                                                t.transitionid
                                                            )
                                                        }
                                                        title="Add allowed action"
                                                        className="p-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors opacity-0 group-hover:opacity-100"
                                                    >
                                                        <Plus className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setEditing(t)
                                                            setModalOpen(true)
                                                        }}
                                                        title="Configure details"
                                                        className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors opacity-0 group-hover:opacity-100"
                                                    >
                                                        <Settings className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        onClick={() =>
                                                            setDeleteItem(t)
                                                        }
                                                        className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Expanded: Allowed Actions sub-table */}
                                            {isExpanded && (
                                                <div className="bg-gray-50/60 dark:bg-slate-800/40 border-t border-gray-100 dark:border-slate-700">
                                                    <div className="px-6 pl-14 py-2.5 flex items-center justify-between">
                                                        <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                                            Allowed Actions in{' '}
                                                            {t.tostate}
                                                        </span>
                                                        <button
                                                            onClick={() =>
                                                                openAddAllowedAction(
                                                                    t.transitionid
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/20 transition-colors"
                                                        >
                                                            <Plus className="h-3 w-3" />
                                                            Add
                                                        </button>
                                                    </div>

                                                    {allowedActions.length ===
                                                    0 ? (
                                                        <div className="px-6 pl-14 pb-4 text-xs text-gray-400 italic">
                                                            No allowed actions
                                                            configured for this
                                                            transition
                                                        </div>
                                                    ) : (
                                                        <div className="pb-2">
                                                            {allowedActions.map(
                                                                (aa) => (
                                                                    <div
                                                                        key={
                                                                            aa.id
                                                                        }
                                                                        className="grid grid-cols-12 gap-4 px-6 pl-14 py-2 items-center hover:bg-gray-100/60 dark:hover:bg-slate-700/30 transition-colors group/aa"
                                                                    >
                                                                        <div className="col-span-4 flex items-center gap-2">
                                                                            <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center flex-shrink-0">
                                                                                <Zap className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                                                                            </div>
                                                                            <div>
                                                                                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                                                    {getActionName(
                                                                                        aa.actioncode
                                                                                    )}
                                                                                </span>
                                                                                <span className="text-xs text-gray-400 font-mono ml-1.5">
                                                                                    {
                                                                                        aa.actioncode
                                                                                    }
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                        <div className="col-span-6">
                                                                            {aa.additionalconditions && (
                                                                                <span className="text-xs text-gray-500 dark:text-gray-400 font-mono truncate block">
                                                                                    {
                                                                                        aa.additionalconditions
                                                                                    }
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <div className="col-span-2 flex items-center justify-end gap-0.5">
                                                                            <button
                                                                                onClick={() =>
                                                                                    openEditAllowedAction(
                                                                                        aa
                                                                                    )
                                                                                }
                                                                                className="p-1 rounded hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-400 hover:text-gray-600 transition-colors opacity-0 group-hover/aa:opacity-100"
                                                                            >
                                                                                <Pencil className="h-3.5 w-3.5" />
                                                                            </button>
                                                                            <button
                                                                                onClick={() =>
                                                                                    setDeleteAllowedItem(
                                                                                        aa
                                                                                    )
                                                                                }
                                                                                className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover/aa:opacity-100"
                                                                            >
                                                                                <Trash2 className="h-3.5 w-3.5" />
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                )
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )
                                })}

                                {/* Unmapped action rows — pending transitions */}
                                {unmappedActions.map((m) => (
                                    <div
                                        key={`pending-${m.actioncode}`}
                                        className="grid grid-cols-12 gap-4 px-6 py-3.5 items-center bg-amber-50/30 dark:bg-amber-900/5 border-l-2 border-l-amber-400"
                                    >
                                        <div className="col-span-3 pl-7">
                                            <Badge
                                                variant="secondary"
                                                size="sm"
                                            >
                                                {statecode}
                                            </Badge>
                                        </div>
                                        <div className="col-span-2">
                                            <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                {getActionName(m.actioncode)}
                                            </div>
                                            <div className="text-xs text-gray-400 font-mono">
                                                {m.actioncode}
                                            </div>
                                        </div>
                                        <div className="col-span-3 flex items-center gap-2">
                                            <ArrowRight className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                                            <select
                                                value={
                                                    pendingToStates[
                                                        m.actioncode
                                                    ] || ''
                                                }
                                                onChange={(e) =>
                                                    setPendingToStates(
                                                        (prev) => ({
                                                            ...prev,
                                                            [m.actioncode]:
                                                                e.target.value,
                                                        })
                                                    )
                                                }
                                                className={selectClass}
                                            >
                                                <option value="">
                                                    Select to state...
                                                </option>
                                                {uniqueStates.map((s) => (
                                                    <option key={s} value={s}>
                                                        {s}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="col-span-2">
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                                                Pending
                                            </span>
                                        </div>
                                        <div className="col-span-2 flex items-center justify-end">
                                            <button
                                                onClick={() =>
                                                    handleSaveTransition(
                                                        m.actioncode
                                                    )
                                                }
                                                disabled={
                                                    !pendingToStates[
                                                        m.actioncode
                                                    ] || crudMutation.isPending
                                                }
                                                className="p-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                                title="Save transition"
                                            >
                                                <Save className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Configure Transition Modal */}
            <Modal
                isOpen={modalOpen}
                onClose={() => {
                    setModalOpen(false)
                    setEditing(null)
                }}
                title={
                    editing ? 'Configure Transition' : 'Add Custom Transition'
                }
                size="xl"
            >
                <TransitionForm
                    initialData={editing}
                    availableStates={states}
                    availableActions={allActions}
                    onSubmit={handleSubmit}
                    onCancel={() => {
                        setModalOpen(false)
                        setEditing(null)
                    }}
                    isSubmitting={crudMutation.isPending}
                />
            </Modal>

            <DeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                isDeleting={crudMutation.isPending}
                title="Delete Transition"
                message={`Delete transition "${deleteItem?.fromstate || 'NEW'} → ${deleteItem?.tostate}"?`}
            />

            {/* Allowed Action Modal */}
            <Modal
                isOpen={allowedActionModalOpen}
                onClose={() => {
                    setAllowedActionModalOpen(false)
                    setEditingAllowedAction(null)
                    setAllowedActionTransitionId(null)
                }}
                title={
                    editingAllowedAction
                        ? 'Edit Allowed Action'
                        : 'Add Allowed Action'
                }
                size="lg"
            >
                <AllowedActionForm
                    initialData={editingAllowedAction}
                    transitions={allowedActionFormTransitions}
                    availableActions={allActions}
                    stateActionMaps={allStateActionMaps}
                    onSubmit={handleAllowedActionSubmit}
                    onCancel={() => {
                        setAllowedActionModalOpen(false)
                        setEditingAllowedAction(null)
                        setAllowedActionTransitionId(null)
                    }}
                    isSubmitting={crudMutation.isPending}
                />
            </Modal>

            <DeleteConfirmModal
                isOpen={!!deleteAllowedItem}
                onClose={() => setDeleteAllowedItem(null)}
                onConfirm={handleAllowedActionDelete}
                isDeleting={crudMutation.isPending}
                title="Remove Allowed Action"
                message={`Remove allowed action "${deleteAllowedItem?.actioncode}" from this transition?`}
            />
        </div>
    )
}
