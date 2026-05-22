import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from 'react'
import type { MouseEvent } from 'react'

import {
    ReactFlow,
    Controls,
    Background,
    BackgroundVariant,
    MarkerType,
    useNodesState,
    useEdgesState,
    Panel,
    type NodeTypes,
    type EdgeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Loader2, Maximize2, Trash2, X, Workflow } from 'lucide-react'
import './sequencing-flow.css'

import { Button, IconButton } from '@/components/ui/Button'
import { useLanguage } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'

import {
    useGetUIWorkflowData,
    saveWorkflowStepMapCoordinate,
    saveWorkflowStepMap,
    saveWorkflowTransition,
} from '../../../services/Template/templateService'
import type {
    IWorkflowStep,
    IWorkflowTransition,
    IWorkflowStepCoordinate,
    ISaveWorkflowTransitionItem,
    IWorkflowCondition,
} from '../../../types/Template/template.types'

import { ConditionEdge } from './ConditionEdge'
import { ConditionModal } from './ConditionModal'
import { StepNode } from './StepNode'
import { StepsPanel } from './StepsPanel'
import type {
    IConditionModalContext,
    ISequencingFlowHandle,
    ISequencingFlowProps,
    IStepPanelItem,
    StepNodeType,
    ConditionEdgeType,
} from './types'

// ─── Default edge options ────────────────────────────────────────────────────
const DEFAULT_EDGE_OPTIONS = {
    type: 'condition' as const,
    animated: true,
    markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 18,
        height: 18,
        color: '#3b82f6',
    },
    style: {
        stroke: '#3b82f6',
        strokeWidth: 2,
    },
}

const CONNECTION_LINE_STYLE = {
    stroke: '#3b82f6',
    strokeWidth: 2,
    strokeDasharray: '6 3',
}

// ─── Helpers to map API data to React Flow nodes/edges ───────────────────────
const DEFAULT_X_SPACING = 250
const DEFAULT_Y_SPACING = 150

const getConditionCount = (
    conditions: IWorkflowCondition[],
    referenceCode: string,
    type: 'STEP' | 'TRANSITION'
): number => {
    const matchingConditions = conditions.filter(
        (c) =>
            !c.isdeleted &&
            c.conditiontype === type &&
            c.referencecode === referenceCode
    )

    if (matchingConditions.length === 0) {
        return 0
    }

    // Check if expression mode vs row builder mode
    // If metadata exists → row builder mode (count items in metadata)
    // If only conditionquery exists → expression mode (count as 1)
    const metadataCondition = matchingConditions.find(
        (c) =>
            c.metadata &&
            (typeof c.metadata === 'string' ? c.metadata.trim() !== '' : true)
    )
    const hasMetadata = !!metadataCondition

    if (hasMetadata) {
        // Row builder mode - count items in metadata JSON
        let totalCount = 0
        for (const condition of matchingConditions) {
            if (condition.metadata) {
                try {
                    // Handle both string (needs parsing) and already-parsed array
                    const metadataItems =
                        typeof condition.metadata === 'string'
                            ? JSON.parse(condition.metadata)
                            : condition.metadata
                    if (Array.isArray(metadataItems)) {
                        totalCount += metadataItems.length
                    } else {
                        totalCount += 1
                    }
                } catch {
                    totalCount += 1
                }
            }
        }
        return totalCount
    }

    // Check if expression mode (conditionquery exists, no metadata)
    const expressionCondition = matchingConditions.find(
        (c) => c.conditionquery && c.conditionquery.trim() !== ''
    )

    if (expressionCondition) {
        // Expression mode counts as 1 condition
        return 1
    }

    return 0
}

const mapStepsToNodes = (
    steps: IWorkflowStep[],
    conditions: IWorkflowCondition[]
): StepNodeType[] => {
    return steps
        .filter((s) => !s.isdeleted)
        .sort((a, b) => a.sequencenumber - b.sequencenumber)
        .map((step, index) => {
            let x = (index % 5) * DEFAULT_X_SPACING
            let y = Math.floor(index / 5) * DEFAULT_Y_SPACING

            // Use saved coordinates if available
            if (step.coordinate) {
                try {
                    const coord = JSON.parse(step.coordinate)
                    x = parseFloat(coord.x)
                    y = parseFloat(coord.y)
                } catch {
                    // fallback to grid position
                }
            }

            return {
                id: step.journeystep,
                type: 'step' as const,
                position: { x, y },
                data: {
                    label: step.description || step.journeystep,
                    isApplicable: step.isapplicable,
                    conditionCount: getConditionCount(
                        conditions,
                        step.journeystep,
                        'STEP'
                    ),
                },
            }
        })
}

