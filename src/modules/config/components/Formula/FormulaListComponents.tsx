import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core'
import {
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
    sortableKeyboardCoordinates,
    arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { clsx } from 'clsx'
import { Plus, Minus, Settings2, GripVertical, Save } from 'lucide-react'
import React, {
    useCallback,
    useMemo,
    useState,
    useRef,
    useEffect,
    type MutableRefObject,
} from 'react'
import { createPortal } from 'react-dom'

import { Tooltip } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { CountBadge } from '@/components/ui/Badge'
import { IconButton, Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Select } from '@/components/ui/form-inputs/Select'
import { Switch } from '@/components/ui/form-inputs/Switch'
import type {
    IVariesOnItem,
    IVariesOnEditorProps,
    IVariesOnPopoverProps,
    IDirectionToggleProps,
    IVariesOnRowContentProps,
    ISortableRowProps,
} from '@/modules/config/types'

export type {
    IVariesOnItem,
    IVariesOnEditorProps,
    IVariesOnPopoverProps,
} from '@/modules/config/types'

// ============================================================================
// Direction segmented control (reusable)
// ============================================================================

const DIRECTIONS = ['Straight', 'Reverse'] as const

const DirectionToggle: React.FC<IDirectionToggleProps> = React.memo(
    ({ value, onChange, disabled }) => (
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-600 overflow-hidden">
            {DIRECTIONS.map((dir) => {
                const isActive = value === dir
                return (
                    <Button
                        key={dir}
                        variant="ghost"
                        size="xs"
                        disabled={disabled}
                        onClick={() => onChange(dir)}
                        className={clsx(
                            '!rounded-none !px-2.5 !py-1 !text-[10px] !font-semibold',
                            isActive
                                ? '!bg-primary-600 dark:!bg-primary-500 !text-white'
                                : '!bg-white dark:!bg-slate-800 !text-slate-500 dark:!text-slate-400 hover:!bg-slate-50 dark:hover:!bg-slate-700'
                        )}
                    >
                        {dir}
                    </Button>
                )
            })}
        </div>
    )
)

DirectionToggle.displayName = 'DirectionToggle'

// ============================================================================
// Row content (shared between sortable and static rows)
// ============================================================================

const VariesOnRowContent: React.FC<IVariesOnRowContentProps> = React.memo(
    ({
        item,
        index,
        keywordOptions,
        onUpdate,
        onAdd,
        onRemove,
        canRemove,
        readOnly,
        showDirection,
        showZeroise,
        keywordPlaceholder,
        draggable,
        dragHandleProps,
        isDragging,
    }) => {
        const { t } = useTranslation()
        const handleKeywordChange = useCallback(
            (
                val: string | number | boolean | (string | number | boolean)[]
            ) => {
                onUpdate(index, { ...item, keyword: String(val) })
            },
            [index, item, onUpdate]
        )

        const handleDirectionChange = useCallback(
            (dir: 'Straight' | 'Reverse') => {
                onUpdate(index, { ...item, direction: dir })
            },
            [index, item, onUpdate]
        )

        const handleZeroiseChange = useCallback(
            (checked: boolean) => {
                onUpdate(index, { ...item, zeroise: checked })
            },
            [index, item, onUpdate]
        )

        return (
            <div
                className={clsx(
                    'flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors',
                    'bg-white dark:bg-slate-800/60',
                    'border-slate-200 dark:border-slate-700',
                    isDragging
                        ? 'border-primary-300 dark:border-primary-600 shadow-lg bg-primary-50/50 dark:bg-primary-900/20'
                        : 'hover:border-slate-300 dark:hover:border-slate-600'
                )}
            >
                {/* Drag handle or row number */}
                {draggable && !readOnly ? (
                    <IconButton
                        variant="ghost"
                        size="xs"
                        icon={<GripVertical className="w-3.5 h-3.5" />}
                        aria-label={t(
                            'config.formula.dragToReorder',
                            'Drag to reorder'
                        )}
                        className={clsx(
                            '!w-6 !h-6 !rounded-md !text-slate-400 shrink-0',
                            '!cursor-grab active:!cursor-grabbing hover:!bg-slate-100 hover:!text-slate-600',
                            'dark:hover:!bg-slate-700 dark:hover:!text-slate-300'
                        )}
                        {...dragHandleProps}
                    />
                ) : (
                    <span className="text-[10px] font-bold text-slate-300 dark:text-slate-600 w-4 text-center shrink-0">
                        {index + 1}
                    </span>
                )}

                {/* Keyword select */}
                <div className="flex-1 min-w-0">
                    <Select
                        value={item.keyword}
                        onChange={handleKeywordChange}
                        options={keywordOptions}
                        placeholder={keywordPlaceholder}
                        size="sm"
                        disabled={readOnly}
                        searchable
                    />
                </div>

                {/* Direction toggle */}
                {showDirection ? (
                    <DirectionToggle
                        value={item.direction}
                        onChange={handleDirectionChange}
                        disabled={readOnly}
                    />
                ) : null}

                {/* Zeroise switch */}
                {showZeroise ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                        <Switch
                            checked={item.zeroise}
                            onChange={handleZeroiseChange}
                            size="sm"
                            disabled={readOnly}
                        />
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium select-none">
                            {t('config.formula.zeroise', 'Zeroise')}
                        </span>
                    </div>
                ) : null}

                {/* Add / Remove actions */}
                {!readOnly ? (
                    <div className="flex items-center gap-0.5 shrink-0">
                        <Tooltip
                            content={t('config.formula.addRow', 'Add row')}
                        >
                            <IconButton
                                variant="ghost"
                                size="xs"
                                aria-label={t(
                                    'config.formula.addRow',
                                    'Add row'
                                )}
                                icon={<Plus />}
                                onClick={onAdd}
                                className="!text-slate-400 hover:!text-primary-600 hover:!bg-primary-50 dark:!text-slate-500 dark:hover:!text-primary-400 dark:hover:!bg-primary-900/20"
                            />
                        </Tooltip>
                        <Tooltip
                            content={
                                canRemove
                                    ? t(
                                          'config.formula.removeRow',
                                          'Remove row'
                                      )
                                    : t(
                                          'config.formula.atLeastOneRow',
                                          'At least one row required'
                                      )
                            }
                        >
                            <IconButton
                                variant="ghost"
                                size="xs"
                                aria-label={t(
                                    'config.formula.removeRow',
                                    'Remove row'
                                )}
                                icon={<Minus />}
                                onClick={() => canRemove && onRemove(index)}
                                disabled={!canRemove}
                                className={clsx(
                                    canRemove
                                        ? '!text-slate-400 hover:!text-red-500 hover:!bg-red-50 dark:!text-slate-500 dark:hover:!text-red-400 dark:hover:!bg-red-900/20'
                                        : '!text-slate-200 dark:!text-slate-700'
                                )}
                            />
                        </Tooltip>
                    </div>
                ) : null}
            </div>
        )
    }
)

