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
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
    arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { clsx } from 'clsx'
import {
    Download,
    RotateCcw,
    Save,
    LayoutList,
    LayoutGrid,
    ChevronDown,
    ChevronRight,
    KeyRound,
    AlertCircle,
    Info,
    Hash,
    Type,
    Calendar,
    List,
    ToggleLeft,
    CircleDot,
    Trash2,
    Lock,
    Eye,
    Edit3,
    Loader2,
    Plus,
    Layers,
    Shield,
    GripVertical,
    ChevronUp,
    SlidersHorizontal,
} from 'lucide-react'
import {
    useState,
    useEffect,
    useMemo,
    useCallback,
    type FC,
    type ElementType,
} from 'react'

import { ListingHeader } from '@/components/ui'
import { BulkActionsToolbar } from '@/components/ui/BulkActionsToolbar'
import { Button, IconButton } from '@/components/ui/Button'
import { PopoverMenu } from '@/components/ui/PopoverMenu'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import {
    DraggableTable,
    type DraggableColumn,
} from '@/components/ui/DraggableTable'
import { Input } from '@/components/ui/form-inputs/Input'
import { Tooltip } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/store/authStore'
import toast from '@/utils/toast'

import { AddNewInputDrawer } from '../../components/AddNewInputDrawer/AddNewInputDrawer'
import { EditKeywordDrawer } from '../../components/EditKeywordDrawer/EditKeywordDrawer'
import {
    useDeleteKeyword,
    useDeleteMasterKeyword,
} from '../../hooks/useKeywords'
import type { ProductKeyword, KeywordDataType } from '../../types'
import type { IGroupedSectionProps } from '../../types/inputKeywords/NewKeywordListV1Types'

import { AddFromKeywordSetModal } from './components/AddFromKeywordSetModal'
import { BulkOperationsDrawer } from './components/BulkOperationsDrawer'
import { RegcodePopover } from './components/RegcodePopover'
import { useBulkOperationsModal } from './components/useBulkOperationsModal'
import { useNewKeywordListV1Logic } from './useNewKeywordListV1Logic'

// ============================================================================
// Constants
// ============================================================================

const DATATYPE_CONFIG: Record<
    KeywordDataType,
    { icon: ElementType; color: string; bg: string }
> = {
    String: {
        icon: Type,
        color: 'text-blue-600 dark:text-blue-400',
        bg: 'bg-blue-50 dark:bg-blue-900/30',
    },
    Integer: {
        icon: Hash,
        color: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-900/30',
    },
    Decimal: {
        icon: CircleDot,
        color: 'text-violet-600 dark:text-violet-400',
        bg: 'bg-violet-50 dark:bg-violet-900/30',
    },
    Date: {
        icon: Calendar,
        color: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-900/30',
    },
    List: {
        icon: List,
        color: 'text-cyan-600 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-cyan-900/30',
    },
    Boolean: {
        icon: ToggleLeft,
        color: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-rose-900/30',
    },
}

// ============================================================================
// Sub-components
// ============================================================================

const DataTypeBadge: FC<{ datatype: KeywordDataType }> = ({ datatype }) => {
    const config = DATATYPE_CONFIG[datatype] || DATATYPE_CONFIG.String
    const Icon = config.icon
    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium',
                config.color,
                config.bg
            )}
        >
            <Icon className="w-3 h-3" />
            {datatype}
        </span>
    )
}

