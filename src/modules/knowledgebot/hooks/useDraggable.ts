import {
    useState,
    useRef,
    useEffect,
    useCallback,
    useMemo,
    type CSSProperties,
} from 'react'

const STORAGE_KEY = 'knowledgebot-widget-position'
const DRAG_THRESHOLD = 5
const SNAP_DURATION = 150
const MARGIN = 8
const DEFAULT_X = 24
const DEFAULT_Y = 24
const MOBILE_BREAKPOINT = 768
const FAB_SIZE_REM = 4.5 // ~72px for FAB + gap
const PANEL_MARGIN = 16 // px margin from viewport edge

interface Position {
    x: number
    y: number
}

function clampPosition(
    pos: Position,
    elWidth: number,
    elHeight: number
): Position {
    const maxX = window.innerWidth - elWidth - MARGIN
    const maxY = window.innerHeight - elHeight - MARGIN
    return {
        x: Math.min(Math.max(MARGIN, pos.x), Math.max(MARGIN, maxX)),
        y: Math.min(Math.max(MARGIN, pos.y), Math.max(MARGIN, maxY)),
    }
}

function loadPosition(): Position | null {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number')
            return parsed
    } catch {
        /* ignore */
    }
    return null
}

function savePosition(pos: Position) {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pos))
    } catch {
        /* ignore */
    }
}

function isMobile() {
    return window.innerWidth < MOBILE_BREAKPOINT
}

