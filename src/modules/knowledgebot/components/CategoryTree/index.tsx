/**
 * CategoryTree - Recursive tree component for category hierarchy
 * Features: Expand/collapse, selection, action buttons, indentation, drag-and-drop reorder
 * UI: Premium fintech aesthetic with dark mode support
 */
import React, { useState, useMemo, useCallback, useRef } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    ChevronRight,
    FolderTree,
    Edit2,
    Plus,
    Trash2,
    FileText,
    GripVertical,
    Bell,
    BellOff,
} from 'lucide-react'
import type { Category } from '../../types'

interface CategoryTreeProps {
    categories: Category[]
    onEdit: (category: Category) => void
    onDelete: (categoryId: number) => void
    onAddChild: (parentCategory: Category) => void
    selectedId?: number
    onSelect?: (category: Category) => void
    onMoveCategory?: (categoryId: number, newParentId: number | null) => void
    dragEnabled?: boolean
    subscribedCodes?: Set<string>
    onToggleSubscription?: (category: Category) => void
}

interface TreeNodeProps {
    category: Category
    level: number
    expandedIds: Set<number>
    selectedId?: number
    onToggle: (id: number) => void
    onSelect?: (category: Category) => void
    onEdit: (category: Category) => void
    onDelete: (categoryId: number) => void
    onAddChild: (parentCategory: Category) => void
    colorIndex: number
    dragEnabled?: boolean
    onDragStart: (e: React.DragEvent, category: Category) => void
    onDragOver: (e: React.DragEvent, category: Category) => void
    onDragLeave: (e: React.DragEvent) => void
    onDrop: (e: React.DragEvent, targetCategory: Category) => void
    dropTargetId: number | null
    allCategoryIds: Set<number>
    subscribedCodes?: Set<string>
    onToggleSubscription?: (category: Category) => void
}

const LEVEL_COLORS = [
    {
        light: 'bg-primary-100 dark:bg-primary-900/30',
        text: 'text-primary-600 dark:text-primary-400',
    },
    {
        light: 'bg-emerald-100 dark:bg-emerald-900/30',
        text: 'text-emerald-600 dark:text-emerald-400',
    },
    {
        light: 'bg-violet-100 dark:bg-violet-900/30',
        text: 'text-violet-600 dark:text-violet-400',
    },
    {
        light: 'bg-amber-100 dark:bg-amber-900/30',
        text: 'text-amber-600 dark:text-amber-400',
    },
    {
        light: 'bg-rose-100 dark:bg-rose-900/30',
        text: 'text-rose-600 dark:text-rose-400',
    },
]

function buildTree(categories: Category[]): Category[] {
    const map = new Map<number, Category & { children: Category[] }>()
    const roots: Category[] = []

    for (const cat of categories) {
        map.set(cat.id, { ...cat, children: [] })
    }

    for (const cat of categories) {
        const node = map.get(cat.id)!
        if (cat.parentid && map.has(cat.parentid)) {
            map.get(cat.parentid)!.children.push(node)
        } else {
            roots.push(node)
        }
    }

    return roots
}

/** Get all descendant IDs for circular reference prevention */
function getDescendantIds(
    categoryId: number,
    categories: Category[]
): Set<number> {
    const descendants = new Set<number>()
    const queue = [categoryId]
    while (queue.length > 0) {
        const current = queue.shift()!
        for (const cat of categories) {
            if (cat.parentid === current && !descendants.has(cat.id)) {
                descendants.add(cat.id)
                queue.push(cat.id)
            }
        }
    }
    return descendants
}