// ── Sortable keyword row inside a grouped section ──
const SortableKeywordRow: FC<{
    kw: ProductKeyword
    index: number
    total: number
    isEditable: boolean
    showReorderControls: boolean
    getNotEditableMessage: (kw: ProductKeyword) => string
    onEdit: (kw: ProductKeyword) => void
    onView: (kw: ProductKeyword) => void
    onMoveUp: (index: number) => void
    onMoveDown: (index: number) => void
    onSequenceChange: (keywordId: string, newSeq: number) => void
}> = ({
    kw,
    index,
    total,
    isEditable,
    showReorderControls,
    getNotEditableMessage,
    onEdit,
    onView,
    onMoveUp,
    onMoveDown,
    onSequenceChange,
}) => {
    const canReorder = isEditable && showReorderControls
    const [localSeq, setLocalSeq] = useState(String(kw.keysequence))

    // Sync local state when the prop changes (e.g. after reorder or save)
    useEffect(() => {
        setLocalSeq(String(kw.keysequence))
    }, [kw.keysequence])

    const commitSequence = useCallback(() => {
        const parsed = Number(localSeq)
        if (!localSeq || isNaN(parsed) || parsed < 1) {
            setLocalSeq(String(kw.keysequence))
            return
        }
        if (parsed !== kw.keysequence) {
            onSequenceChange(String(kw.keywordid), parsed)
        }
    }, [localSeq, kw.keysequence, kw.keywordid, onSequenceChange])

    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: String(kw.keywordid), disabled: !canReorder })

    return (
        <div
            ref={setNodeRef}
            style={{
                transform: CSS.Transform.toString(transform),
                transition,
            }}
            className={clsx(
                'flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50/60 dark:hover:bg-slate-700/20 transition-colors',
                isDragging &&
                    'bg-primary-50 dark:bg-primary-900/20 shadow-md rounded-lg z-50 opacity-50'
            )}
        >
            {/* Drag handle — only when reorder controls are active */}
            {showReorderControls ? (
                <IconButton
                    icon={<GripVertical className="w-4 h-4" />}
                    aria-label="Drag to reorder"
                    variant="ghost"
                    size="sm"
                    disabled={!canReorder}
                    className={clsx(
                        'p-1! rounded!',
                        canReorder
                            ? 'cursor-grab! active:cursor-grabbing! text-gray-400! hover:text-gray-600! dark:text-slate-500! dark:hover:text-slate-300!'
                            : 'cursor-not-allowed! text-gray-200! dark:text-slate-700!'
                    )}
                    {...(canReorder ? { ...attributes, ...listeners } : {})}
                />
            ) : null}

            {/* Sequence display / input */}
            {canReorder ? (
                <span>
                    <Input
                        type="number"
                        value={localSeq}
                        onChange={(e) => setLocalSeq(e.target.value)}
                        onBlur={commitSequence}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') commitSequence()
                        }}
                        className="w-14! h-7! text-xs! text-center! px-1! tabular-nums!"
                        min={1}
                        max={total}
                    />
                </span>
            ) : (
                <span className="w-14 h-7 flex items-center justify-center text-xs text-gray-400 dark:text-slate-500 tabular-nums">
                    {kw.keysequence}
                </span>
            )}

            {/* Arrow reorder — only when reorder controls are active */}
            {showReorderControls ? (
                <div className="flex flex-col gap-0.5">
                    <button
                        type="button"
                        disabled={!canReorder || index === 0}
                        onClick={() => onMoveUp(index)}
                        className="p-0.5 rounded text-gray-400 hover:text-gray-600 dark:text-slate-500 dark:hover:text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        <ChevronUp className="w-3 h-3" />
                    </button>
                    <button
                        type="button"
                        disabled={!canReorder || index === total - 1}
                        onClick={() => onMoveDown(index)}
                        className="p-0.5 rounded text-gray-400 hover:text-gray-600 dark:text-slate-500 dark:hover:text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        <ChevronDown className="w-3 h-3" />
                    </button>
                </div>
            ) : null}

            {/* Keyword info */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-gray-800 dark:text-slate-200 truncate">
                        {kw.keyword}
                    </span>
                    {kw.ismandatory ? (
                        <span className="text-[10px] font-bold text-red-500 uppercase">
                            REQ
                        </span>
                    ) : null}
                </div>
                <span className="text-xs text-gray-500 dark:text-slate-400">
                    {kw.keywordcaption}
                </span>
            </div>
            <DataTypeBadge
                datatype={
                    (kw.keywordtype || kw.keyworddatatype) as KeywordDataType
                }
            />
            {isEditable ? (
                <IconButton
                    icon={<Edit3 className="w-3.5 h-3.5" />}
                    aria-label="Edit"
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                        e.stopPropagation()
                        onEdit(kw)
                    }}
                    className="p-1.5! rounded-md! text-primary-500! dark:text-primary-400! hover:text-primary-600! dark:hover:text-primary-300! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                />
            ) : (
                <div className="flex items-center gap-1">
                    <Tooltip content="View Details" position="top" arrow>
                        <IconButton
                            icon={<Eye className="w-3.5 h-3.5" />}
                            aria-label="View"
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                onView(kw)
                            }}
                            className="p-1.5! rounded-md! text-gray-500! dark:text-slate-400! hover:text-primary-500! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                        />
                    </Tooltip>
                    <Tooltip
                        content={getNotEditableMessage(kw)}
                        position="left"
                        maxWidth={400}
                        arrow
                    >
                        <Lock className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" />
                    </Tooltip>
                </div>
            )}
        </div>
    )
}