VariesOnRowContent.displayName = 'VariesOnRowContent'

// ============================================================================
// Sortable row wrapper (used when draggable=true)
// ============================================================================

const SortableRow: React.FC<ISortableRowProps> = React.memo(
    ({
        id,
        item,
        index,
        keywordOptions,
        onUpdate,
        onAdd,
        onRemove,
        canRemove,
        readOnly,
        showDirection,
        showZeroise,
        keywordPlaceholder,
    }) => {
        const {
            attributes,
            listeners,
            setNodeRef,
            transform,
            transition,
            isDragging,
        } = useSortable({ id, disabled: readOnly })

        const style: React.CSSProperties = useMemo(
            () => ({
                transform: CSS.Transform.toString(transform),
                transition,
                opacity: isDragging ? 0.5 : 1,
                zIndex: isDragging ? 50 : ('auto' as const),
                position: 'relative' as const,
            }),
            [transform, transition, isDragging]
        )

        return (
            <div ref={setNodeRef} style={style}>
                <VariesOnRowContent
                    item={item}
                    index={index}
                    keywordOptions={keywordOptions}
                    onUpdate={onUpdate}
                    onAdd={onAdd}
                    onRemove={onRemove}
                    canRemove={canRemove}
                    readOnly={readOnly}
                    showDirection={showDirection}
                    showZeroise={showZeroise}
                    keywordPlaceholder={keywordPlaceholder}
                    draggable
                    dragHandleProps={{ ...attributes, ...listeners }}
                    isDragging={isDragging}
                />
            </div>
        )
    }
)

