import React, { useCallback, useMemo, useState } from 'react'
import { clsx } from 'clsx'
import {
    ChevronUp,
    ChevronDown,
    Inbox,
    Eye,
    SlidersHorizontal,
    MoreVertical,
} from 'lucide-react'
import { IconButton, Button } from '../Button'

import { OverflowActionsMenu } from '../OverflowActionsMenu'
import type { IOverflowAction } from '../OverflowActionsMenu'
import { CompactCheckbox } from '../form-inputs/CheckboxItem'
import { SlidePanel } from '../SlidePanel'
import { SectionLoader } from '../loading/SectionLoader'
import { Badge } from '../Badge'
import { formatValue } from './utils'
import type {
    IChipVariant,
    IDraggableColumn,
    IMobileAction,
    IPaginationType,
} from './types/index'
import { TablePagination } from './TablePagination'
import { MobileDetailPanel } from './MobileDetailPanel'

import type {
    IMobileDraggableTableProps,
    IFieldPickerProps,
    IMobileReorderControlsProps,
    IMobileCardHeaderProps,
    IMobileCardProps,
} from './types/MobileDraggableTable.types'
import { PAGINATION_TYPE_DEFAULTS } from './types/index'

// ============================================================================
// Chip → Badge variant mapping
// ============================================================================

const CHIP_TO_BADGE: Record<
    IChipVariant,
    'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'
> = {
    default: 'default',
    primary: 'primary',
    success: 'success',
    warning: 'warning',
    danger: 'danger',
    info: 'info',
}

// ============================================================================
// Helpers
// ============================================================================

function getRawValue<T>(
    item: T,
    col: IDraggableColumn<T>,
    allItems: T[]
): unknown {
    if (col.formula) return col.formula(item, allItems)
    return (item as Record<string, unknown>)[col.key]
}

function resolveValue<T>(
    item: T,
    col: IDraggableColumn<T>,
    allItems: T[],
    index: number
): React.ReactNode {
    const computedValue = col.formula ? col.formula(item, allItems) : undefined
    if (col.render) return col.render(item, index, computedValue)
    const rawValue = col.formula
        ? computedValue
        : (item as Record<string, unknown>)[col.key]
    if (col.cellType === 'chip') {
        const chipVariant =
            typeof col.chipVariant === 'function'
                ? col.chipVariant(rawValue, item)
                : (col.chipVariant ?? 'default')
        return (
            <Badge variant={CHIP_TO_BADGE[chipVariant] ?? 'default'} size="sm">
                {String(rawValue ?? '')}
            </Badge>
        )
    }
    if (col.format) return formatValue(rawValue, col.format, col.formatOptions)
    return String(rawValue ?? '')
}

function getHeaderText<T>(col: IDraggableColumn<T>): string {
    return typeof col.header === 'string' ? col.header : col.key
}

// ============================================================================
// MobileReorderControls
// ============================================================================

const MobileReorderControls: React.FC<IMobileReorderControlsProps> = React.memo(
    ({ globalIndex, totalItems, moveUp, moveDown }) => (
        <div className="flex flex-col items-center gap-px pt-0.5 shrink-0">
            <IconButton
                variant="ghost"
                size="xs"
                icon={<ChevronUp />}
                disabled={globalIndex === 0}
                onClick={() => moveUp(globalIndex)}
                aria-label="Move up"
                className={clsx(
                    'w-5! h-5! !rounded',
                    globalIndex === 0 && 'text-slate-200!'
                )}
            />
            <span className="text-[9px] font-bold text-slate-300 tabular-nums">
                {globalIndex + 1}
            </span>
            <IconButton
                variant="ghost"
                size="xs"
                icon={<ChevronDown />}
                disabled={globalIndex === totalItems - 1}
                onClick={() => moveDown(globalIndex)}
                aria-label="Move down"
                className={clsx(
                    'w-5! h-5! !rounded',
                    globalIndex === totalItems - 1 && 'text-slate-200!'
                )}
            />
        </div>
    )
)
MobileReorderControls.displayName = 'MobileReorderControls'

// ============================================================================
// MobileCardHeader — title + subtitle with expandable support
// ============================================================================

