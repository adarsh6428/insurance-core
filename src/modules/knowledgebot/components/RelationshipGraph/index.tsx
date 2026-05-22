/**
 * RelationshipGraph - Visual node graph for unit relationships
 * Orbital layout with curved bezier edges and animated connections
 */
import React, { useMemo, useCallback, useState, useRef, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Link2, ZoomIn, ZoomOut, RefreshCw, Move } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'

interface RelationshipNode {
    id: number
    title: string
    type?: string
    categoryCode?: string
    isCenter?: boolean
}

interface RelationshipEdge {
    source: number
    target: number
    relationshipType: string
    strength?: number
}

interface RelationshipGraphProps {
    centerNode: RelationshipNode
    relatedNodes: RelationshipNode[]
    edges: RelationshipEdge[]
    onNodeClick?: (node: RelationshipNode) => void
    isLoading?: boolean
    className?: string
}

// Relationship type visual config
const REL_CONFIG: Record<
    string,
    { color: string; darkColor: string; label: string; dash?: string }
> = {
    prerequisite: {
        color: '#f59e0b',
        darkColor: '#fbbf24',
        label: 'Prerequisite',
    },
    supersedes: { color: '#10b981', darkColor: '#34d399', label: 'Supersedes' },
    related: { color: '#6366f1', darkColor: '#818cf8', label: 'Related' },
    same_document: {
        color: '#14b8a6',
        darkColor: '#2dd4bf',
        label: 'Same Doc',
    },
    similar: {
        color: '#8b5cf6',
        darkColor: '#a78bfa',
        label: 'Similar',
        dash: '6,3',
    },
    sibling: { color: '#3b82f6', darkColor: '#60a5fa', label: 'Sibling' },
}

const NODE_STYLE: Record<
    string,
    { fill: string; stroke: string; iconColor: string }
> = {
    center: { fill: '#3b82f6', stroke: '#2563eb', iconColor: '#ffffff' },
    parent: { fill: '#fef3c7', stroke: '#f59e0b', iconColor: '#92400e' },
    child: { fill: '#d1fae5', stroke: '#10b981', iconColor: '#065f46' },
    sibling: { fill: '#e0f2fe', stroke: '#38bdf8', iconColor: '#0369a1' },
    related: { fill: '#f1f5f9', stroke: '#94a3b8', iconColor: '#475569' },
}

// Orbital layout - nodes in a circle with proper spacing
function calculateLayout(
    centerNode: RelationshipNode,
    relatedNodes: RelationshipNode[],
    width: number,
    height: number
): Map<number, { x: number; y: number }> {
    const positions = new Map<number, { x: number; y: number }>()
    const cx = width / 2
    const cy = height / 2

    positions.set(centerNode.id, { x: cx, y: cy })

    if (relatedNodes.length === 0) return positions

    // Dynamic radius - generous spacing to prevent label overlap
    const baseRadius = Math.min(width, height) * 0.38
    const radius =
        relatedNodes.length <= 3
            ? baseRadius
            : baseRadius * (1 + (relatedNodes.length - 3) * 0.06)
    const angleStep = (2 * Math.PI) / relatedNodes.length
    // Offset so first node is at top-right (visually balanced)
    const startAngle =
        -Math.PI / 2 + (relatedNodes.length === 2 ? Math.PI / 4 : 0)

    relatedNodes.forEach((node, i) => {
        const angle = startAngle + i * angleStep
        positions.set(node.id, {
            x: cx + radius * Math.cos(angle),
            y: cy + radius * Math.sin(angle),
        })
    })

    return positions
}