SortableRow.displayName = 'SortableRow'

// ============================================================================
// Stable ID helpers for drag-and-drop
// ============================================================================

let globalIdCounter = 0

function generateRowId(): string {
    return `varies-${++globalIdCounter}`
}

function ensureStableIds(
    idsRef: MutableRefObject<string[]>,
    rowCount: number
): string[] {
    // Add new IDs for any new rows
    while (idsRef.current.length < rowCount) {
        idsRef.current.push(generateRowId())
    }
    // Trim if externally reduced (e.g. parent reset)
    if (idsRef.current.length > rowCount) {
        idsRef.current = idsRef.current.slice(0, rowCount)
    }
    return idsRef.current
}

// ============================================================================
// VariesOnEditor
// ============================================================================

const DEFAULT_ROW: IVariesOnItem = {
    keyword: '',
    direction: 'Straight',
    zeroise: false,
}

export const VariesOnEditor: React.FC<IVariesOnEditorProps> = React.memo(
    ({
        label,
        items,
        onChange,
        keywordOptions,
        readOnly,
        showDirection = true,
        showZeroise = true,
        keywordPlaceholder = 'Select keyword',
        draggable = false,
    }) => {
        const { t } = useTranslation()
        const rows = items.length > 0 ? items : [DEFAULT_ROW]
        const filledCount = rows.filter((r) => r.keyword).length

        // Stable unique IDs that persist across renders and follow items during reorder
        const rowIdsRef = useRef<string[]>([])
        const rowIds = ensureStableIds(rowIdsRef, rows.length)

        const sensors = useSensors(
            useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
            useSensor(KeyboardSensor, {
                coordinateGetter: sortableKeyboardCoordinates,
            })
        )

        const handleDragEnd = useCallback(
            (event: DragEndEvent) => {
                const { active, over } = event
                if (!over || active.id === over.id) return
                const oldIndex = rowIdsRef.current.indexOf(String(active.id))
                const newIndex = rowIdsRef.current.indexOf(String(over.id))
                if (oldIndex === -1 || newIndex === -1) return
                // Reorder both the stable IDs and the items together
                rowIdsRef.current = arrayMove(
                    [...rowIdsRef.current],
                    oldIndex,
                    newIndex
                )
                onChange(arrayMove([...rows], oldIndex, newIndex))
            },
            [rows, onChange]
        )

        const handleUpdate = useCallback(
            (index: number, updated: IVariesOnItem) => {
                const next = [...rows]
                next[index] = updated
                onChange(next)
            },
            [rows, onChange]
        )

        const handleRemove = useCallback(
            (index: number) => {
                // Remove the stable ID at the same index
                rowIdsRef.current = rowIdsRef.current.filter(
                    (_, i) => i !== index
                )
                const next = rows.filter((_, i) => i !== index)
                if (next.length === 0) {
                    // Reset IDs when falling back to default row
                    rowIdsRef.current = [generateRowId()]
                    onChange([{ ...DEFAULT_ROW }])
                } else {
                    onChange(next)
                }
            },
            [rows, onChange]
        )

        const handleAdd = useCallback(() => {
            // Push a new stable ID for the new row
            rowIdsRef.current.push(generateRowId())
            onChange([...rows, { ...DEFAULT_ROW }])
        }, [rows, onChange])

        if (readOnly && items.length === 0) return null

        const isDraggableEnabled = draggable && !readOnly && rows.length > 1

        const rowList = rows.map((item, index) =>
            isDraggableEnabled ? (
                <SortableRow
                    key={rowIds[index]}
                    id={rowIds[index]}
                    item={item}
                    index={index}
                    keywordOptions={keywordOptions}
                    onUpdate={handleUpdate}
                    onAdd={handleAdd}
                    onRemove={handleRemove}
                    canRemove={rows.length > 1}
                    readOnly={readOnly}
                    showDirection={showDirection}
                    showZeroise={showZeroise}
                    keywordPlaceholder={keywordPlaceholder}
                />
            ) : (
                <VariesOnRowContent
                    key={`varies-static-${index}`}
                    item={item}
                    index={index}
                    keywordOptions={keywordOptions}
                    onUpdate={handleUpdate}
                    onAdd={handleAdd}
                    onRemove={handleRemove}
                    canRemove={rows.length > 1}
                    readOnly={readOnly}
                    showDirection={showDirection}
                    showZeroise={showZeroise}
                    keywordPlaceholder={keywordPlaceholder}
                    draggable={draggable && !readOnly}
                />
            )
        )

        return (
            <Card variant="bordered" padding="sm" className="!rounded-lg">
                {/* Header */}
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                            {label ?? t('config.formula.variesOn', 'Varies On')}
                        </span>
                        {filledCount > 0 ? (
                            <CountBadge
                                count={filledCount}
                                variant="primary"
                                size="sm"
                            />
                        ) : null}
                    </div>
                    {!readOnly ? (
                        <Button
                            variant="ghost"
                            size="xs"
                            icon={<Plus />}
                            onClick={handleAdd}
                            className="!text-primary-600 dark:!text-primary-400 !text-[10px]"
                        >
                            {t('common.add', 'Add')}
                        </Button>
                    ) : null}
                </div>

                {/* Rows */}
                <div className="space-y-1.5">
                    {isDraggableEnabled ? (
                        <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleDragEnd}
                        >
                            <SortableContext
                                items={rowIds}
                                strategy={verticalListSortingStrategy}
                            >
                                {rowList}
                            </SortableContext>
                        </DndContext>
                    ) : (
                        rowList
                    )}
                </div>
            </Card>
        )
    }
)