const mapTransitionsToEdges = (
    transitions: IWorkflowTransition[],
    steps: IWorkflowStep[],
    conditions: IWorkflowCondition[]
): ConditionEdgeType[] => {
    const disabledSteps = new Set(
        steps
            .filter((s) => !s.isdeleted && !s.isapplicable)
            .map((s) => s.journeystep)
    )

    return transitions
        .filter((t) => !t.isdeleted)
        .map((t) => {
            const isDisabled =
                disabledSteps.has(t.journeystep) ||
                disabledSteps.has(t.nextjourneystep)

            return {
                id: t.transitionid,
                source: t.journeystep,
                target: t.nextjourneystep,
                ...DEFAULT_EDGE_OPTIONS,
                ...(isDisabled && {
                    animated: false,
                    markerEnd: {
                        ...DEFAULT_EDGE_OPTIONS.markerEnd,
                        color: '#94a3b8',
                    },
                    style: {
                        stroke: '#94a3b8',
                        strokeWidth: 1.5,
                        strokeDasharray: '6 4',
                    },
                }),
                data: {
                    isDisabled,
                    conditionCount: getConditionCount(
                        conditions,
                        t.transitionid,
                        'TRANSITION'
                    ),
                },
            }
        })
}

// ─── Component ───────────────────────────────────────────────────────────────
export const SequencingFlow = forwardRef<
    ISequencingFlowHandle,
    ISequencingFlowProps