// Curved bezier path between two points through center offset
function getCurvedPath(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    curvature: number = 0.2
): string {
    const mx = (x1 + x2) / 2
    const my = (y1 + y2) / 2
    const dx = x2 - x1
    const dy = y2 - y1
    // Perpendicular offset for curve
    const cx = mx - dy * curvature
    const cy = my + dx * curvature
    return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`
}

// Graph Canvas
const GraphCanvas: React.FC<{
    centerNode: RelationshipNode
    relatedNodes: RelationshipNode[]
    edges: RelationshipEdge[]
    onNodeClick?: (node: RelationshipNode) => void
    zoom: number
    pan: { x: number; y: number }
    onPanChange?: (pan: { x: number; y: number }) => void
}> = ({
    centerNode,
    relatedNodes,
    edges,
    onNodeClick,
    zoom,
    pan,
    onPanChange,
}) => {
    const [hoveredNode, setHoveredNode] = useState<number | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
    const containerRef = useRef<SVGSVGElement>(null)
    const [dimensions, setDimensions] = useState({ width: 600, height: 420 })

    const handleMouseDown = useCallback(
        (e: React.MouseEvent) => {
            if (e.button === 0) {
                setIsDragging(true)
                setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y })
            }
        },
        [pan]
    )

    const handleMouseMove = useCallback(
        (e: React.MouseEvent) => {
            if (isDragging && onPanChange) {
                onPanChange({
                    x: e.clientX - dragStart.x,
                    y: e.clientY - dragStart.y,
                })
            }
        },
        [isDragging, dragStart, onPanChange]
    )

    const handleMouseUp = useCallback(() => setIsDragging(false), [])
    const handleMouseLeave = useCallback(() => setIsDragging(false), [])

    useEffect(() => {
        const updateDimensions = () => {
            if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect()
                if (rect.width > 0 && rect.height > 0) {
                    setDimensions({ width: rect.width, height: rect.height })
                }
            }
        }
        updateDimensions()
        window.addEventListener('resize', updateDimensions)
        return () => window.removeEventListener('resize', updateDimensions)
    }, [])

    const positions = useMemo(
        () =>
            calculateLayout(
                centerNode,
                relatedNodes,
                dimensions.width,
                dimensions.height
            ),
        [centerNode, relatedNodes, dimensions]
    )

    const allNodes = useMemo(
        () => [{ ...centerNode, isCenter: true }, ...relatedNodes],
        [centerNode, relatedNodes]
    )

    const renderEdge = (edge: RelationshipEdge, index: number) => {
        const sourcePos = positions.get(edge.source)
        const targetPos = positions.get(edge.target)
        if (!sourcePos || !targetPos) return null

        const isHighlighted =
            hoveredNode === edge.source || hoveredNode === edge.target
        const config = REL_CONFIG[edge.relationshipType] || REL_CONFIG.related
        const curvature = index % 2 === 0 ? 0.15 : -0.1 // Alternate curves for visual interest
        const path = getCurvedPath(
            sourcePos.x,
            sourcePos.y,
            targetPos.x,
            targetPos.y,
            curvature
        )

        return (
            <g
                key={`edge-${index}`}
                className="transition-opacity duration-200"
                style={{ opacity: hoveredNode && !isHighlighted ? 0.25 : 1 }}
            >
                {/* Edge glow on hover */}
                {isHighlighted && (
                    <path
                        d={path}
                        fill="none"
                        stroke={config.color}
                        strokeWidth={6}
                        strokeLinecap="round"
                        opacity={0.15}
                    />
                )}
                {/* Edge line */}
                <path
                    d={path}
                    fill="none"
                    stroke={config.color}
                    strokeWidth={isHighlighted ? 2.5 : 1.5}
                    strokeLinecap="round"
                    strokeDasharray={config.dash}
                    className="transition-all duration-200"
                />
                {/* Animated particle on edge */}
                {isHighlighted && (
                    <circle r="3" fill={config.color} opacity={0.8}>
                        <animateMotion
                            dur="2s"
                            repeatCount="indefinite"
                            path={path}
                        />
                    </circle>
                )}
            </g>
        )
    }

    const renderNode = (node: RelationshipNode) => {
        const pos = positions.get(node.id)
        if (!pos) return null

        const style = node.isCenter
            ? NODE_STYLE.center
            : NODE_STYLE[node.type || 'related'] || NODE_STYLE.related
        const r = node.isCenter ? 30 : 24
        const isHovered = hoveredNode === node.id
        const dimmed =
            hoveredNode !== null && !isHovered && hoveredNode !== node.id

        return (
            <g
                key={`node-${node.id}`}
                className="cursor-pointer"
                style={{
                    opacity: dimmed && !node.isCenter ? 0.4 : 1,
                    transition: 'opacity 0.2s ease, transform 0.2s ease',
                }}
                onClick={() => onNodeClick?.(node)}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
            >
                {/* Hover ring */}
                {isHovered && (
                    <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={r + 6}
                        fill="none"
                        stroke={style.stroke}
                        strokeWidth={1.5}
                        opacity={0.3}
                    >
                        <animate
                            attributeName="r"
                            values={`${r + 5};${r + 8};${r + 5}`}
                            dur="2s"
                            repeatCount="indefinite"
                        />
                        <animate
                            attributeName="opacity"
                            values="0.3;0.15;0.3"
                            dur="2s"
                            repeatCount="indefinite"
                        />
                    </circle>
                )}

                {/* Center node pulse ring */}
                {node.isCenter && (
                    <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={r + 4}
                        fill="none"
                        stroke={style.stroke}
                        strokeWidth={1}
                        opacity={0.2}
                    >
                        <animate
                            attributeName="r"
                            values={`${r + 3};${r + 10};${r + 3}`}
                            dur="3s"
                            repeatCount="indefinite"
                        />
                        <animate
                            attributeName="opacity"
                            values="0.2;0;0.2"
                            dur="3s"
                            repeatCount="indefinite"
                        />
                    </circle>
                )}

                {/* Node shadow */}
                <circle
                    cx={pos.x}
                    cy={pos.y + 2}
                    r={r}
                    fill="black"
                    opacity={0.06}
                />

                {/* Node circle */}
                <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={r}
                    fill={style.fill}
                    stroke={style.stroke}
                    strokeWidth={isHovered ? 2.5 : node.isCenter ? 2 : 1.5}
                />

                {/* Node icon - native SVG for crisp rendering */}
                {node.isCenter ? (
                    // FileText icon (lucide) - drawn as native SVG path
                    <g
                        transform={`translate(${pos.x - 8}, ${pos.y - 8})`}
                        className="pointer-events-none"
                    >
                        <path
                            d="M14 2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z"
                            fill="none"
                            stroke={style.iconColor}
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            transform="scale(0.95)"
                        />
                        <line
                            x1="6"
                            y1="9"
                            x2="10"
                            y2="9"
                            stroke={style.iconColor}
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            transform="scale(0.95)"
                        />
                        <line
                            x1="6"
                            y1="13"
                            x2="10"
                            y2="13"
                            stroke={style.iconColor}
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            transform="scale(0.95)"
                        />
                        <polyline
                            points="10 2 10 6 14 6"
                            fill="none"
                            stroke={style.iconColor}
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            transform="scale(0.95)"
                        />
                    </g>
                ) : (
                    // Link icon for related nodes - native SVG
                    <g
                        transform={`translate(${pos.x - 7}, ${pos.y - 7})`}
                        className="pointer-events-none"
                    >
                        <path
                            d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"
                            fill="none"
                            stroke={style.iconColor}
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            transform="scale(0.58)"
                        />
                        <path
                            d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
                            fill="none"
                            stroke={style.iconColor}
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            transform="scale(0.58)"
                        />
                    </g>
                )}

                {/* Node label with background for readability */}
                <foreignObject
                    x={Math.round(pos.x - 80)}
                    y={Math.round(pos.y + r + 4)}
                    width={160}
                    height={40}
                    className="pointer-events-none"
                    style={{ overflow: 'visible' }}
                >
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <div
                            style={{
                                fontSize: '11px',
                                lineHeight: '14px',
                                fontWeight: 500,
                                textAlign: 'center',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                backgroundColor: 'rgba(255,255,255,0.92)',
                                maxWidth: '155px',
                                wordBreak: 'break-word',
                            }}
                            className="text-slate-700 dark:text-slate-200 dark:bg-slate-800/90!"
                        >
                            {node.title.length > 40
                                ? `${node.title.substring(0, 38)}...`
                                : node.title}
                        </div>
                    </div>
                </foreignObject>
            </g>
        )
    }

    return (
        <svg
            ref={containerRef}
            className={`w-full h-full ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            viewBox={`${-pan.x / zoom} ${-pan.y / zoom} ${dimensions.width / zoom} ${dimensions.height / zoom}`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
        >
            <defs>
                {/* Subtle grid pattern for background */}
                <pattern
                    id="grid-dots"
                    x="0"
                    y="0"
                    width="24"
                    height="24"
                    patternUnits="userSpaceOnUse"
                >
                    <circle
                        cx="12"
                        cy="12"
                        r="0.5"
                        fill="currentColor"
                        className="text-slate-200 dark:text-slate-700"
                    />
                </pattern>
            </defs>

            {/* Background grid */}
            <rect width="100%" height="100%" fill="url(#grid-dots)" />

            {/* Edges */}
            <g>{edges.map((edge, i) => renderEdge(edge, i))}</g>

            {/* Nodes (on top of edges) */}
            <g>{allNodes.map((node) => renderNode(node))}</g>
        </svg>
    )
}