VariesOnEditor.displayName = 'VariesOnEditor'

// ============================================================================
// VariesOnPopover
// ============================================================================

export const VariesOnPopover: React.FC<IVariesOnPopoverProps> = React.memo(
    ({ items, onChange, keywordOptions, onSave, isSaving }) => {
        const { t } = useTranslation()
        const [isOpen, setIsOpen] = useState(false)
        const triggerRef = useRef<HTMLButtonElement>(null)
        const panelRef = useRef<HTMLDivElement>(null)
        const [pos, setPos] = useState({ top: 0, left: 0 })

        const portalContainer = useRef<HTMLElement | null>(null)
        if (!portalContainer.current) {
            portalContainer.current = document.getElementById('root')
        }

        const updatePosition = useCallback(() => {
            if (!triggerRef.current) return
            const rect = triggerRef.current.getBoundingClientRect()
            const panelWidth = 520
            setPos({
                top: rect.bottom + 6,
                left: Math.max(8, rect.right - panelWidth),
            })
        }, [])

        useEffect(() => {
            if (!isOpen) return
            updatePosition()
            window.addEventListener('scroll', updatePosition, true)
            window.addEventListener('resize', updatePosition)
            return () => {
                window.removeEventListener('scroll', updatePosition, true)
                window.removeEventListener('resize', updatePosition)
            }
        }, [isOpen, updatePosition])

        useEffect(() => {
            if (!isOpen) return
            const handleClickOutside = (e: MouseEvent) => {
                const target = e.target as Node
                const el =
                    target instanceof Element ? target : target.parentElement
                // Ignore clicks inside portal-rendered Select dropdowns
                if (el?.closest('[role="listbox"]')) return
                if (
                    triggerRef.current &&
                    !triggerRef.current.contains(target) &&
                    panelRef.current &&
                    !panelRef.current.contains(target)
                ) {
                    setIsOpen(false)
                }
            }
            document.addEventListener('mousedown', handleClickOutside)
            return () =>
                document.removeEventListener('mousedown', handleClickOutside)
        }, [isOpen])

        useEffect(() => {
            if (!isOpen) return
            const handleEscape = (e: KeyboardEvent) => {
                if (e.key === 'Escape') setIsOpen(false)
            }
            document.addEventListener('keydown', handleEscape)
            return () => document.removeEventListener('keydown', handleEscape)
        }, [isOpen])

        const handleToggle = useCallback((e: React.MouseEvent) => {
            e.stopPropagation()
            setIsOpen((p) => !p)
        }, [])

        const keywords = items.map((v) => v.keyword).filter(Boolean)

        return (
            <>
                <Tooltip
                    content={
                        keywords.length > 0
                            ? t('config.formula.editVariesOn', 'Edit varies on')
                            : t('config.formula.addVariesOn', 'Add varies on')
                    }
                >
                    <button
                        ref={triggerRef}
                        type="button"
                        onClick={handleToggle}
                        className={clsx(
                            'inline-flex items-center gap-1.5 px-2 py-1 rounded-lg transition-all cursor-pointer',
                            'border text-[10px] font-medium',
                            isOpen
                                ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 border-violet-300 dark:border-violet-600 shadow-sm'
                                : keywords.length > 0
                                  ? 'bg-violet-50/80 dark:bg-violet-900/15 text-violet-600 dark:text-violet-300 border-violet-200/80 dark:border-violet-800/60 hover:bg-violet-100/80 dark:hover:bg-violet-900/30'
                                  : 'text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                        )}
                    >
                        <Settings2 className="w-3 h-3 shrink-0" />
                        {keywords.length > 0 ? (
                            <span className="inline-flex items-center gap-1">
                                <span className="text-[10px] font-semibold opacity-50">
                                    {t('config.formula.variesOn', 'Varies On')}
                                </span>
                                {keywords.slice(0, 2).map((kw) => (
                                    <span
                                        key={kw}
                                        className={clsx(
                                            'inline-flex items-center px-1.5 py-0.5 rounded',
                                            'text-[10px] font-mono font-semibold leading-none',
                                            'bg-violet-100 dark:bg-violet-800/30 text-violet-700 dark:text-violet-200',
                                            'ring-1 ring-violet-200/60 dark:ring-violet-700/40'
                                        )}
                                    >
                                        {kw}
                                    </span>
                                ))}
                                {keywords.length > 2 ? (
                                    <span
                                        className={clsx(
                                            'inline-flex items-center px-1.5 py-0.5 rounded',
                                            'text-[10px] font-semibold leading-none',
                                            'bg-violet-200/80 dark:bg-violet-700/40 text-violet-600 dark:text-violet-200'
                                        )}
                                    >
                                        +{keywords.length - 2}
                                    </span>
                                ) : null}
                            </span>
                        ) : (
                            <span>
                                {t('config.formula.variesOn', 'Varies On')}
                            </span>
                        )}
                    </button>
                </Tooltip>

                {isOpen && portalContainer.current
                    ? createPortal(
                          <div
                              ref={panelRef}
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                  position: 'fixed',
                                  top: pos.top,
                                  left: pos.left,
                              }}
                              className={clsx(
                                  'z-[9999] w-[520px]',
                                  'bg-white dark:bg-slate-800 rounded-xl shadow-xl',
                                  'border border-slate-200 dark:border-slate-700',
                                  'p-4'
                              )}
                          >
                              <VariesOnEditor
                                  items={items}
                                  onChange={onChange}
                                  keywordOptions={keywordOptions}
                                  draggable
                              />
                              {onSave ? (
                                  <div className="flex justify-end mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                                      <Button
                                          variant="primary"
                                          size="sm"
                                          icon={
                                              <Save className="w-3.5 h-3.5" />
                                          }
                                          onClick={() => {
                                              onSave()
                                              setIsOpen(false)
                                          }}
                                          disabled={isSaving}
                                          className="min-w-[100px]"
                                      >
                                          {isSaving
                                              ? t('common.saving', 'Saving...')
                                              : t('common.save', 'Save')}
                                      </Button>
                                  </div>
                              ) : null}
                          </div>,
                          portalContainer.current
                      )
                    : null}
            </>
        )
    }
)

VariesOnPopover.displayName = 'VariesOnPopover'