const MobileCardHeader: React.FC<IMobileCardHeaderProps> = React.memo(
    ({
        titleDisplay,
        titleLabel,
        titleKey,
        isTitleExpandable,
        subtitleValue,
        subtitleLabel,
        subtitleKey,
        isSubtitleExpandable,
        onExpand,
    }) => (
        <div className="flex-1 min-w-0">
            {isTitleExpandable ? (
                <button
                    type="button"
                    onClick={() => onExpand(titleKey, titleLabel)}
                    className="text-left w-full"
                >
                    <p className="text-[13px] font-semibold text-primary-700 leading-tight truncate underline decoration-dotted underline-offset-2">
                        {titleDisplay}
                    </p>
                </button>
            ) : (
                <p className="text-[13px] font-semibold text-slate-800 leading-tight truncate">
                    {titleDisplay}
                </p>
            )}

            {subtitleValue != null ? (
                isSubtitleExpandable && subtitleKey ? (
                    <button
                        type="button"
                        onClick={() => onExpand(subtitleKey, subtitleLabel)}
                        className="text-left w-full mt-0.5"
                    >
                        <p className="text-[11px] text-primary-500 leading-snug line-clamp-1 underline decoration-dotted underline-offset-2">
                            {subtitleValue}
                        </p>
                    </button>
                ) : (
                    <p className="text-[11px] text-slate-400 leading-snug mt-0.5 line-clamp-1">
                        {subtitleValue}
                    </p>
                )
            ) : null}
        </div>
    )
)
MobileCardHeader.displayName = 'MobileCardHeader'

// ============================================================================
// MobileCard — single card row
// ============================================================================

const MobileCard: React.FC<IMobileCardProps> = React.memo(
    ({
        globalIndex,
        totalItems,
        titleDisplay,
        titleLabel,
        titleKey,
        isTitleExpandable,
        subtitleValue,
        subtitleLabel,
        subtitleKey,
        isSubtitleExpandable,
        overflowActions,
        canReorder,
        moveUp,
        moveDown,
        onExpand,
    }) => (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-start gap-2.5 px-3.5 pt-3 pb-2">
                {canReorder ? (
                    <MobileReorderControls
                        globalIndex={globalIndex}
                        totalItems={totalItems}
                        moveUp={moveUp}
                        moveDown={moveDown}
                    />
                ) : null}

                <MobileCardHeader
                    titleDisplay={titleDisplay}
                    titleLabel={titleLabel}
                    titleKey={titleKey}
                    isTitleExpandable={isTitleExpandable}
                    subtitleValue={subtitleValue}
                    subtitleLabel={subtitleLabel}
                    subtitleKey={subtitleKey}
                    isSubtitleExpandable={isSubtitleExpandable}
                    onExpand={onExpand}
                />

                <div className="shrink-0 -mt-0.5">
                    <OverflowActionsMenu
                        actions={overflowActions}
                        icon={MoreVertical}
                    />
                </div>
            </div>
        </div>
    )
)
MobileCard.displayName = 'MobileCard'

// ============================================================================
// FieldPicker
// ============================================================================

const FieldPicker: React.FC<IFieldPickerProps> = React.memo(
    ({ allFields, selectedKeys, onToggle }) => {
        const [open, setOpen] = useState(false)
        const ref = React.useRef<HTMLDivElement>(null)

        React.useEffect(() => {
            if (!open) return
            const handleClick = (e: MouseEvent) => {
                if (ref.current && !ref.current.contains(e.target as Node))
                    setOpen(false)
            }
            document.addEventListener('mousedown', handleClick)
            return () => document.removeEventListener('mousedown', handleClick)
        }, [open])

        return (
            <div className="relative" ref={ref}>
                <Button
                    variant={open ? 'primary' : 'outline'}
                    size="xs"
                    icon={<SlidersHorizontal />}
                    onClick={() => setOpen((p) => !p)}
                    className="text-[11px]!"
                >
                    Fields ({selectedKeys.size})
                </Button>

                {open ? (
                    <div className="absolute top-full right-0 mt-1 z-50 min-w-[170px] bg-white rounded-lg shadow-lg border border-slate-200 py-1 max-h-60 overflow-y-auto">
                        {allFields.map((f) => (
                            <CompactCheckbox
                                key={f.key}
                                id={f.key}
                                label={f.label}
                                checked={selectedKeys.has(f.key)}
                                onChange={onToggle}
                                className="w-full px-3 py-1.5 hover:bg-slate-50 transition-colors"
                            />
                        ))}
                    </div>
                ) : null}
            </div>
        )
    }
)
FieldPicker.displayName = 'FieldPicker'

// ============================================================================
// MobileDraggableTable
// ============================================================================