>(({ templateId, companycode, showStepsPanel = false }, ref) => {
    const { t } = useLanguage()
    const {
        data: workflowData,
        isLoading,
        refetch,
    } = useGetUIWorkflowData(templateId, companycode)

    const [nodes, setNodes, onNodesChange] = useNodesState<StepNodeType>([])
    const [edges, setEdges, onEdgesChange] = useEdgesState<ConditionEdgeType>(
        []
    )
    const reactFlowRef = useRef<{ fitView: () => void } | null>(null)

    // ── Steps panel data ───────────────────────────────────────────────────
    const [stepsPanelData, setStepsPanelData] = useState<IStepPanelItem[]>([])

    useEffect(() => {
        const response = workflowData?.data?.response
        if (!response) return

        const steps: IWorkflowStep[] = response.workflowstepmap ?? []
        setStepsPanelData(
            steps
                .filter((s) => !s.isdeleted)
                .sort((a, b) => a.sequencenumber - b.sequencenumber)
                .map((s) => ({
                    id: s.id,
                    templateid: s.templateid,
                    journeystep: s.journeystep,
                    sequencenumber: s.sequencenumber,
                    companycode: (s.companycode as string) ?? companycode,
                    description: s.description || s.journeystep,
                    isapplicable: s.isapplicable,
                    dependencies: s.dependencies as string | null,
                }))
        )
    }, [workflowData, companycode])

    const handleToggleApplicable = useCallback(
        (journeystep: string, checked: boolean) => {
            setStepsPanelData((prev) =>
                prev.map((s) =>
                    s.journeystep === journeystep
                        ? { ...s, isapplicable: checked }
                        : s
                )
            )
            // Sync node data so the flow canvas reflects the change
            setNodes((prevNodes) => {
                const updatedNodes = prevNodes.map((n) =>
                    n.id === journeystep
                        ? { ...n, data: { ...n.data, isApplicable: checked } }
                        : n
                )
                // Build set of disabled node IDs from updated nodes
                const disabledIds = new Set(
                    updatedNodes
                        .filter((n) => n.data?.isApplicable === false)
                        .map((n) => n.id)
                )
                // Update edges connected to disabled nodes
                setEdges((prevEdges) =>
                    prevEdges.map((e) => {
                        const isDisabled =
                            disabledIds.has(e.source) ||
                            disabledIds.has(e.target)
                        return {
                            ...e,
                            animated: !isDisabled,
                            markerEnd: {
                                ...DEFAULT_EDGE_OPTIONS.markerEnd,
                                color: isDisabled ? '#94a3b8' : '#3b82f6',
                            },
                            style: isDisabled
                                ? {
                                      stroke: '#94a3b8',
                                      strokeWidth: 1.5,
                                      strokeDasharray: '6 4',
                                  }
                                : DEFAULT_EDGE_OPTIONS.style,
                            data: { ...e.data, isDisabled },
                        }
                    })
                )
                return updatedNodes
            })
        },
        [setNodes, setEdges]
    )

    const handleDependenciesChange = useCallback(
        (journeystep: string, deps: string[]) => {
            setStepsPanelData((prev) =>
                prev.map((s) =>
                    s.journeystep === journeystep
                        ? {
                              ...s,
                              dependencies:
                                  deps.length > 0 ? deps.join(',') : null,
                          }
                        : s
                )
            )
        },
        []
    )

    // ── Save steps panel data ──────────────────────────────────────────────
    const [isSavingSteps, setIsSavingSteps] = useState(false)

    const handleSaveSteps = useCallback(async () => {
        setIsSavingSteps(true)
        try {
            const user = useAuthStore.getState().user
            const now = new Date().toISOString()
            await saveWorkflowStepMap({
                listuiworkflowstepmap: stepsPanelData.map((s) => ({
                    id: s.id,
                    templateid: s.templateid,
                    journeystep: s.journeystep,
                    sequencenumber: s.sequencenumber,
                    updatedby: user?.email ?? '',
                    updateddate: now,
                    companycode: s.companycode,
                    isapplicable: s.isapplicable,
                    description: s.description,
                    dependencies: s.dependencies,
                })),
            })
            refetch()
        } finally {
            setIsSavingSteps(false)
        }
    }, [stepsPanelData, refetch])

    // ── Expose save & reset to parent ──────────────────────────────────────
    useImperativeHandle(
        ref,
        () => ({
            reset: () => {
                refetch()
            },
            save: async () => {
                const user = useAuthStore.getState().user

                // 1. Save coordinates
                const coordinates: IWorkflowStepCoordinate[] = nodes.map(
                    (node) => ({
                        description: String(node.data?.label ?? ''),
                        journeystep: node.id,
                        coordinate: {
                            x: String(node.position?.x ?? 0),
                            y: String(node.position?.y ?? 0),
                        },
                    })
                )

                // 2. Save transitions (connections between nodes)
                const transitionItems: ISaveWorkflowTransitionItem[] =
                    edges.map((edge) => ({
                        transitionid: edge.id.startsWith('e') ? null : edge.id,
                        templateid: templateId,
                        journeystep: edge.source,
                        nextjourneystep: edge.target,
                        isdeleted: false,
                    }))

                await Promise.all([
                    saveWorkflowStepMapCoordinate({
                        templateid: templateId,
                        listuiworkflowstepmapcoordinate: coordinates,
                    }),
                    saveWorkflowTransition({
                        addedby: user?.email ?? '',
                        listuiworkflowtransition: transitionItems,
                        companycode,
                        param: {
                            listuiworkflowtransition: transitionItems,
                        },
                    }),
                ])
                refetch()
            },
        }),
        [refetch, nodes, edges, templateId, companycode]
    )

    // ── Map API response to nodes & edges ────────────────────────────────────
    const [workflowConditions, setWorkflowConditions] = useState<
        IWorkflowCondition[]
    >([])

    useEffect(() => {
        const response = workflowData?.data?.response
        if (!response) return

        const steps: IWorkflowStep[] = response.workflowstepmap ?? []
        const transitions: IWorkflowTransition[] =
            response.workflowsteptransitionmap ?? []
        const conditions: IWorkflowCondition[] =
            response.workflowconditionmaster ?? []

        setWorkflowConditions(conditions)
        setNodes(mapStepsToNodes(steps, conditions))
        setEdges(mapTransitionsToEdges(transitions, steps, conditions))

        // Fit view after data loads
        setTimeout(() => reactFlowRef.current?.fitView(), 100)
    }, [workflowData, setNodes, setEdges])

    // ── Condition modal ──────────────────────────────────────────────────────
    const [conditionModal, setConditionModal] =
        useState<IConditionModalContext | null>(null)

    const handleCloseModal = useCallback(() => {
        setConditionModal(null)
    }, [])

    // ── Selected edge popup ─────────────────────────────────────────────────
    const [selectedEdge, setSelectedEdge] = useState<{
        id: string
        label: string
        x: number
        y: number
    } | null>(null)

    const flowContainerRef = useRef<HTMLDivElement>(null)

    const handleEdgeClick = useCallback(
        (event: MouseEvent, edge: ConditionEdgeType) => {
            // Skip edge popup if the click was on the "Add Condition" button
            const target = event.target as HTMLElement
            if (target.closest('[data-action="add-condition"]')) return

            const sourceNode = nodes.find((n) => n.id === edge.source)
            const targetNode = nodes.find((n) => n.id === edge.target)
            const label = `${sourceNode?.data?.label ?? edge.source}-${targetNode?.data?.label ?? edge.target}`

            // Position popup relative to the flow container
            const rect = flowContainerRef.current?.getBoundingClientRect()
            const x = event.clientX - (rect?.left ?? 0)
            const y = event.clientY - (rect?.top ?? 0)
            setSelectedEdge({ id: edge.id, label, x, y })
        },
        [nodes]
    )

    const handleDeleteEdge = useCallback(() => {
        if (!selectedEdge) return
        setEdges((prev) => prev.filter((e) => e.id !== selectedEdge.id))
        setSelectedEdge(null)
    }, [selectedEdge, setEdges])

    const handleDismissEdge = useCallback(() => {
        setSelectedEdge(null)
    }, [])

    // ── Connect handler ──────────────────────────────────────────────────────
    const onConnect = useCallback(
        (params: {
            source: string
            target: string
            sourceHandle?: string | null
            targetHandle?: string | null
        }) => {
            const newEdge = {
                id: `e${params.source}-${params.target}`,
                source: params.source,
                target: params.target,
                sourceHandle: params.sourceHandle ?? undefined,
                targetHandle: params.targetHandle ?? undefined,
                ...DEFAULT_EDGE_OPTIONS,
            }
            setEdges((prev) => [...prev, newEdge])
        },
        [setEdges]
    )

    // ── Click delegation for "Add Conditions" buttons ────────────────────────
    const handlePaneClick = useCallback(
        (event: MouseEvent) => {
            const target = event.target as HTMLElement
            const button = target.closest('[data-action="add-condition"]')
            if (!button) return

            const edgeId = button.getAttribute('data-edge-id')
            if (edgeId) {
                const edge = edges.find((e) => e.id === edgeId)
                if (edge) {
                    const sourceNode = nodes.find((n) => n.id === edge.source)
                    const targetNode = nodes.find((n) => n.id === edge.target)
                    const existingConditions = workflowConditions.filter(
                        (c) =>
                            !c.isdeleted &&
                            c.conditiontype === 'TRANSITION' &&
                            c.referencecode === edgeId
                    )
                    setConditionModal({
                        type: 'edge',
                        id: edgeId,
                        label: `${sourceNode?.data?.label ?? edge.source} → ${targetNode?.data?.label ?? edge.target}`,
                        existingConditions,
                    })
                }
                return
            }

            const nodeEl = button.closest('.react-flow__node')
            if (nodeEl) {
                const nodeId = nodeEl.getAttribute('data-id')
                if (nodeId) {
                    const node = nodes.find((n) => n.id === nodeId)
                    if (node) {
                        const existingConditions = workflowConditions.filter(
                            (c) =>
                                !c.isdeleted &&
                                c.conditiontype === 'STEP' &&
                                c.referencecode === nodeId
                        )
                        setConditionModal({
                            type: 'node',
                            id: nodeId,
                            label: String(node.data?.label ?? nodeId),
                            existingConditions,
                        })
                    }
                }
            }
        },
        [nodes, edges, workflowConditions]
    )

    // ── Type maps ────────────────────────────────────────────────────────────
    const nodeTypes: NodeTypes = useMemo(() => ({ step: StepNode }), [])
    const edgeTypes: EdgeTypes = useMemo(
        () => ({ condition: ConditionEdge }),
        []
    )

    // ── Loading state ────────────────────────────────────────────────────────
    if (isLoading) {
        return (
            <div className="h-162.5 w-full rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-linear-to-br from-slate-50 via-white to-blue-50/30 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {t(
                            'config.template.sequencing.loadingWorkflow',
                            'Loading workflow...'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="flex gap-4 h-162.5 w-full">
            {/* Steps panel (left side) */}
            {showStepsPanel && (
                <div className="w-120 shrink-0 h-full">
                    <StepsPanel
                        steps={stepsPanelData}
                        onToggleApplicable={handleToggleApplicable}
                        onDependenciesChange={handleDependenciesChange}
                        onSave={handleSaveSteps}
                        isSaving={isSavingSteps}
                    />
                </div>
            )}

            {/* Flow canvas */}
            <div
                ref={flowContainerRef}
                role="presentation"
                className="sequencing-flow relative flex-1 h-full rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-linear-to-br from-slate-50 via-white to-blue-50/30 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 overflow-hidden shadow-sm"
                onClick={handlePaneClick}
                onKeyDown={undefined}
            >
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onConnect={onConnect}
                    onEdgeClick={handleEdgeClick}
                    onPaneClick={handleDismissEdge}
                    nodeTypes={nodeTypes}
                    edgeTypes={edgeTypes}
                    defaultEdgeOptions={DEFAULT_EDGE_OPTIONS}
                    connectionLineStyle={CONNECTION_LINE_STYLE}
                    fitView
                    fitViewOptions={{ padding: 0.25 }}
                    minZoom={0.2}
                    maxZoom={2.5}
                    proOptions={{ hideAttribution: true }}
                    onInit={(instance) => {
                        reactFlowRef.current = instance
                    }}
                >
                    <Controls showInteractive={false} position="bottom-left" />
                    <Background
                        variant={BackgroundVariant.Dots}
                        gap={24}
                        size={1}
                        color="#cbd5e1"
                        className="opacity-40"
                    />

                    {/* Top-right status panel */}
                    <Panel position="top-right">
                        <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm">
                                <Workflow className="w-3.5 h-3.5 text-primary-500" />
                                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                    {nodes.length}{' '}
                                    {t(
                                        'config.template.sequencing.steps',
                                        'steps'
                                    )}
                                </span>
                                <span className="text-slate-300 dark:text-slate-600">
                                    |
                                </span>
                                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                    {edges.length}{' '}
                                    {t(
                                        'config.template.sequencing.connections',
                                        'connections'
                                    )}
                                </span>
                            </div>
                            <IconButton
                                icon={<Maximize2 className="w-3.5 h-3.5" />}
                                onClick={() => reactFlowRef.current?.fitView()}
                                variant="ghost"
                                size="sm"
                                aria-label={t(
                                    'config.template.sequencing.fitToView',
                                    'Fit to view'
                                )}
                                className="w-8! h-8! bg-white/90! dark:bg-slate-800/90! backdrop-blur-sm! border! border-slate-200! dark:border-slate-700! rounded-lg! shadow-sm! hover:bg-primary-50! dark:hover:bg-slate-700!"
                            />
                        </div>
                    </Panel>
                </ReactFlow>

                {/* Selected edge popup — centered */}
                {selectedEdge && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
                        <div className="pointer-events-auto bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 px-5 py-4 w-72 animate-fade-in">
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 text-center">
                                {`${t('config.template.sequencing.selectedEdge', 'Selected Edge')}: ${selectedEdge.label}`}
                            </p>
                            <div className="flex items-center justify-center gap-3">
                                <Button
                                    variant="danger"
                                    size="sm"
                                    icon={<Trash2 className="w-4 h-4" />}
                                    onClick={handleDeleteEdge}
                                />
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={<X className="w-4 h-4" />}
                                    onClick={handleDismissEdge}
                                />
                            </div>
                        </div>
                    </div>
                )}

                <ConditionModal
                    isOpen={!!conditionModal}
                    onClose={handleCloseModal}
                    context={conditionModal}
                    companycode={companycode}
                    templateId={templateId}
                    refetch={refetch}
                />
            </div>
        </div>
    )
})