export function useDraggable(elRef: React.RefObject<HTMLElement | null>) {
    const [position, setPosition] = useState<Position>(
        () => loadPosition() ?? { x: DEFAULT_X, y: DEFAULT_Y }
    )
    const [isDragging, setIsDragging] = useState(false)
    const wasDraggedRef = useRef(false)

    const dragState = useRef<{
        startPointerX: number
        startPointerY: number
        startX: number
        startY: number
        totalMovement: number
        dragging: boolean
    } | null>(null)

    // Validate saved position on mount + handle resize
    useEffect(() => {
        const reClamp = () => {
            if (!elRef.current || isMobile()) return
            const rect = elRef.current.getBoundingClientRect()
            setPosition((prev) => clampPosition(prev, rect.width, rect.height))
        }
        reClamp()
        window.addEventListener('resize', reClamp)
        return () => window.removeEventListener('resize', reClamp)
    }, [elRef])

    const onPointerDown = useCallback(
        (e: React.PointerEvent) => {
            if (isMobile() || e.button !== 0) return
            const el = elRef.current
            if (!el) return

            wasDraggedRef.current = false

            dragState.current = {
                startPointerX: e.clientX,
                startPointerY: e.clientY,
                startX: position.x,
                startY: position.y,
                totalMovement: 0,
                dragging: false,
            }

            const pointerId = e.pointerId

            const onMove = (ev: PointerEvent) => {
                const ds = dragState.current
                if (!ds) return

                const dx = ev.clientX - ds.startPointerX
                const dy = ev.clientY - ds.startPointerY
                ds.totalMovement +=
                    Math.abs(ev.movementX) + Math.abs(ev.movementY)

                if (!ds.dragging && ds.totalMovement >= DRAG_THRESHOLD) {
                    ds.dragging = true
                    el.setPointerCapture(pointerId)
                    setIsDragging(true)
                }

                if (ds.dragging) {
                    const rect = el.getBoundingClientRect()
                    const newPos = clampPosition(
                        { x: ds.startX - dx, y: ds.startY - dy },
                        rect.width,
                        rect.height
                    )
                    el.style.right = `${newPos.x}px`
                    el.style.bottom = `${newPos.y}px`
                    el.style.transition = 'none'
                }
            }

            const onUp = (ev: PointerEvent) => {
                el.removeEventListener('pointermove', onMove)
                el.removeEventListener('pointerup', onUp)

                const ds = dragState.current
                dragState.current = null

                if (ds?.dragging) {
                    try {
                        el.releasePointerCapture(ev.pointerId)
                    } catch {
                        /* already released */
                    }
                }

                if (!ds?.dragging) {
                    setIsDragging(false)
                    return
                }

                wasDraggedRef.current = true

                const rect = el.getBoundingClientRect()
                const distRight = window.innerWidth - rect.right
                const distLeft = rect.left
                const distBottom = window.innerHeight - rect.bottom
                const distTop = rect.top

                // Snap to nearest of all 4 edges
                const minDist = Math.min(
                    distRight,
                    distLeft,
                    distBottom,
                    distTop
                )
                const nearestHorizEdge =
                    distRight <= distLeft
                        ? DEFAULT_X
                        : window.innerWidth - rect.width - DEFAULT_X

                let snapX: number, snapY: number
                if (minDist === distRight) {
                    snapX = DEFAULT_X
                    snapY = window.innerHeight - rect.bottom
                } else if (minDist === distLeft) {
                    snapX = window.innerWidth - rect.width - DEFAULT_X
                    snapY = window.innerHeight - rect.bottom
                } else if (minDist === distBottom) {
                    snapX = nearestHorizEdge
                    snapY = DEFAULT_Y
                } else {
                    snapX = nearestHorizEdge
                    snapY = window.innerHeight - rect.height - DEFAULT_X
                }

                const snapped = clampPosition(
                    { x: snapX, y: snapY },
                    rect.width,
                    rect.height
                )

                el.style.transition = `right ${SNAP_DURATION}ms ease-out, bottom ${SNAP_DURATION}ms ease-out`
                el.style.right = `${snapped.x}px`
                el.style.bottom = `${snapped.y}px`

                setTimeout(() => {
                    if (el) el.style.transition = ''
                    setPosition(snapped)
                    savePosition(snapped)
                    setIsDragging(false)
                }, SNAP_DURATION)
            }

            el.addEventListener('pointermove', onMove)
            el.addEventListener('pointerup', onUp)
        },
        [elRef, position]
    )

    const resetPosition = useCallback(() => {
        const def = { x: DEFAULT_X, y: DEFAULT_Y }
        setPosition(def)
        savePosition(def)
        const el = elRef.current
        if (el) {
            el.style.transition = `right ${SNAP_DURATION}ms ease-out, bottom ${SNAP_DURATION}ms ease-out`
            el.style.right = `${def.x}px`
            el.style.bottom = `${def.y}px`
            setTimeout(() => {
                if (el) el.style.transition = ''
            }, SNAP_DURATION)
        }
    }, [elRef])

    const mobile = typeof window !== 'undefined' && isMobile()

    const style: CSSProperties = mobile
        ? { position: 'fixed', right: DEFAULT_X, bottom: DEFAULT_Y }
        : { position: 'fixed', right: position.x, bottom: position.y }

    // Panel anchor classes based on position
    const panelAnchor = (() => {
        if (mobile)
            return {
                h: 'right-0',
                v: 'bottom-[4.5rem]',
                origin: 'origin-bottom-right',
            }
        const vpW = typeof window !== 'undefined' ? window.innerWidth : 1920
        const vpH = typeof window !== 'undefined' ? window.innerHeight : 1080
        const rightSide = position.x < vpW / 2
        const bottomSide = position.y < vpH / 2
        return {
            h: rightSide ? 'right-0' : 'left-0',
            v: bottomSide ? 'bottom-[4.5rem]' : 'top-[4.5rem]',
            origin: `origin-${bottomSide ? 'bottom' : 'top'}-${rightSide ? 'right' : 'left'}`,
        }
    })()

    // Compute max panel height based on available space
    const panelMaxHeight = useMemo(() => {
        if (mobile) return undefined
        const vpH = typeof window !== 'undefined' ? window.innerHeight : 1080
        const fabPx = FAB_SIZE_REM * 16
        const bottomSide = position.y < vpH / 2
        // If panel opens above: available = viewport - bottom - fab - margins
        // If panel opens below: available = (viewport - (viewport - bottom)) - fab - margins = bottom - fab - margins
        const available = bottomSide
            ? vpH - position.y - fabPx - PANEL_MARGIN // panel opens upward
            : position.y - fabPx - PANEL_MARGIN // panel opens downward
        return Math.max(300, Math.floor(available))
    }, [position.y, mobile])

    return {
        dragHandlers: { onPointerDown },
        style,
        wasDraggedRef,
        isDragging,
        resetPosition,
        panelAnchor,
        panelMaxHeight,
    }
}