function MobileDraggableTableInner<T>({
    items,
    paginatedItems,
    columns,
    keyExtractor,
    config,
    mobileConfig,
    loading = false,
    emptyMessage,
    emptyIcon,
    disabled = false,
    moveUp,
    moveDown,
    isSearchActive,
    paginationProp,
    currentPage,
    totalPages,
    pageSize,
    onPageChange,
    onPageSizeChange,
    renderExpandedRow,
}: IMobileDraggableTableProps<T>) {
    // ── Detail panel (View Details) ─────────────────────────────────────────
    const [detailItem, setDetailItem] = useState<T | null>(null)
    const [isDetailOpen, setIsDetailOpen] = useState(false)

    const handleOpenDetail = useCallback((item: T) => {
        setDetailItem(item)
        setIsDetailOpen(true)
    }, [])

    const handleCloseDetail = useCallback(() => {
        setIsDetailOpen(false)
        setDetailItem(null)
    }, [])

    // ── Expand panel (tap on title/subtitle) ────────────────────────────────
    const [expandPanel, setExpandPanel] = useState<{
        item: T
        index: number
        columnKey: string
        title: string
    } | null>(null)

    const handleOpenExpand = useCallback(
        (item: T, index: number, columnKey: string, title: string) => {
            setExpandPanel({ item, index, columnKey, title })
        },
        []
    )

    const handleCloseExpand = useCallback(() => {
        setExpandPanel(null)
    }, [])

    // ── Column lookups ──────────────────────────────────────────────────────
    const columnMap = useMemo(
        () => new Map(columns.map((c) => [c.key, c])),
        [columns]
    )

    const titleColDef = useMemo(
        () => columnMap.get(mobileConfig.titleKey),
        [columnMap, mobileConfig.titleKey]
    )
    const subtitleColDef = useMemo(
        () =>
            mobileConfig.subtitleKey
                ? columnMap.get(mobileConfig.subtitleKey)
                : undefined,
        [columnMap, mobileConfig.subtitleKey]
    )

    const isTitleExpandable = !!(
        titleColDef?.expandable &&
        config.enableExpandableRows &&
        renderExpandedRow
    )
    const isSubtitleExpandable = !!(
        subtitleColDef?.expandable &&
        config.enableExpandableRows &&
        renderExpandedRow
    )

    // ── Field picker ────────────────────────────────────────────────────────
    const pickableFields = useMemo(() => {
        const excludeKeys = new Set<string>()
        excludeKeys.add(mobileConfig.titleKey)
        if (mobileConfig.subtitleKey) excludeKeys.add(mobileConfig.subtitleKey)
        return columns
            .filter(
                (c) =>
                    !excludeKeys.has(c.key) &&
                    !c.hideOnMobile &&
                    c.cellType !== 'actions'
            )
            .map((c) => ({ key: c.key, label: getHeaderText(c) }))
    }, [columns, mobileConfig.titleKey, mobileConfig.subtitleKey])

    const [selectedFieldKeys, setSelectedFieldKeys] = useState<Set<string>>(
        () => {
            if (
                mobileConfig.visibleKeys &&
                mobileConfig.visibleKeys.length > 0
            ) {
                return new Set(mobileConfig.visibleKeys)
            }
            return new Set(pickableFields.map((f) => f.key))
        }
    )

    const handleToggleField = useCallback((key: string) => {
        setSelectedFieldKeys((prev) => {
            const next = new Set(prev)
            if (next.has(key)) next.delete(key)
            else next.add(key)
            return next
        })
    }, [])

    const isReorderDisabled = disabled || isSearchActive
    const canReorder = config.enableArrowReorder && !isReorderDisabled

    // ── Loading ─────────────────────────────────────────────────────────────
    if (loading) {
        return <SectionLoader size="md" padding="lg" />
    }

    // ── Empty ───────────────────────────────────────────────────────────────
    if (items.length === 0) {
        return (
            <div className="rounded-xl border border-slate-200/80 bg-white p-10 text-center">
                {emptyIcon || (
                    <Inbox className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                )}
                <p className="text-slate-500 text-sm">
                    {emptyMessage || 'No results found'}
                </p>
            </div>
        )
    }

    // ── Card list ───────────────────────────────────────────────────────────
    return (
        <>
            {/* Top bar */}
            <div className="flex items-center justify-between mb-2.5">
                <Badge variant="secondary" className="text-[11px]!">
                    {items.length} {items.length === 1 ? 'item' : 'items'}
                </Badge>
                <FieldPicker
                    allFields={pickableFields}
                    selectedKeys={selectedFieldKeys}
                    onToggle={handleToggleField}
                />
            </div>

            <div className="space-y-2.5">
                {paginatedItems.map((item, pageIndex) => {
                    const id = keyExtractor(item)
                    const globalIndex = config.enablePagination
                        ? (currentPage - 1) * pageSize + pageIndex
                        : pageIndex

                    // Title
                    const titleRaw = titleColDef
                        ? getRawValue(item, titleColDef, items)
                        : (item as Record<string, unknown>)[
                              mobileConfig.titleKey
                          ]
                    const titleDisplay = String(titleRaw ?? '')
                    const titleLabel = titleColDef
                        ? getHeaderText(titleColDef)
                        : mobileConfig.titleKey

                    // Subtitle
                    const subtitleValue: React.ReactNode | null = subtitleColDef
                        ? resolveValue(item, subtitleColDef, items, globalIndex)
                        : mobileConfig.subtitleKey
                          ? String(
                                (item as Record<string, unknown>)[
                                    mobileConfig.subtitleKey
                                ] ?? ''
                            )
                          : null
                    const subtitleLabel = subtitleColDef
                        ? getHeaderText(subtitleColDef)
                        : (mobileConfig.subtitleKey ?? '')

                    // Overflow actions
                    const userActions: IMobileAction[] = mobileConfig.actions
                        ? mobileConfig.actions(item, globalIndex)
                        : []

                    const overflowActions: IOverflowAction[] = [
                        ...userActions.map((a) => ({
                            key: a.key,
                            label: a.label,
                            icon: a.icon as IOverflowAction['icon'],
                            onClick: a.onClick,
                            disabled: a.disabled,
                        })),
                        {
                            key: '__view_details__',
                            label: 'View Details',
                            icon: Eye,
                            onClick: () => handleOpenDetail(item),
                        },
                    ]

                    return (
                        <MobileCard
                            key={id}
                            globalIndex={globalIndex}
                            totalItems={items.length}
                            titleDisplay={titleDisplay}
                            titleLabel={titleLabel}
                            titleKey={mobileConfig.titleKey}
                            isTitleExpandable={isTitleExpandable}
                            subtitleValue={subtitleValue}
                            subtitleLabel={subtitleLabel}
                            subtitleKey={mobileConfig.subtitleKey}
                            isSubtitleExpandable={isSubtitleExpandable}
                            overflowActions={overflowActions}
                            canReorder={canReorder}
                            moveUp={moveUp}
                            moveDown={moveDown}
                            onExpand={(columnKey, title) =>
                                handleOpenExpand(
                                    item,
                                    globalIndex,
                                    columnKey,
                                    title
                                )
                            }
                        />
                    )
                })}
            </div>

            {/* Pagination */}
            {config.enablePagination
                ? (() => {
                      const pType: IPaginationType =
                          paginationProp?.type ?? 'arrowpage'
                      const defaults = PAGINATION_TYPE_DEFAULTS[pType]
                      return (
                          <div className="mt-2.5">
                              <TablePagination
                                  type={pType}
                                  currentPage={currentPage}
                                  totalPages={totalPages}
                                  pageSize={pageSize}
                                  totalItems={items.length}
                                  pageSizeOptions={
                                      paginationProp?.pageSizeOptions ??
                                      defaults.pageSizeOptions
                                  }
                                  showPageSize={
                                      paginationProp?.showPageSize ??
                                      defaults.showPageSize
                                  }
                                  format={
                                      paginationProp?.format ?? defaults.format
                                  }
                                  onPageChange={onPageChange}
                                  onPageSizeChange={onPageSizeChange}
                              />
                          </div>
                      )
                  })()
                : null}

            {/* Expand panel */}
            {expandPanel && renderExpandedRow ? (
                <SlidePanel
                    isOpen
                    onClose={handleCloseExpand}
                    title={expandPanel.title}
                    size="lg"
                    position="right"
                    animation="slide-right"
                >
                    {renderExpandedRow(
                        expandPanel.item,
                        expandPanel.index,
                        expandPanel.columnKey
                    )}
                </SlidePanel>
            ) : null}

            {/* Detail panel */}
            <MobileDetailPanel
                isOpen={isDetailOpen}
                onClose={handleCloseDetail}
                item={detailItem}
                columns={columns}
                allItems={items}
            />
        </>
    )
}

export const MobileDraggableTable = React.memo(
    MobileDraggableTableInner
) as typeof MobileDraggableTableInner