const GroupedSection: FC<IGroupedSectionProps> = ({
    section,
    keywords,
    isExpanded,
    onToggle,
    isKeywordEditable,
    getNotEditableMessage,
    onEdit,
    onView,
    showReorderControls,
    onReorder,
    onSequenceChange,
    hasChanges,
    isSaving,
    onSave,
    onReset,
}) => {
    const { t } = useTranslation()
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    )

    const sortableIds = useMemo(
        () => keywords.map((kw) => String(kw.keywordid)),
        [keywords]
    )

    // O(1) lookup map for drag-end index resolution instead of two findIndex O(n) scans
    const idToIndex = useMemo(() => {
        const map = new Map<string, number>()
        sortableIds.forEach((id, idx) => map.set(id, idx))
        return map
    }, [sortableIds])

    const handleDragEnd = useCallback(
        (event: DragEndEvent) => {
            const { active, over } = event
            if (!over || active.id === over.id) return

            const oldIndex = idToIndex.get(String(active.id))
            const newIndex = idToIndex.get(String(over.id))
            if (oldIndex === undefined || newIndex === undefined) return

            const reordered = arrayMove([...keywords], oldIndex, newIndex)
            onReorder(section, reordered)
        },
        [keywords, onReorder, section, idToIndex]
    )

    const handleMoveUp = useCallback(
        (index: number) => {
            if (index <= 0) return
            const reordered = arrayMove([...keywords], index, index - 1)
            onReorder(section, reordered)
        },
        [keywords, onReorder, section]
    )

    const handleMoveDown = useCallback(
        (index: number) => {
            if (index >= keywords.length - 1) return
            const reordered = arrayMove([...keywords], index, index + 1)
            onReorder(section, reordered)
        },
        [keywords, onReorder, section]
    )

    // Stable callback that captures `section` — avoids creating a new arrow per row per render
    const handleSequenceChange = useCallback(
        (kwId: string, newSeq: number) => {
            onSequenceChange(section, kwId, newSeq)
        },
        [onSequenceChange, section]
    )

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5">
                <Button
                    variant="ghost"
                    onClick={onToggle}
                    className="flex! items-center! gap-3! px-0! py-0! rounded-none! hover:bg-transparent!"
                >
                    {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                    ) : (
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                    )}
                    <span className="font-semibold text-gray-800 dark:text-slate-200">
                        {section}
                    </span>
                    <span className="text-xs text-gray-400 dark:text-slate-500 bg-gray-100 dark:bg-slate-700 px-2 py-0.5 rounded-full">
                        {keywords.length}
                    </span>
                </Button>
                {/* Per-section Save/Reset */}
                {showReorderControls && hasChanges && isExpanded ? (
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="xs"
                            onClick={() => onReset(section)}
                            disabled={isSaving}
                        >
                            <RotateCcw className="w-3 h-3 mr-1" />
                            {t('common.reset', 'Reset')}
                        </Button>
                        <Button
                            variant="primary"
                            size="xs"
                            onClick={() => onSave(section)}
                            disabled={isSaving}
                        >
                            {isSaving ? (
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                            ) : (
                                <Save className="w-3 h-3 mr-1" />
                            )}
                            {t(
                                'config.newKeywordsV1.saveSequence',
                                'Save Sequence'
                            )}
                        </Button>
                    </div>
                ) : null}
            </div>
            {isExpanded ? (
                <div className="border-t border-gray-100 dark:border-slate-700">
                    {showReorderControls && hasChanges ? (
                        <div className="flex items-center gap-2 px-5 py-2 bg-amber-50 dark:bg-amber-900/20 text-xs text-amber-700 dark:text-amber-400">
                            <Info className="w-3 h-3 shrink-0" />
                            {t(
                                'config.newKeywordsV1.unsavedSectionChanges',
                                'Unsaved sequence changes in this section.'
                            )}
                        </div>
                    ) : null}
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext
                            items={sortableIds}
                            strategy={verticalListSortingStrategy}
                        >
                            <div className="divide-y divide-gray-50 dark:divide-slate-700/50">
                                {keywords.map((kw, idx) => (
                                    <SortableKeywordRow
                                        key={kw.keywordid}
                                        kw={kw}
                                        index={idx}
                                        total={keywords.length}
                                        isEditable={isKeywordEditable(kw)}
                                        showReorderControls={
                                            showReorderControls
                                        }
                                        getNotEditableMessage={
                                            getNotEditableMessage
                                        }
                                        onEdit={onEdit}
                                        onView={onView}
                                        onMoveUp={handleMoveUp}
                                        onMoveDown={handleMoveDown}
                                        onSequenceChange={handleSequenceChange}
                                    />
                                ))}
                            </div>
                        </SortableContext>
                    </DndContext>
                </div>
            ) : null}
        </div>
    )
}

// ============================================================================
// Main Page Component
// ============================================================================