const TreeNode: React.FC<TreeNodeProps> = ({
    category,
    level,
    expandedIds,
    selectedId,
    onToggle,
    onSelect,
    onEdit,
    onDelete,
    onAddChild,
    colorIndex,
    dragEnabled,
    onDragStart,
    onDragOver,
    onDragLeave,
    onDrop,
    dropTargetId,
    allCategoryIds,
    subscribedCodes,
    onToggleSubscription,
}) => {
    const { t } = useTranslation()
    const hasChildren = category.children && category.children.length > 0
    const isExpanded = expandedIds.has(category.id)
    const isSelected = selectedId === category.id
    const isDropTarget = dropTargetId === category.id
    const color = LEVEL_COLORS[colorIndex % LEVEL_COLORS.length]

    return (
        <div>
            <div
                className={`group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-150 ${
                    isDropTarget
                        ? 'bg-primary-100 dark:bg-primary-900/40 border-l-2 border-primary-500 ring-2 ring-primary-300 dark:ring-primary-600'
                        : isSelected
                          ? 'bg-primary-50 dark:bg-primary-900/20 border-l-2 border-primary-500 pl-2.5'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-700/50 border-l-2 border-transparent'
                }`}
                style={{ paddingLeft: `${level * 24 + 12}px` }}
                onClick={() => onSelect?.(category)}
                role="treeitem"
                aria-expanded={hasChildren ? isExpanded : undefined}
                aria-selected={isSelected}
                draggable={dragEnabled}
                onDragStart={
                    dragEnabled ? (e) => onDragStart(e, category) : undefined
                }
                onDragOver={
                    dragEnabled ? (e) => onDragOver(e, category) : undefined
                }
                onDragLeave={dragEnabled ? onDragLeave : undefined}
                onDrop={dragEnabled ? (e) => onDrop(e, category) : undefined}
            >
                {/* Drag Handle */}
                {dragEnabled && (
                    <div className="opacity-0 group-hover:opacity-60 transition-opacity cursor-grab active:cursor-grabbing shrink-0">
                        <GripVertical className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                )}

                {/* Expand/Collapse */}
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        if (hasChildren) onToggle(category.id)
                    }}
                    className={`p-1 rounded transition-all duration-200 hover:bg-slate-200 dark:hover:bg-slate-600 ${
                        hasChildren ? '' : 'invisible'
                    } ${isExpanded ? 'rotate-90' : ''}`}
                    aria-label={isExpanded ? 'Collapse' : 'Expand'}
                >
                    <ChevronRight className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                </button>

                {/* Folder Icon */}
                <div
                    className={`w-8 h-8 rounded-lg ${color.light} flex items-center justify-center shrink-0`}
                >
                    <FolderTree className={`w-4 h-4 ${color.text}`} />
                </div>

                {/* Name + Info */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <span
                            className={`font-medium truncate max-w-[120px] sm:max-w-none ${
                                isSelected
                                    ? 'text-primary-700 dark:text-primary-300'
                                    : 'text-slate-900 dark:text-slate-100'
                            }`}
                            title={category.description || undefined}
                        >
                            {category.displayname}
                        </span>
                        <span className="hidden sm:inline text-2xs font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 shrink-0">
                            {category.code}
                        </span>
                    </div>
                </div>

                {/* Unit Count Badge */}
                <span className="hidden sm:flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    <FileText className="w-3 h-3" />
                    {category.knowledgeunitcount || 0}
                </span>

                {/* Action Buttons - always visible on mobile, hover on desktop */}
                <div
                    className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0"
                    role="group"
                >
                    {onToggleSubscription && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                onToggleSubscription(category)
                            }}
                            className={`p-1.5 rounded transition-colors ${
                                subscribedCodes?.has(category.code)
                                    ? 'text-amber-500 hover:text-amber-600 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/40'
                                    : 'text-slate-500 hover:text-amber-500 hover:bg-amber-50 dark:text-slate-400 dark:hover:bg-amber-900/20'
                            }`}
                            aria-label={
                                subscribedCodes?.has(category.code)
                                    ? t(
                                          'knowledgehub.categories.unsubscribe',
                                          'Unsubscribe'
                                      )
                                    : t(
                                          'knowledgehub.categories.subscribe',
                                          'Subscribe'
                                      )
                            }
                            title={
                                subscribedCodes?.has(category.code)
                                    ? t(
                                          'knowledgehub.categories.unsubscribe',
                                          'Unsubscribe'
                                      )
                                    : t(
                                          'knowledgehub.categories.subscribe',
                                          'Subscribe'
                                      )
                            }
                        >
                            {subscribedCodes?.has(category.code) ? (
                                <Bell className="w-4 h-4" />
                            ) : (
                                <BellOff className="w-4 h-4" />
                            )}
                        </button>
                    )}
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            onEdit(category)
                        }}
                        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
                        aria-label={`${t('common.edit', 'Edit')} ${category.displayname}`}
                    >
                        <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            onAddChild(category)
                        }}
                        className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
                        aria-label={`Add child to ${category.displayname}`}
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            onDelete(category.id)
                        }}
                        className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
                        aria-label={`${t('common.delete', 'Delete')} ${category.displayname}`}
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Children */}
            {hasChildren && isExpanded && (
                <div className="transition-all duration-200">
                    {category.children!.map((child, idx) => (
                        <TreeNode
                            key={child.id}
                            category={child}
                            level={level + 1}
                            expandedIds={expandedIds}
                            selectedId={selectedId}
                            onToggle={onToggle}
                            onSelect={onSelect}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            onAddChild={onAddChild}
                            colorIndex={colorIndex + idx + 1}
                            dragEnabled={dragEnabled}
                            onDragStart={onDragStart}
                            onDragOver={onDragOver}
                            onDragLeave={onDragLeave}
                            onDrop={onDrop}
                            dropTargetId={dropTargetId}
                            allCategoryIds={allCategoryIds}
                            subscribedCodes={subscribedCodes}
                            onToggleSubscription={onToggleSubscription}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}

const CategoryTree: React.FC<CategoryTreeProps> = ({
    categories,
    onEdit,
    onDelete,
    onAddChild,
    selectedId,
    onSelect,
    onMoveCategory,
    dragEnabled = false,
    subscribedCodes,
    onToggleSubscription,
}) => {
    const { t } = useTranslation()
    const [expandedIds, setExpandedIds] = useState<Set<number>>(() => {
        return new Set(categories.filter((c) => !c.parentid).map((c) => c.id))
    })
    const [dropTargetId, setDropTargetId] = useState<number | null>(null)
    const draggedCategoryRef = useRef<Category | null>(null)

    const tree = useMemo(() => buildTree(categories), [categories])
    const allCategoryIds = useMemo(
        () => new Set(categories.map((c) => c.id)),
        [categories]
    )

    const handleToggle = useCallback((id: number) => {
        setExpandedIds((prev) => {
            const next = new Set(prev)
            if (next.has(id)) {
                next.delete(id)
            } else {
                next.add(id)
            }
            return next
        })
    }, [])

    const handleDragStart = useCallback(
        (e: React.DragEvent, category: Category) => {
            draggedCategoryRef.current = category
            e.dataTransfer.effectAllowed = 'move'
            e.dataTransfer.setData('text/plain', String(category.id))
            // Make drag image slightly transparent
            if (e.currentTarget instanceof HTMLElement) {
                e.currentTarget.style.opacity = '0.5'
                setTimeout(() => {
                    if (e.currentTarget instanceof HTMLElement) {
                        e.currentTarget.style.opacity = ''
                    }
                }, 0)
            }
        },
        []
    )

    const handleDragOver = useCallback(
        (e: React.DragEvent, targetCategory: Category) => {
            e.preventDefault()
            const dragged = draggedCategoryRef.current
            if (!dragged || dragged.id === targetCategory.id) return

            // Prevent dropping a parent into its own descendant (circular reference)
            const descendants = getDescendantIds(dragged.id, categories)
            if (descendants.has(targetCategory.id)) return

            e.dataTransfer.dropEffect = 'move'
            setDropTargetId(targetCategory.id)
        },
        [categories]
    )

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        // Only clear if leaving the tree node entirely
        const relatedTarget = e.relatedTarget as HTMLElement | null
        if (!relatedTarget || !e.currentTarget.contains(relatedTarget)) {
            setDropTargetId(null)
        }
    }, [])

    const handleDrop = useCallback(
        (e: React.DragEvent, targetCategory: Category) => {
            e.preventDefault()
            setDropTargetId(null)
            const dragged = draggedCategoryRef.current
            if (!dragged || dragged.id === targetCategory.id) return

            // Prevent circular reference
            const descendants = getDescendantIds(dragged.id, categories)
            if (descendants.has(targetCategory.id)) return

            // Move the dragged category under the target
            onMoveCategory?.(dragged.id, targetCategory.id)
            draggedCategoryRef.current = null
        },
        [categories, onMoveCategory]
    )

    if (tree.length === 0) {
        return (
            <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                {t(
                    'knowledgehub.categories.noCategories',
                    'No categories found'
                )}
            </div>
        )
    }

    return (
        <div
            role="tree"
            aria-label={t('knowledgehub.categories.treeLabel', 'Category tree')}
            className="space-y-0.5"
            onDragOver={dragEnabled ? (e) => e.preventDefault() : undefined}
            onDrop={
                dragEnabled
                    ? (e) => {
                          // Drop on root area = move to root level
                          e.preventDefault()
                          setDropTargetId(null)
                          const dragged = draggedCategoryRef.current
                          if (dragged) {
                              onMoveCategory?.(dragged.id, null)
                              draggedCategoryRef.current = null
                          }
                      }
                    : undefined
            }
        >
            {tree.map((category, idx) => (
                <TreeNode
                    key={category.id}
                    category={category}
                    level={0}
                    expandedIds={expandedIds}
                    selectedId={selectedId}
                    onToggle={handleToggle}
                    onSelect={onSelect}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onAddChild={onAddChild}
                    colorIndex={idx}
                    dragEnabled={dragEnabled}
                    onDragStart={handleDragStart}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    dropTargetId={dropTargetId}
                    allCategoryIds={allCategoryIds}
                    subscribedCodes={subscribedCodes}
                    onToggleSubscription={onToggleSubscription}
                />
            ))}
        </div>
    )
}

export { CategoryTree }
export default CategoryTree