// Legend item
const LegendItem: React.FC<{
    color: string
    label: string
    dashed?: boolean
    isCurrent?: boolean
}> = ({ color, label, dashed, isCurrent }) => (
    <div className="flex items-center gap-1.5">
        {isCurrent ? (
            <div
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: color }}
            />
        ) : dashed ? (
            <div
                className="w-4 h-0"
                style={{ borderTop: `2px dashed ${color}` }}
            />
        ) : (
            <div
                className="w-4 h-0"
                style={{ borderTop: `2px solid ${color}` }}
            />
        )}
        <span className="text-2xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {label}
        </span>
    </div>
)

export const RelationshipGraph: React.FC<RelationshipGraphProps> = ({
    centerNode,
    relatedNodes,
    edges,
    onNodeClick,
    isLoading = false,
    className = '',
}) => {
    const { t } = useTranslation()
    const [zoom, setZoom] = useState(1)
    const [pan, setPan] = useState({ x: 0, y: 0 })

    const handleZoomIn = useCallback(
        () => setZoom((prev) => Math.min(prev * 1.2, 3)),
        []
    )
    const handleZoomOut = useCallback(
        () => setZoom((prev) => Math.max(prev / 1.2, 0.5)),
        []
    )
    const handleReset = useCallback(() => {
        setZoom(1)
        setPan({ x: 0, y: 0 })
    }, [])

    // Collect unique relationship types used
    const activeTypes = useMemo(() => {
        const types = new Set(edges.map((e) => e.relationshipType))
        return Array.from(types)
    }, [edges])

    if (isLoading) {
        return (
            <div
                className={`bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 ${className}`}
            >
                <div className="p-4 border-b border-slate-100 dark:border-slate-700/50">
                    <div className="h-5 w-40 bg-slate-100 dark:bg-slate-700 rounded-lg animate-pulse" />
                </div>
                <div className="h-80 flex items-center justify-center">
                    <div className="animate-pulse flex flex-col items-center gap-3">
                        <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-700" />
                        <div className="w-24 h-3 bg-slate-100 dark:bg-slate-700 rounded" />
                    </div>
                </div>
            </div>
        )
    }

    if (relatedNodes.length === 0) {
        return (
            <div
                className={`bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 ${className}`}
            >
                <div className="p-4 border-b border-slate-100 dark:border-slate-700/50">
                    <div className="flex items-center gap-2">
                        <Link2 className="w-4 h-4 text-blue-500" />
                        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {t('knowledgehub.graph.title', 'Relationships')}
                        </h3>
                    </div>
                </div>
                <div className="h-48 flex flex-col items-center justify-center text-center p-4">
                    <div className="w-12 h-12 rounded-full bg-slate-50 dark:bg-slate-700/50 flex items-center justify-center mb-3">
                        <Link2 className="w-5 h-5 text-slate-300 dark:text-slate-500" />
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'knowledgehub.graph.noRelationships',
                            'No relationships found'
                        )}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                        {t(
                            'knowledgehub.graph.noRelationshipsHint',
                            'This unit has no connected units yet'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div
            className={`bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 overflow-hidden shadow-xs ${className}`}
        >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700/50">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
                        <Link2 className="w-3.5 h-3.5 text-blue-500" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {t('knowledgehub.graph.title', 'Relationships')}
                    </h3>
                    <span className="text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-700/50 px-1.5 py-0.5 rounded-md font-medium">
                        {relatedNodes.length}
                    </span>
                </div>

                <div className="flex items-center gap-0.5">
                    <Tooltip content={t('common.zoomIn', 'Zoom in')}>
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={handleZoomIn}
                            aria-label={t(
                                'ui.relationshipGraph.zoomIn',
                                'Zoom in'
                            )}
                            icon={<ZoomIn className="w-3.5 h-3.5" />}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        />
                    </Tooltip>
                    <Tooltip content={t('common.zoomOut', 'Zoom out')}>
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={handleZoomOut}
                            aria-label={t(
                                'ui.relationshipGraph.zoomOut',
                                'Zoom out'
                            )}
                            icon={<ZoomOut className="w-3.5 h-3.5" />}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        />
                    </Tooltip>
                    <Tooltip content={t('common.reset', 'Reset view')}>
                        <Button
                            variant="ghost"
                            size="xs"
                            onClick={handleReset}
                            aria-label={t(
                                'ui.relationshipGraph.resetView',
                                'Reset view'
                            )}
                            icon={<RefreshCw className="w-3.5 h-3.5" />}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        />
                    </Tooltip>
                </div>
            </div>

            {/* Graph Canvas - taller for better spread */}
            <div className="h-96 bg-slate-50/30 dark:bg-slate-900/20 relative">
                <GraphCanvas
                    centerNode={centerNode}
                    relatedNodes={relatedNodes}
                    edges={edges}
                    onNodeClick={onNodeClick}
                    zoom={zoom}
                    pan={pan}
                    onPanChange={setPan}
                />
                {/* Zoom badge */}
                <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-white/90 dark:bg-slate-800/90 border border-slate-200/60 dark:border-slate-700/60 shadow-xs">
                    <span className="text-2xs font-mono text-slate-500 dark:text-slate-400">
                        {Math.round(zoom * 100)}%
                    </span>
                </div>
                {/* Pan hint */}
                <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-white/90 dark:bg-slate-800/90 border border-slate-200/60 dark:border-slate-700/60 shadow-xs flex items-center gap-1">
                    <Move className="w-2.5 h-2.5 text-slate-400" />
                    <span className="text-2xs text-slate-400 dark:text-slate-500">
                        Drag to pan
                    </span>
                </div>
            </div>

            {/* Dynamic Legend - only show types that are actually in use */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-4 py-2.5 border-t border-slate-100 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/50">
                <LegendItem
                    color="#3b82f6"
                    label={t('knowledgehub.graph.current', 'Current')}
                    isCurrent
                />
                {activeTypes.map((type) => {
                    const config = REL_CONFIG[type] || REL_CONFIG.related
                    return (
                        <LegendItem
                            key={type}
                            color={config.color}
                            label={config.label}
                            dashed={!!config.dash}
                        />
                    )
                })}
            </div>
        </div>
    )
}

export default RelationshipGraph