const NewKeywordListV1: FC = () => {
    const { t } = useTranslation()
    const [expandedSections, setExpandedSections] = useState<Set<string>>(
        new Set()
    )
    const [isKeywordSetModalOpen, setIsKeywordSetModalOpen] = useState(false)

    const {
        // routeState,
        isLobFlow,
        isLoading,
        isFetching,
        hasError,
        searchTerm,
        setSearchTerm,
        filteredKeywords,
        stats,
        viewMode,
        setViewMode,
        handleExportCsv,
        groupedByCoverageCode,
        deletingKeyword,
        setDeletingKeyword,
        isKeywordEditable,
        getNotEditableMessage,
        editabilityFilter,
        setEditabilityFilter,
        editabilityCounts,
        isAddDrawerOpen,
        openAddDrawer,
        closeAddDrawer,
        editingKeyword,
        openEditDrawer,
        closeEditDrawer,
        viewingKeyword,
        openViewDrawer,
        closeViewDrawer,
        apiFilter,
        keywords,
        selectedKeywordIds,
        setSelectedKeywordIds,
        clearSelection,
        handleBulkDelete,
        isBulkDeleting,
        isBulkDeleteConfirmOpen,
        setIsBulkDeleteConfirmOpen,
        handleDeleteAll,
        isDeleteAllConfirmOpen,
        setIsDeleteAllConfirmOpen,
        paginatedKeywords,
        handlePageChange,
        activeDataTypeFilter,
        setActiveDataTypeFilter,
        // Per-section reorder
        groupedKeywordsWithReorder,
        handleSectionReorder,
        handleSectionSequenceChange,
        hasSectionReorderChanges,
        isSectionSaving,
        resetSectionReorder,
        saveSectionSequence,
    } = useNewKeywordListV1Logic()

    const deleteMutation = useDeleteKeyword()
    const lobDeleteMutation = useDeleteMasterKeyword()
    const bulkOpsModal = useBulkOperationsModal(apiFilter, isLobFlow)

    const toggleSection = useCallback((section: string) => {
        setExpandedSections((prev) => {
            const next = new Set(prev)
            if (next.has(section)) next.delete(section)
            else next.add(section)
            return next
        })
    }, [])

    const expandAllSections = useCallback(() => {
        const keys =
            viewMode === 'groupedByCoverage'
                ? Object.keys(groupedByCoverageCode)
                : Object.keys(groupedKeywordsWithReorder)
        setExpandedSections(new Set(keys))
    }, [groupedKeywordsWithReorder, groupedByCoverageCode, viewMode])

    const collapseAllSections = useCallback(() => {
        setExpandedSections(new Set())
    }, [])

    // Delete handler
    const handleDeleteConfirm = useCallback(async () => {
        if (!deletingKeyword) return
        try {
            if (isLobFlow) {
                await lobDeleteMutation.mutateAsync({
                    productid: null,
                    riderid: null,
                    lob: deletingKeyword.lob || null,
                    sublob: deletingKeyword.sublob || null,
                    transactioncode:
                        deletingKeyword.transactioncode ||
                        apiFilter.transactioncode,
                    calcstep: deletingKeyword.calcstep || apiFilter.calcstep,
                    versionid: null,
                    fieldsToMatch: [null],
                    prodtype: null,
                    companycode: apiFilter.companycode,
                    keywordid: Number(deletingKeyword.keywordid),
                })
            } else {
                await deleteMutation.mutateAsync({
                    productid: deletingKeyword.productid,
                    transactioncode: deletingKeyword.transactioncode,
                    sublob: deletingKeyword.sublob,
                    lob: deletingKeyword.lob,
                    calcstep: deletingKeyword.calcstep,
                    keywordidslist: [deletingKeyword.keywordid],
                })
            }
            toast.success(
                t(
                    'config.newKeywordsV1.keywordDeleted',
                    'Keyword deleted successfully'
                )
            )
            setDeletingKeyword(null)
        } catch {
            toast.error(
                t(
                    'config.newKeywordsV1.deleteFailed',
                    'Failed to delete keyword. Please try again.'
                )
            )
        }
    }, [
        deletingKeyword,
        deleteMutation,
        lobDeleteMutation,
        setDeletingKeyword,
        t,
        isLobFlow,
        apiFilter,
    ])

    // Subtitle from route context + summary counts
    const subtitleText = useMemo(() => {
        const authConfig = getSelectedConfig()
        const lob = apiFilter.lob
        const sublob = apiFilter.sublob
        const productName = authConfig.productname

        let base = t(
            'config.newKeywordsV1.productFlow',
            'Product Configuration'
        )
        if (productName) {
            base = `Product : ${productName}`
        } else if (isLobFlow || lob) {
            const parts = [lob, sublob].filter(Boolean)
            base = `LOB : ${parts.join(' / ')}`
        }

        if (!isLoading && filteredKeywords.length > 0) {
            return `${base}  ·  ${stats.total} keywords  ·  ${stats.sectionCount} sections  ·  ${stats.mandatoryCount} mandatory`
        }
        return base
    }, [
        apiFilter.lob,
        apiFilter.sublob,
        isLobFlow,
        isLoading,
        filteredKeywords.length,
        stats,
        t,
    ])

    // Selection handlers
    const handleToggleSelect = useCallback(
        (itemId: string) => {
            const next = new Set(selectedKeywordIds)
            if (next.has(itemId)) next.delete(itemId)
            else next.add(itemId)
            setSelectedKeywordIds(next)
        },
        [selectedKeywordIds, setSelectedKeywordIds]
    )

    // Scope to current page only so Select All applies to visible keywords
    const editableKeywordIds = useMemo(() => {
        return new Set(
            paginatedKeywords
                .filter((kw) => isKeywordEditable(kw))
                .map((kw) => String(kw.keywordid))
        )
    }, [paginatedKeywords, isKeywordEditable])

    const handleSelectAll = useCallback(() => {
        const allSelected =
            editableKeywordIds.size > 0 &&
            editableKeywordIds.size === selectedKeywordIds.size
        if (allSelected) {
            setSelectedKeywordIds(new Set())
        } else {
            setSelectedKeywordIds(new Set(editableKeywordIds))
        }
    }, [editableKeywordIds, selectedKeywordIds, setSelectedKeywordIds])

    // Table columns
    const allEditableSelected =
        editableKeywordIds.size > 0 &&
        selectedKeywordIds.size >= editableKeywordIds.size
    const someSelected = selectedKeywordIds.size > 0 && !allEditableSelected

    const columns: DraggableColumn<ProductKeyword>[] = useMemo(
        () => [
            {
                key: 'keyword',
                header: t('config.newKeywordsV1.colKeyword', 'Keyword'),
                width: '180px',
                render: (item) => (
                    <span className="font-medium text-gray-800 dark:text-slate-200">
                        {item.keyword}
                    </span>
                ),
            },
            {
                key: 'keywordcaption',
                header: t('config.newKeywordsV1.colCaption', 'Caption'),
                render: (item) => (
                    <span className="text-gray-600 dark:text-slate-400">
                        {item.keywordcaption}
                    </span>
                ),
            },
            {
                key: 'keywordsection',
                header: t('config.newKeywordsV1.colSection', 'Section'),
                hideOnMobile: true,
                render: (item) => (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-400">
                        {item.keywordsection || '—'}
                    </span>
                ),
            },
            {
                key: 'datatype',
                header: t('config.newKeywordsV1.colDataType', 'Type'),
                width: '110px',
                render: (item) => (
                    <DataTypeBadge
                        datatype={
                            (item.keywordtype ||
                                item.keyworddatatype) as KeywordDataType
                        }
                    />
                ),
            },
            {
                key: 'keysequence',
                header: t('config.newKeywordsV1.colSequence', 'Sequence'),
                width: '80px',
                align: 'center',
                hideOnMobile: true,
                render: (item) => (
                    <span className="text-xs text-gray-500 dark:text-slate-400 tabular-nums">
                        {item.keysequence ?? 0}
                    </span>
                ),
            },
            {
                key: 'ismandatory',
                header: t('config.newKeywordsV1.colMandatory', 'Required'),
                width: '90px',
                align: 'center',
                hideOnMobile: true,
                render: (item) =>
                    item.ismandatory ? (
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-xs font-bold">
                            !
                        </span>
                    ) : (
                        <span className="text-gray-300 dark:text-slate-600">
                            &mdash;
                        </span>
                    ),
            },

            {
                key: 'actions',
                header: t('config.newKeywordsV1.colActions', 'Actions'),
                width: '90px',
                align: 'center',
                hideOnMobile: true,
                render: (item) => {
                    const isEditable = isKeywordEditable(item)
                    return (
                        <div className="flex items-center justify-center gap-1">
                            {isEditable ? (
                                <Tooltip
                                    content={t(
                                        'config.newKeywordsV1.edit',
                                        'Edit'
                                    )}
                                    position="top"
                                    arrow
                                >
                                    <IconButton
                                        icon={<Edit3 size={14} />}
                                        aria-label={t(
                                            'config.newKeywordsV1.edit',
                                            'Edit'
                                        )}
                                        variant="ghost"
                                        size="sm"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            openEditDrawer(item)
                                        }}
                                        className="p-1.5! rounded-md! text-primary-500! dark:text-primary-400! hover:text-primary-600! dark:hover:text-primary-300! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                                    />
                                </Tooltip>
                            ) : (
                                <>
                                    <Tooltip
                                        content={t(
                                            'config.newKeywordsV1.viewDetails',
                                            'View Details'
                                        )}
                                        position="top"
                                        arrow
                                    >
                                        <IconButton
                                            icon={<Eye size={14} />}
                                            aria-label={t(
                                                'config.newKeywordsV1.viewDetails',
                                                'View Details'
                                            )}
                                            variant="ghost"
                                            size="sm"
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                openViewDrawer(item)
                                            }}
                                            className="p-1.5! rounded-md! text-gray-500! dark:text-slate-400! hover:text-primary-500! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                                        />
                                    </Tooltip>
                                    <Tooltip
                                        content={getNotEditableMessage(item)}
                                        position="left"
                                        maxWidth={420}
                                        arrow
                                    >
                                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md text-gray-400 dark:text-slate-500 cursor-help">
                                            <Lock size={14} />
                                        </span>
                                    </Tooltip>
                                </>
                            )}
                            {isEditable ? (
                                <Tooltip
                                    content={t('common.delete', 'Delete')}
                                    position="top"
                                    arrow
                                >
                                    <IconButton
                                        icon={<Trash2 size={14} />}
                                        aria-label={t(
                                            'common.delete',
                                            'Delete'
                                        )}
                                        variant="ghost"
                                        size="sm"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            setDeletingKeyword(item)
                                        }}
                                        className="p-1.5! rounded-md! text-gray-400! dark:text-slate-500! hover:text-rose-500! dark:hover:text-rose-400! hover:bg-rose-50! dark:hover:bg-rose-900/20!"
                                    />
                                </Tooltip>
                            ) : null}
                        </div>
                    )
                },
            },
            {
                key: 'select',
                header: (
                    <div className="flex items-center justify-center gap-1.5">
                        <Checkbox
                            checked={allEditableSelected}
                            indeterminate={someSelected}
                            onChange={handleSelectAll}
                            size="sm"
                        />
                        {selectedKeywordIds.size > 0 ? (
                            <span className="text-[11px] font-semibold text-primary-600 dark:text-primary-400 tabular-nums">
                                {selectedKeywordIds.size}
                            </span>
                        ) : null}
                    </div>
                ),
                width: '60px',
                align: 'center',
                render: (item) => {
                    const isEditable = isKeywordEditable(item)
                    if (!isEditable) return null
                    const id = String(item.keywordid)
                    return (
                        <Checkbox
                            checked={selectedKeywordIds.has(id)}
                            onChange={(e) => {
                                e.stopPropagation()
                                handleToggleSelect(id)
                            }}
                            size="sm"
                        />
                    )
                },
            },
        ],
        [
            t,
            searchTerm,
            isKeywordEditable,
            getNotEditableMessage,
            setDeletingKeyword,
            openEditDrawer,
            openViewDrawer,
            selectedKeywordIds,
            handleToggleSelect,
            allEditableSelected,
            someSelected,
            handleSelectAll,
        ]
    )
    return (
        <div className="space-y-1">
            <ListingHeader
                title={t('config.newKeywordsV1.title', 'Keyword Manager')}
                subtitle={subtitleText}
                icon={KeyRound}
                actions={[
                    {
                        key: 'viewMode',
                        label: '',
                        onClick: () => {},
                        render: () => (
                            <div className="flex rounded-lg border border-gray-200 dark:border-slate-600 overflow-hidden h-9">
                                <IconButton
                                    icon={<LayoutList className="w-4 h-4" />}
                                    aria-label={t(
                                        'config.newKeywordsV1.tableView',
                                        'Table view'
                                    )}
                                    title={t(
                                        'config.newKeywordsV1.tableView',
                                        'Table view'
                                    )}
                                    variant="ghost"
                                    size="md"
                                    onClick={() => setViewMode('table')}
                                    className={clsx(
                                        'rounded-none! w-auto! h-9! px-2.5!',
                                        viewMode === 'table'
                                            ? 'bg-primary-50! dark:bg-primary-900/30! text-primary-600! dark:text-primary-400!'
                                            : 'text-gray-500! dark:text-slate-400! hover:bg-gray-50! dark:hover:bg-slate-700!'
                                    )}
                                />
                                <IconButton
                                    icon={<LayoutGrid className="w-4 h-4" />}
                                    aria-label={t(
                                        'config.newKeywordsV1.groupedView',
                                        'Grouped by Section'
                                    )}
                                    title={t(
                                        'config.newKeywordsV1.groupedView',
                                        'Grouped by Section'
                                    )}
                                    variant="ghost"
                                    size="md"
                                    onClick={() => setViewMode('grouped')}
                                    className={clsx(
                                        'rounded-none! w-auto! h-9! px-2.5!',
                                        viewMode === 'grouped'
                                            ? 'bg-primary-50! dark:bg-primary-900/30! text-primary-600! dark:text-primary-400!'
                                            : 'text-gray-500! dark:text-slate-400! hover:bg-gray-50! dark:hover:bg-slate-700!'
                                    )}
                                />
                                <IconButton
                                    icon={<Shield className="w-4 h-4" />}
                                    aria-label={t(
                                        'config.newKeywordsV1.groupedByCoverageView',
                                        'Grouped by Coverage Code'
                                    )}
                                    title={t(
                                        'config.newKeywordsV1.groupedByCoverageView',
                                        'Grouped by Coverage Code'
                                    )}
                                    variant="ghost"
                                    size="md"
                                    onClick={() =>
                                        setViewMode('groupedByCoverage')
                                    }
                                    className={clsx(
                                        'rounded-none! w-auto! h-9! px-2.5!',
                                        viewMode === 'groupedByCoverage'
                                            ? 'bg-primary-50! dark:bg-primary-900/30! text-primary-600! dark:text-primary-400!'
                                            : 'text-gray-500! dark:text-slate-400! hover:bg-gray-50! dark:hover:bg-slate-700!'
                                    )}
                                />
                            </div>
                        ),
                    },
                    {
                        key: 'datatypeFilter',
                        label: '',
                        onClick: () => {},
                        render: () => (
                            <PopoverMenu
                                trigger={
                                    <IconButton
                                        icon={
                                            <SlidersHorizontal className="w-4 h-4" />
                                        }
                                        aria-label={t(
                                            'config.newKeywordsV1.filterByType',
                                            'Filter by Type'
                                        )}
                                        title={t(
                                            'config.newKeywordsV1.filterByType',
                                            'Filter by Type'
                                        )}
                                        variant="outline"
                                        size="md"
                                        className={clsx(
                                            'w-9! h-9!',
                                            activeDataTypeFilter &&
                                                'border-primary-300! dark:border-primary-600! text-primary-600! dark:text-primary-400!'
                                        )}
                                    />
                                }
                                placement="bottom-end"
                                minWidth={160}
                                items={[
                                    {
                                        key: '_all',
                                        label: `${t('common.all', 'All')} (${stats.total})`,
                                        onClick: () =>
                                            setActiveDataTypeFilter(null),
                                    },
                                    ...Object.entries(stats.byDatatype).map(
                                        ([dt, count]) => ({
                                            key: dt,
                                            label: `${dt} (${count})`,
                                            onClick: () =>
                                                setActiveDataTypeFilter(dt),
                                        })
                                    ),
                                ]}
                            />
                        ),
                    },
                    {
                        key: 'bulkops',
                        label: t(
                            'config.newKeywordsV1.bulkOperations',
                            'Bulk Operations'
                        ),
                        icon: <Layers className="w-4 h-4" />,
                        onClick: bulkOpsModal.open,
                        variant: 'outline',
                    },
                    ...(!isLobFlow
                        ? [
                              {
                                  key: 'dynamicFields',
                                  label: t(
                                      'config.newKeywordsV1.addDynamicFields',
                                      'Dynamic Fields'
                                  ),
                                  icon: <></>,
                                  onClick: () => {},
                                  render: () => (
                                      <RegcodePopover apiFilter={apiFilter} />
                                  ),
                              },
                              {
                                  key: 'deleteAll',
                                  label: t(
                                      'config.newKeywordsV1.deleteAll',
                                      'Delete All'
                                  ),
                                  icon: <Trash2 className="w-4 h-4" />,
                                  onClick: () =>
                                      setIsDeleteAllConfirmOpen(true),
                                  variant: 'outline' as const,
                              },
                          ]
                        : []),
                    {
                        key: 'export',
                        label: t('common.export', 'Export'),
                        icon: <Download className="w-4 h-4" />,
                        onClick: () => {
                            handleExportCsv()
                        },
                        variant: 'outline',
                    },
                    {
                        key: 'add',
                        label: '',
                        onClick: () => {},
                        variant: 'primary',
                        render: () => (
                            <PopoverMenu
                                trigger={
                                    <Button
                                        variant="primary"
                                        icon={<Plus className="w-4 h-4" />}
                                        aria-label={t(
                                            'config.newKeywordsV1.addNewKeyword',
                                            'Add New Keyword'
                                        )}
                                        className="w-9 h-9 p-0 justify-center rounded-lg border-2 border-primary-600 dark:border-primary-500 bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white shadow-md shadow-primary-500/25 hover:shadow-lg hover:shadow-primary-500/30 transition-all duration-200"
                                    />
                                }
                                placement="bottom-end"
                                minWidth={220}
                                items={[
                                    {
                                        key: 'add-new',
                                        label: t(
                                            'config.newKeywordsV1.addNew',
                                            'Add New'
                                        ),
                                        icon: Plus,
                                        onClick: openAddDrawer,
                                    },
                                    {
                                        key: 'add-from-set',
                                        label: t(
                                            'config.keywordSet.addFromSet',
                                            'Add from Keyword Set'
                                        ),
                                        icon: Layers,
                                        onClick: () =>
                                            setIsKeywordSetModalOpen(true),
                                    },
                                ]}
                            />
                        ),
                    },
                ]}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t(
                    'config.newKeywordsV1.searchPlaceholder',
                    'Search keywords, captions, sections...'
                )}
                tabGroups={[
                    {
                        key: 'editability',
                        tabs: [
                            {
                                id: 'all',
                                label: t('common.all', 'All'),
                                count: editabilityCounts.all,
                            },
                            {
                                id: 'editable',
                                label: t(
                                    'config.newKeywordsV1.editable',
                                    'Editable'
                                ),
                                count: editabilityCounts.editable,
                            },
                            {
                                id: 'non-editable',
                                label: t(
                                    'config.newKeywordsV1.nonEditable',
                                    'Non-Editable'
                                ),
                                count: editabilityCounts.nonEditable,
                            },
                        ],
                        activeTab: editabilityFilter,
                        onTabChange: (tab) =>
                            setEditabilityFilter(
                                tab as 'all' | 'editable' | 'non-editable'
                            ),
                    },
                ]}
            />

            {/* Error state */}
            {hasError ? (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-red-200 dark:border-red-800 p-8 text-center">
                    <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
                    <h3 className="text-lg font-semibold text-gray-700 dark:text-slate-300 mb-1">
                        {t(
                            'config.newKeywordsV1.errorTitle',
                            'Failed to Load Keywords'
                        )}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                        {t(
                            'config.newKeywordsV1.errorDesc',
                            'Please check your filters and try again.'
                        )}
                    </p>
                </div>
            ) : null}

            {/* Content area */}
            {!hasError ? (
                <>
                    {/* Table View */}
                    {viewMode === 'table' ? (
                        <>
                            <DraggableTable<ProductKeyword>
                                columns={columns}
                                data={filteredKeywords}
                                keyExtractor={(item) => String(item.keywordid)}
                                loading={isLoading}
                                emptyMessage={t(
                                    'config.newKeywordsV1.noKeywords',
                                    'No keywords found. Try adjusting your filters.'
                                )}
                                stickyHeader
                                disabled
                                config={{
                                    enableArrowReorder: false,
                                    enableDragDrop: false,
                                    enableSequenceInput: false,
                                    enablePagination: true,
                                }}
                                pagination={{
                                    onPageChange: (page) =>
                                        handlePageChange(page),
                                    onPageSizeChange: (size) =>
                                        handlePageChange(1, size),
                                }}
                            />
                        </>
                    ) : null}

                    {/* Grouped View */}
                    {viewMode === 'grouped' && !isLoading ? (
                        <div className="space-y-3">
                            {Object.keys(groupedKeywordsWithReorder).length >
                            1 ? (
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="link"
                                        size="xs"
                                        onClick={expandAllSections}
                                    >
                                        {t(
                                            'config.newKeywordsV1.expandAll',
                                            'Expand all'
                                        )}
                                    </Button>
                                    <span className="text-xs text-gray-300 dark:text-slate-600">
                                        |
                                    </span>
                                    <Button
                                        variant="link"
                                        size="xs"
                                        onClick={collapseAllSections}
                                    >
                                        {t(
                                            'config.newKeywordsV1.collapseAll',
                                            'Collapse all'
                                        )}
                                    </Button>
                                </div>
                            ) : null}
                            {Object.entries(groupedKeywordsWithReorder).map(
                                ([section, kws]) => (
                                    <GroupedSection
                                        key={section}
                                        section={section}
                                        keywords={kws}
                                        isExpanded={expandedSections.has(
                                            section
                                        )}
                                        onToggle={() => toggleSection(section)}
                                        isKeywordEditable={isKeywordEditable}
                                        getNotEditableMessage={
                                            getNotEditableMessage
                                        }
                                        onEdit={openEditDrawer}
                                        onView={openViewDrawer}
                                        showReorderControls={
                                            !isLobFlow &&
                                            editabilityFilter === 'editable'
                                        }
                                        onReorder={handleSectionReorder}
                                        onSequenceChange={
                                            handleSectionSequenceChange
                                        }
                                        hasChanges={hasSectionReorderChanges(
                                            section
                                        )}
                                        isSaving={isSectionSaving(section)}
                                        onSave={saveSectionSequence}
                                        onReset={resetSectionReorder}
                                    />
                                )
                            )}
                            {Object.keys(groupedKeywordsWithReorder).length ===
                            0 ? (
                                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-12 text-center">
                                    <p className="text-sm text-gray-500 dark:text-slate-400">
                                        {t(
                                            'config.newKeywordsV1.noKeywords',
                                            'No keywords found.'
                                        )}
                                    </p>
                                </div>
                            ) : null}
                        </div>
                    ) : null}

                    {/* Grouped by Coverage Code View */}
                    {viewMode === 'groupedByCoverage' && !isLoading ? (
                        <div className="space-y-3">
                            {Object.keys(groupedByCoverageCode).length > 1 ? (
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="link"
                                        size="xs"
                                        onClick={expandAllSections}
                                    >
                                        {t(
                                            'config.newKeywordsV1.expandAll',
                                            'Expand all'
                                        )}
                                    </Button>
                                    <span className="text-xs text-gray-300 dark:text-slate-600">
                                        |
                                    </span>
                                    <Button
                                        variant="link"
                                        size="xs"
                                        onClick={collapseAllSections}
                                    >
                                        {t(
                                            'config.newKeywordsV1.collapseAll',
                                            'Collapse all'
                                        )}
                                    </Button>
                                </div>
                            ) : null}
                            {Object.entries(groupedByCoverageCode).map(
                                ([coverageCode, kws]) => (
                                    <GroupedSection
                                        key={coverageCode}
                                        section={coverageCode}
                                        keywords={kws}
                                        isExpanded={expandedSections.has(
                                            coverageCode
                                        )}
                                        onToggle={() =>
                                            toggleSection(coverageCode)
                                        }
                                        isKeywordEditable={isKeywordEditable}
                                        getNotEditableMessage={
                                            getNotEditableMessage
                                        }
                                        onEdit={openEditDrawer}
                                        onView={openViewDrawer}
                                        showReorderControls={false}
                                        onReorder={() => {}}
                                        onSequenceChange={() => {}}
                                        hasChanges={false}
                                        isSaving={false}
                                        onSave={() => {}}
                                        onReset={() => {}}
                                    />
                                )
                            )}
                            {Object.keys(groupedByCoverageCode).length === 0 ? (
                                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-12 text-center">
                                    <p className="text-sm text-gray-500 dark:text-slate-400">
                                        {t(
                                            'config.newKeywordsV1.noKeywords',
                                            'No keywords found.'
                                        )}
                                    </p>
                                </div>
                            ) : null}
                        </div>
                    ) : null}

                    {/* Bulk Actions Toolbar */}
                    {selectedKeywordIds.size > 0 ? (
                        <BulkActionsToolbar
                            selectedIds={selectedKeywordIds}
                            totalCount={
                                filteredKeywords.filter((kw) =>
                                    isKeywordEditable(kw)
                                ).length
                            }
                            actions={[
                                {
                                    id: 'delete',
                                    label: t('common.delete', 'Delete'),
                                    icon: <Trash2 className="w-4 h-4" />,
                                    variant: 'danger' as const,
                                    confirm: false,
                                    onClick: () =>
                                        setIsBulkDeleteConfirmOpen(true),
                                    shortcut: 'Del',
                                },
                            ]}
                            onClearSelection={clearSelection}
                        />
                    ) : null}

                    {/* Background Fetch Indicator */}
                    {isFetching && !isLoading ? (
                        <div className="fixed bottom-6 right-6 bg-primary-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 z-50">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span className="text-sm">
                                {t('common.loading', 'Loading...')}
                            </span>
                        </div>
                    ) : null}
                </>
            ) : null}

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                isOpen={!!deletingKeyword}
                onClose={() => setDeletingKeyword(null)}
                onConfirm={handleDeleteConfirm}
                isDeleting={deleteMutation.isPending}
                title={t('config.newKeywordsV1.deleteTitle', 'Delete Keyword')}
                message={t(
                    'config.newKeywordsV1.deleteWarning',
                    'Are you sure you want to delete this keyword? This action cannot be undone.'
                )}
                details={
                    deletingKeyword ? (
                        <>
                            <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
                                {deletingKeyword.keyword}
                            </p>
                            <p className="text-xs text-rose-600 dark:text-rose-500 mt-0.5">
                                {deletingKeyword.keywordcaption}
                            </p>
                        </>
                    ) : null
                }
            />

            {/* Bulk Delete Confirmation Modal */}
            <DeleteConfirmModal
                isOpen={isBulkDeleteConfirmOpen}
                onClose={() => setIsBulkDeleteConfirmOpen(false)}
                onConfirm={async () => {
                    await handleBulkDelete()
                    setIsBulkDeleteConfirmOpen(false)
                }}
                isDeleting={isBulkDeleting}
                title={t(
                    'config.newKeywordsV1.bulkDeleteTitle',
                    'Delete Keywords'
                )}
                message={t(
                    'config.newKeywordsV1.bulkDeleteWarning',
                    'Are you sure you want to delete {{count}} keyword(s)? This action cannot be undone.',
                    { count: selectedKeywordIds.size }
                )}
                details={
                    <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
                        {t(
                            'config.newKeywordsV1.bulkDeleteDetails',
                            '{{count}} keyword(s) selected for deletion',
                            { count: selectedKeywordIds.size }
                        )}
                    </p>
                }
            />

            {/* Delete All Confirm Modal */}
            <DeleteConfirmModal
                isOpen={isDeleteAllConfirmOpen}
                onClose={() => setIsDeleteAllConfirmOpen(false)}
                onConfirm={handleDeleteAll}
                isDeleting={isBulkDeleting}
                title={t(
                    'config.newKeywordsV1.deleteAllTitle',
                    'Delete All Keywords'
                )}
                message={t(
                    'config.newKeywordsV1.deleteAllWarning',
                    'Are you sure you want to delete all editable keywords? This action cannot be undone.'
                )}
            />

            {/* Add New Input Drawer */}
            <AddNewInputDrawer
                isOpen={isAddDrawerOpen}
                onClose={closeAddDrawer}
                apiFilter={apiFilter}
                existingKeywords={keywords}
                isLobFlow={isLobFlow}
            />

            {/* Edit Keyword Drawer */}
            <EditKeywordDrawer
                isOpen={!!editingKeyword}
                onClose={closeEditDrawer}
                editingKeyword={editingKeyword}
                apiFilter={apiFilter}
                isLobFlow={isLobFlow}
            />

            {/* View Keyword Drawer (read-only for non-editable keywords) */}
            <EditKeywordDrawer
                isOpen={!!viewingKeyword}
                onClose={closeViewDrawer}
                editingKeyword={viewingKeyword}
                apiFilter={apiFilter}
                isLobFlow={isLobFlow}
                readOnly
            />

            {/* Bulk Operations Drawer */}
            <BulkOperationsDrawer
                isOpen={bulkOpsModal.isOpen}
                onClose={bulkOpsModal.close}
                apiFilter={apiFilter}
                modal={bulkOpsModal}
                isLobFlow={isLobFlow}
            />

            <AddFromKeywordSetModal
                isOpen={isKeywordSetModalOpen}
                onClose={() => setIsKeywordSetModalOpen(false)}
                apiFilter={apiFilter}
            />
        </div>
    )
}

export default NewKeywordListV1
