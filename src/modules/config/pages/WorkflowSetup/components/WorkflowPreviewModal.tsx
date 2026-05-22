import { useMemo } from 'react'
import {
    CircleDot,
    Users,
    Zap,
    GitBranch,
    ArrowRight,
    Activity,
    Shield,
    Layers,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useAuthStore } from '@/store/authStore'
import {
    useWFStates,
    useWFActions,
    useWFTransitions,
    useWFRoleMappings,
    useWFStateActionMap,
    useWFActivities,
} from '../../../hooks/WorkflowConfig/useWorkflowConfig'
import type {
    WFStateMaster,
    WFActionMaster,
    WFTransitionMaster,
    WFStateRoleMapping,
    WFStateActionMap,
    WFActivityMaster,
} from '../../../types/WorkflowConfig/workflowConfig.types'

interface WorkflowPreviewModalProps {
    isOpen: boolean
    onClose: () => void
    processtypecode: string
    lob: string
    sublob: string | null
    productid: number | null
}

export function WorkflowPreviewModal({
    isOpen,
    onClose,
    processtypecode,
    lob,
    sublob,
    productid,
}: WorkflowPreviewModalProps) {
    const { selectedConfig } = useAuthStore()
    const companycode = selectedConfig?.companycode || undefined

    const baseParams = {
        processtypecode,
        lob: lob || undefined,
        sublob: sublob || undefined,
        productid: productid || undefined,
        companycode,
        transactioncode: selectedConfig?.transactioncode || undefined,
        calcstep: selectedConfig?.calcstep || undefined,
    }

    const statesQuery = useWFStates(baseParams, isOpen)
    const actionsQuery = useWFActions(baseParams, isOpen)
    const transitionsQuery = useWFTransitions(baseParams, isOpen)
    const stateActionMapQuery = useWFStateActionMap(baseParams, isOpen)
    const activitiesQuery = useWFActivities({ ...baseParams }, isOpen)

    const states = (statesQuery.data?.response ?? []) as WFStateMaster[]
    const actions = (actionsQuery.data?.response ?? []) as WFActionMaster[]
    const transitions = (transitionsQuery.data?.response ??
        []) as WFTransitionMaster[]
    const stateActionMaps = (stateActionMapQuery.data?.response ??
        []) as WFStateActionMap[]
    const activities = (activitiesQuery.data?.response ??
        []) as WFActivityMaster[]

    const isLoading =
        statesQuery.isLoading ||
        actionsQuery.isLoading ||
        transitionsQuery.isLoading ||
        stateActionMapQuery.isLoading ||
        activitiesQuery.isLoading

    // Build lookup maps
    const actionsByCode = useMemo(() => {
        const map = new Map<string, WFActionMaster>()
        actions.forEach((a) => map.set(a.actioncode, a))
        return map
    }, [actions])

    // Group state-action maps by state
    const stateActionsMap = useMemo(() => {
        const map = new Map<string, WFStateActionMap[]>()
        stateActionMaps.forEach((sam) => {
            const list = map.get(sam.statecode) || []
            list.push(sam)
            map.set(sam.statecode, list)
        })
        return map
    }, [stateActionMaps])

    // Group transitions by fromstate
    const transitionsByFromState = useMemo(() => {
        const map = new Map<string, WFTransitionMaster[]>()
        transitions.forEach((t) => {
            const key = t.fromstate || '(initial)'
            const list = map.get(key) || []
            list.push(t)
            map.set(key, list)
        })
        return map
    }, [transitions])

    // Find initial transitions (no fromstate)
    const initialTransitions = useMemo(
        () => transitions.filter((t) => !t.fromstate),
        [transitions]
    )

    // Find terminal states (states with no outgoing transitions)
    const terminalStates = useMemo(() => {
        const statesWithOutgoing = new Set(
            transitions.filter((t) => t.fromstate).map((t) => t.fromstate!)
        )
        return states.filter((s) => !statesWithOutgoing.has(s.statecode))
    }, [states, transitions])

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Workflow Preview"
            size="3xl"
        >
            {isLoading ? (
                <SectionLoader text="Loading workflow data..." />
            ) : (
                <div className="space-y-6 p-1">
                    {/* Summary Stats */}
                    <div className="grid grid-cols-3 gap-3">
                        <StatCard
                            icon={CircleDot}
                            label="States"
                            count={states.length}
                            color="purple"
                        />
                        <StatCard
                            icon={GitBranch}
                            label="Transitions"
                            count={transitions.length}
                            color="green"
                        />
                        <StatCard
                            icon={Activity}
                            label="Activities"
                            count={activities.length}
                            color="amber"
                        />
                    </div>

                    {/* Flow Diagram */}
                    <FlowSection
                        initialTransitions={initialTransitions}
                        terminalStates={terminalStates}
                        actionsByCode={actionsByCode}
                    />

                    {/* States Detail */}
                    <PreviewSection
                        title="States"
                        icon={CircleDot}
                        color="purple"
                        count={states.length}
                    >
                        {states.length === 0 ? (
                            <EmptyMessage text="No states configured" />
                        ) : (
                            <div className="space-y-3">
                                {states.map((state) => (
                                    <StatePreviewCard
                                        key={state.wfstateid}
                                        state={state}
                                        stateActions={
                                            stateActionsMap.get(
                                                state.statecode
                                            ) || []
                                        }
                                        transitions={
                                            transitionsByFromState.get(
                                                state.statecode
                                            ) || []
                                        }
                                        actionsByCode={actionsByCode}
                                        processtypecode={processtypecode}
                                        lob={lob}
                                        sublob={sublob}
                                        productid={productid}
                                    />
                                ))}
                            </div>
                        )}
                    </PreviewSection>

                    {/* Activities */}
                    {activities.length > 0 && (
                        <PreviewSection
                            title="Activities"
                            icon={Activity}
                            color="amber"
                            count={activities.length}
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {activities.map((act) => (
                                    <div
                                        key={act.id}
                                        className="flex items-center gap-3 px-3 py-2 rounded-lg bg-amber-50/50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/30"
                                    >
                                        <Activity className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                                        <div className="min-w-0">
                                            <div className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                                                {act.activitycode}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                                {act.activityname}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </PreviewSection>
                    )}
                </div>
            )}
        </Modal>
    )
}

// ============ SUB-COMPONENTS ============

function StatCard({
    icon: Icon,
    label,
    count,
    color,
}: {
    icon: React.FC<{ className?: string }>
    label: string
    count: number
    color: 'purple' | 'blue' | 'green' | 'amber'
}) {
    const colorMap = {
        purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-800/30',
        blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-800/30',
        green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-100 dark:border-green-800/30',
        amber: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/30',
    }
    return (
        <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${colorMap[color]}`}
        >
            <Icon className="h-5 w-5" />
            <div>
                <div className="text-2xl font-bold">{count}</div>
                <div className="text-xs opacity-75">{label}</div>
            </div>
        </div>
    )
}

function FlowSection({
    initialTransitions,
    terminalStates,
    actionsByCode,
}: {
    initialTransitions: WFTransitionMaster[]
    terminalStates: WFStateMaster[]
    actionsByCode: Map<string, WFActionMaster>
}) {
    if (initialTransitions.length === 0 && terminalStates.length === 0)
        return null

    return (
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gradient-to-br from-gray-50 to-white dark:from-gray-800/50 dark:to-gray-900/50 p-4">
            <div className="flex items-center gap-2 mb-3">
                <Layers className="h-4 w-4 text-indigo-500" />
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                    Workflow Flow
                </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
                {/* Entry point */}
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-green-500 text-white text-xs font-bold shadow-sm">
                        ●
                    </span>
                    <span className="text-xs text-gray-500 font-medium">
                        START
                    </span>
                </div>

                {initialTransitions.length > 0 && (
                    <>
                        <ArrowRight className="h-4 w-4 text-gray-400" />
                        <div className="flex flex-wrap gap-2">
                            {initialTransitions.map((t) => (
                                <div
                                    key={t.transitionid}
                                    className="flex items-center gap-1.5"
                                >
                                    <span className="text-[10px] text-green-600 dark:text-green-400 font-medium">
                                        {t.actioncode}
                                    </span>
                                    <ArrowRight className="h-3 w-3 text-gray-400" />
                                    <Badge variant="info" size="sm">
                                        {t.tostate}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                {terminalStates.length > 0 && (
                    <>
                        <span className="text-gray-300 dark:text-gray-600 mx-2">
                            |
                        </span>
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500 font-medium">
                                END:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                                {terminalStates.map((s) => (
                                    <Badge
                                        key={s.wfstateid}
                                        variant="default"
                                        size="sm"
                                    >
                                        {s.statecode}
                                    </Badge>
                                ))}
                            </div>
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-red-500 text-white text-xs font-bold shadow-sm">
                                ■
                            </span>
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}

function PreviewSection({
    title,
    icon: Icon,
    color,
    count,
    children,
}: {
    title: string
    icon: React.FC<{ className?: string }>
    color: 'purple' | 'blue' | 'green' | 'amber'
    count: number
    children: React.ReactNode
}) {
    const iconColorMap = {
        purple: 'text-purple-500',
        blue: 'text-blue-500',
        green: 'text-green-500',
        amber: 'text-amber-500',
    }
    return (
        <div>
            <div className="flex items-center gap-2 mb-3">
                <Icon className={`h-4 w-4 ${iconColorMap[color]}`} />
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                    {title}
                </span>
                <Badge variant="default" size="sm">
                    {count}
                </Badge>
            </div>
            {children}
        </div>
    )
}

function StatePreviewCard({
    state,
    stateActions,
    transitions,
    actionsByCode,
    processtypecode,
    lob,
    sublob,
    productid,
}: {
    state: WFStateMaster
    stateActions: WFStateActionMap[]
    transitions: WFTransitionMaster[]
    actionsByCode: Map<string, WFActionMaster>
    processtypecode: string
    lob: string
    sublob: string | null
    productid: number | null
}) {
    const { selectedConfig } = useAuthStore()
    const companycode = selectedConfig?.companycode || undefined

    // Fetch roles for this state
    const rolesQuery = useWFRoleMappings(
        { wfstateid: state.wfstateid, companycode },
        true
    )
    const roles = (rolesQuery.data?.response ?? []) as WFStateRoleMapping[]

    return (
        <div className="rounded-xl border border-purple-100 dark:border-purple-800/30 bg-white dark:bg-gray-800/50 overflow-hidden">
            {/* State Header */}
            <div className="flex items-center gap-3 px-4 py-3 bg-purple-50/70 dark:bg-purple-900/20 border-b border-purple-100 dark:border-purple-800/30">
                <CircleDot className="h-4 w-4 text-purple-500" />
                <span className="text-sm font-bold text-gray-800 dark:text-gray-200 font-mono">
                    {state.statecode}
                </span>
            </div>

            <div className="px-4 py-3 space-y-3">
                {/* Roles */}
                <div className="flex items-start gap-2">
                    <Users className="h-3.5 w-3.5 text-indigo-400 mt-0.5 shrink-0" />
                    <div className="flex flex-wrap gap-1.5">
                        {roles.length === 0 ? (
                            <span className="text-xs text-gray-400 italic">
                                No roles assigned
                            </span>
                        ) : (
                            roles.map((r) => (
                                <span
                                    key={r.wfstateroleid}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800/30"
                                >
                                    {r.owner === 'Y' && (
                                        <Shield className="h-2.5 w-2.5" />
                                    )}
                                    {r.rolecode}
                                </span>
                            ))
                        )}
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-start gap-2">
                    <Zap className="h-3.5 w-3.5 text-blue-400 mt-0.5 shrink-0" />
                    <div className="flex flex-wrap gap-1.5">
                        {stateActions.length === 0 ? (
                            <span className="text-xs text-gray-400 italic">
                                No actions mapped
                            </span>
                        ) : (
                            stateActions.map((sa) => {
                                const action = actionsByCode.get(sa.actioncode)
                                return (
                                    <span
                                        key={sa.stateactionid}
                                        className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800/30"
                                    >
                                        {sa.actioncode}
                                        {action?.actiontype && (
                                            <span className="ml-1 opacity-60">
                                                ({action.actiontype})
                                            </span>
                                        )}
                                    </span>
                                )
                            })
                        )}
                    </div>
                </div>

                {/* Transitions */}
                <div className="flex items-start gap-2">
                    <GitBranch className="h-3.5 w-3.5 text-green-400 mt-0.5 shrink-0" />
                    <div className="flex flex-col gap-1">
                        {transitions.length === 0 ? (
                            <span className="text-xs text-gray-400 italic">
                                No outgoing transitions
                            </span>
                        ) : (
                            transitions.map((t) => (
                                <div
                                    key={t.transitionid}
                                    className="flex items-center gap-1.5 text-xs"
                                >
                                    <span className="font-medium text-green-600 dark:text-green-400">
                                        {t.actioncode}
                                    </span>
                                    <ArrowRight className="h-3 w-3 text-gray-400" />
                                    <span className="font-mono font-medium text-gray-700 dark:text-gray-300">
                                        {t.tostate}
                                    </span>
                                    {t.additionalconditions && (
                                        <span className="text-gray-400 italic text-[10px]">
                                            ({t.additionalconditions})
                                        </span>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

function EmptyMessage({ text }: { text: string }) {
    return (
        <div className="text-center py-6 text-sm text-gray-400 italic">
            {text}
        </div>
    )
}
