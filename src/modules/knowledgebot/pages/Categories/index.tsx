/**
 * Categories Page - Manage knowledge base categories
 * Features: React Query, accessibility
 * UI: Premium fintech aesthetic with dark mode, theme colors, i18n support
 */
import React, { useState, useCallback, useMemo } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import { encryptForUrl } from '@/hooks/useSecureUrl'
import { useTranslation } from '@/context/LanguageContext'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    FolderTree,
    Plus,
    RefreshCw,
    Edit2,
    Trash2,
    Save,
    X,
    FileText,
    List,
    GitBranch,
    Bell,
    BellOff,
    Inbox,
    ChevronDown,
    ChevronRight,
    Brain,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Button } from '@/components/ui/Button'
import {
    RHFTextInput,
    RHFTextarea,
    RHFSelect,
} from '@/components/ui/form-inputs/rhf'
import { Modal } from '@/components/ui/Modal'
import { getCategoryColor } from '@/modules/knowledgebot/config'
import {
    ErrorBoundary,
    CategoriesListSkeleton,
    ConfirmDialog,
    NoCategoriesState,
    CategoryTree,
    PageHeader,
    InsightGrid,
    type InsightGridItem,
    type SystemStatus,
} from '@/modules/knowledgebot/components'
import {
    useCategories,
    useSaveCategory,
    useDeleteCategory,
} from '@/modules/knowledgebot/hooks'
import { adminService } from '@/modules/knowledgebot/services/knowledgeBotService'
import { toast } from '@/utils/toast'
import type {
    Category,
    SaveCategoryRequest,
} from '@/modules/knowledgebot/types'
import {
    categorySchema,
    type CategoryFormData,
} from './schemas/category.schema'

type ViewMode = 'grid' | 'tree'

const CategoriesContent: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    // State
    const [viewMode, setViewMode] = useState<ViewMode>('grid')
    const [editingCategory, setEditingCategory] = useState<Category | null>(
        null
    )
    const [showForm, setShowForm] = useState(false)
    const [parentLocked, setParentLocked] = useState(false) // Lock parent when adding child
    const form = useForm<CategoryFormData>({
        resolver: zodResolver(categorySchema),
        defaultValues: {
            code: '',
            name: '',
            displayname: '',
            parentid: '',
            description: '',
            domaincontext: '',
            extractionrules: [],
            highimpactpatterns: [],
        },
    })
    const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
    const [showAiConfig, setShowAiConfig] = useState(false)
    const [ruleInput, setRuleInput] = useState('')
    const [patternInput, setPatternInput] = useState('')

    // React Query hooks
    const {
        data: categories = [],
        isLoading,
        isRefetching,
        refetch,
    } = useCategories()
    const saveMutation = useSaveCategory()
    const deleteMutation = useDeleteCategory()
    const qc = useQueryClient()

    // Subscriptions
    const { data: subscriptions = [] } = useQuery({
        queryKey: ['knowledgebot', 'subscriptions'],
        queryFn: () => adminService.getSubscriptions(),
    })

    const subscribedCodes = new Set(subscriptions.map((s) => s.categorycode))

    const subscribeMutation = useMutation({
        mutationFn: (categorycode: string) =>
            adminService.saveSubscription(categorycode),
        onSuccess: () => {
            qc.invalidateQueries({
                queryKey: ['knowledgebot', 'subscriptions'],
            })
            toast.success(t('knowledgehub.categories.subscribed', 'Subscribed'))
        },
    })

    const unsubscribeMutation = useMutation({
        mutationFn: (id: number) => adminService.deleteSubscription(id),
        onSuccess: () => {
            qc.invalidateQueries({
                queryKey: ['knowledgebot', 'subscriptions'],
            })
            toast.success(
                t('knowledgehub.categories.unsubscribed', 'Unsubscribed')
            )
        },
    })

    const toggleSubscription = useCallback(
        (category: Category) => {
            if (subscribedCodes.has(category.code)) {
                const sub = subscriptions.find(
                    (s) => s.categorycode === category.code
                )
                if (sub) unsubscribeMutation.mutate(sub.id)
            } else {
                subscribeMutation.mutate(category.code)
            }
        },
        [subscribedCodes, subscriptions, subscribeMutation, unsubscribeMutation]
    )

    // Handlers
    const handleRefresh = useCallback(() => {
        refetch()
    }, [refetch])

    const handleViewUnits = useCallback(
        async (categoryCode: string) => {
            // Encrypt entire query string - format: key=value&key2=value2
            const queryString = `categorycode=${categoryCode}`
            const encrypted = await encryptForUrl(queryString)
            navigate(`/knowledgehub/units?q=${encodeURIComponent(encrypted)}`)
        },
        [navigate]
    )

    // Parent category options for dropdown - show displayname with code
    const parentOptions = useMemo(() => {
        const opts = [
            {
                value: '',
                label: t(
                    'knowledgehub.categories.noParent',
                    '-- No Parent (Root) --'
                ),
            },
        ]
        categories.forEach((cat) => {
            // When editing, exclude self and descendants from parent options
            if (editingCategory && cat.id === editingCategory.id) return
            opts.push({
                value: String(cat.id),
                label: `${cat.displayname} (${cat.code})`,
            })
        })
        return opts
    }, [categories, editingCategory, t])

    // Group categories by parent for grid view
    const groupedCategories = useMemo(() => {
        const rootCategories = categories
            .filter((c) => !c.parentid)
            .sort((a, b) => (a.sortorder || 0) - (b.sortorder || 0))
        const childMap = new Map<number, Category[]>()

        categories.forEach((c) => {
            if (c.parentid) {
                const children = childMap.get(c.parentid) || []
                children.push(c)
                childMap.set(c.parentid, children)
            }
        })

        // Sort children by sortorder
        childMap.forEach((children, parentId) => {
            childMap.set(
                parentId,
                children.sort((a, b) => (a.sortorder || 0) - (b.sortorder || 0))
            )
        })

        return { rootCategories, childMap }
    }, [categories])

    // Stats for Mission Control
    const stats = useMemo(() => {
        const totalCategories = categories.length
        const rootCategoriesCount = categories.filter((c) => !c.parentid).length
        const emptyCategories = categories.filter(
            (c) => !c.knowledgeunitcount || c.knowledgeunitcount === 0
        ).length
        const totalUnits = categories.reduce(
            (sum, c) => sum + (c.knowledgeunitcount || 0),
            0
        )
        const subscribedCount = subscriptions.length

        return {
            totalCategories,
            rootCategoriesCount,
            emptyCategories,
            totalUnits,
            subscribedCount,
        }
    }, [categories, subscriptions])

    // System status
    const systemStatus: SystemStatus = useMemo(() => {
        if (stats.emptyCategories > stats.totalCategories * 0.5)
            return 'degraded'
        if (isLoading || isRefetching) return 'loading'
        return 'healthy'
    }, [stats, isLoading, isRefetching])

    const statusLabel = useMemo(() => {
        if (isRefetching) return t('common.refreshing', 'Refreshing...')
        if (stats.emptyCategories > 0)
            return t(
                'knowledgehub.categories.hasEmptyStatus',
                '{{count}} empty',
                { count: stats.emptyCategories }
            )
        return t('knowledgehub.categories.organizedStatus', 'Organized')
    }, [t, isRefetching, stats.emptyCategories])

    // Handlers - defined before smartActions that use them
    const handleEdit = useCallback(
        (category: Category) => {
            setEditingCategory(category)
            setParentLocked(false)
            form.reset({
                id: category.id,
                code: category.code,
                name: category.name,
                displayname: category.displayname,
                description: category.description || '',
                parentid: category.parentid ? String(category.parentid) : '',
                domaincontext: category.domaincontext || '',
                extractionrules: category.extractionrules || [],
                highimpactpatterns: category.highimpactpatterns || [],
            })
            setShowAiConfig(
                !!(
                    category.domaincontext ||
                    category.extractionrules?.length ||
                    category.highimpactpatterns?.length
                )
            )
            setRuleInput('')
            setPatternInput('')
            setShowForm(true)
        },
        [form]
    )

    const handleCreate = useCallback(() => {
        setEditingCategory(null)
        setParentLocked(false)
        form.reset({
            code: '',
            name: '',
            displayname: '',
            parentid: '',
            description: '',
            domaincontext: '',
            extractionrules: [],
            highimpactpatterns: [],
        })
        setShowAiConfig(false)
        setRuleInput('')
        setPatternInput('')
        setShowForm(true)
    }, [form])

    // Insight Grid
    const insights: InsightGridItem[] = useMemo(
        () => [
            {
                label: t(
                    'knowledgehub.categories.totalCategories',
                    'Total Categories'
                ),
                value: stats.totalCategories,
                subtext: t(
                    'knowledgehub.categories.rootCount',
                    '{{count}} root',
                    { count: stats.rootCategoriesCount }
                ),
                icon: <FolderTree className="w-5 h-5" />,
                status: stats.totalCategories > 0 ? 'good' : 'neutral',
            },
            {
                label: t('knowledgehub.categories.emptyCategories', 'Empty'),
                value: stats.emptyCategories,
                subtext:
                    stats.emptyCategories > 0
                        ? t(
                              'knowledgehub.categories.needsContent',
                              'Needs content'
                          )
                        : t(
                              'knowledgehub.categories.allPopulated',
                              'All populated'
                          ),
                icon: <Inbox className="w-5 h-5" />,
                status: stats.emptyCategories > 0 ? 'warning' : 'good',
            },
            {
                label: t('knowledgehub.categories.totalUnits', 'Total Units'),
                value: stats.totalUnits,
                subtext: t(
                    'knowledgehub.categories.acrossCategories',
                    'Across all categories'
                ),
                icon: <FileText className="w-5 h-5" />,
                status: 'neutral',
            },
            {
                label: t('knowledgehub.categories.subscribed', 'Subscribed'),
                value: stats.subscribedCount,
                subtext: t(
                    'knowledgehub.categories.notifications',
                    'Notifications enabled'
                ),
                icon: <Bell className="w-5 h-5" />,
                status: stats.subscribedCount > 0 ? 'good' : 'neutral',
            },
        ],
        [t, stats]
    )

    const handleAddChild = useCallback(
        (parentCategory: Category) => {
            setEditingCategory(null)
            setParentLocked(true)
            form.reset({
                code: '',
                name: '',
                displayname: '',
                parentid: String(parentCategory.id),
                description: '',
                domaincontext: '',
                extractionrules: [],
                highimpactpatterns: [],
            })
            setShowAiConfig(false)
            setRuleInput('')
            setPatternInput('')
            setShowForm(true)
        },
        [form]
    )

    const handleDeleteConfirm = useCallback(async () => {
        if (deleteConfirmId === null) return
        try {
            await deleteMutation.mutateAsync(deleteConfirmId)
            toast.success(
                t(
                    'knowledgehub.categories.deleted',
                    'Category deleted successfully'
                )
            )
        } catch {
            toast.error(
                t(
                    'knowledgehub.categories.deleteFailed',
                    'Failed to delete category'
                )
            )
        } finally {
            setDeleteConfirmId(null)
        }
    }, [deleteConfirmId, deleteMutation, t])

    const handleSave = useCallback(
        async (data: CategoryFormData) => {
            try {
                const request: SaveCategoryRequest = {
                    id: data.id,
                    code: data.code,
                    name: data.name,
                    displayname: data.displayname,
                    description: data.description || undefined,
                    parentid: data.parentid ? Number(data.parentid) : undefined,
                    domaincontext: data.domaincontext || undefined,
                    extractionrules: data.extractionrules,
                    highimpactpatterns: data.highimpactpatterns,
                }
                await saveMutation.mutateAsync(request)
                setShowForm(false)
                toast.success(
                    editingCategory
                        ? t(
                              'knowledgehub.categories.updated',
                              'Category updated successfully'
                          )
                        : t(
                              'knowledgehub.categories.created',
                              'Category created successfully'
                          )
                )
            } catch {
                toast.error(
                    t(
                        'knowledgehub.categories.saveFailed',
                        'Failed to save category'
                    )
                )
            }
        },
        [saveMutation, editingCategory, t]
    )

    const handleCancel = useCallback(() => {
        setShowForm(false)
        setEditingCategory(null)
        setParentLocked(false)
    }, [])

    // Drag-and-drop handler
    const handleMoveCategory = useCallback(
        async (categoryId: number, newParentId: number | null) => {
            const category = categories.find((c) => c.id === categoryId)
            if (!category) return
            try {
                await saveMutation.mutateAsync({
                    id: category.id,
                    code: category.code,
                    name: category.name,
                    displayname: category.displayname,
                    description: category.description,
                    parentid: newParentId ?? undefined,
                })
                toast.success(
                    t(
                        'knowledgehub.categories.moved',
                        'Category moved successfully'
                    )
                )
            } catch {
                toast.error(
                    t(
                        'knowledgehub.categories.moveFailed',
                        'Failed to move category'
                    )
                )
                refetch()
            }
        },
        [categories, saveMutation, t, refetch]
    )

    return (
        <div
            className="space-y-6 animate-fade-in"
            role="main"
            aria-label={t(
                'knowledgehub.categories.pageTitle',
                'Categories Management'
            )}
        >
            <Breadcrumb className="mb-2" />

            {/* Header with Status */}
            <PageHeader
                title={t('knowledgehub.categories.title', 'Categories')}
                subtitle={t(
                    'knowledgehub.categories.subtitle',
                    'Organize knowledge units into categories'
                )}
                icon={<FolderTree className="w-7 h-7 text-white" />}
                gradient="from-emerald-600 via-emerald-700 to-teal-800"
                status={{ type: systemStatus, label: statusLabel }}
                actions={
                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center bg-white/10 rounded-lg p-1">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
                                aria-label={t(
                                    'knowledgehub.categories.gridView',
                                    'Grid View'
                                )}
                            >
                                <List className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setViewMode('tree')}
                                className={`p-1.5 rounded-md transition-colors ${viewMode === 'tree' ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
                                aria-label={t(
                                    'knowledgehub.categories.treeView',
                                    'Tree View'
                                )}
                            >
                                <GitBranch className="w-4 h-4" />
                            </button>
                        </div>
                        <Button
                            variant="glass"
                            size="sm"
                            onClick={handleRefresh}
                            disabled={isLoading || isRefetching}
                            icon={
                                <RefreshCw
                                    className={
                                        isRefetching ? 'animate-spin' : ''
                                    }
                                />
                            }
                        >
                            {t('common.refresh', 'Refresh')}
                        </Button>
                        <Button
                            variant="glass"
                            size="sm"
                            onClick={handleCreate}
                            icon={<Plus />}
                            className="bg-white/20 hover:bg-white/30"
                        >
                            {t(
                                'knowledgehub.categories.addCategory',
                                'Add Category'
                            )}
                        </Button>
                    </div>
                }
            />

            {/* Insight Zone */}
            <InsightGrid insights={insights} columns={4} />

            {/* Add/Edit Modal */}
            <FormProvider {...form}>
                <Modal
                    isOpen={showForm}
                    onClose={handleCancel}
                    size="xl"
                    bordered
                    showCloseButton={false}
                    customHeader={
                        <div className="relative overflow-hidden rounded-xl p-3 bg-linear-to-br from-emerald-500 to-emerald-600">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                            <div className="relative flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                                        <FolderTree className="w-5 h-5 text-white" />
                                    </div>
                                    <div>
                                        <h4 className="font-display text-base font-semibold text-white">
                                            {editingCategory
                                                ? t(
                                                      'knowledgehub.categories.editCategory',
                                                      'Edit Category'
                                                  )
                                                : t(
                                                      'knowledgehub.categories.createCategory',
                                                      'Create Category'
                                                  )}
                                        </h4>
                                        <p className="text-xs text-white/80 font-body">
                                            {editingCategory
                                                ? editingCategory.code
                                                : t(
                                                      'knowledgehub.categories.createSubtitle',
                                                      'Add a new category to organize knowledge'
                                                  )}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
                                >
                                    <X className="w-4 h-4 text-white" />
                                </button>
                            </div>
                        </div>
                    }
                >
                    <form onSubmit={form.handleSubmit(handleSave)}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <RHFTextInput
                                name="code"
                                label={t(
                                    'knowledgehub.categories.code',
                                    'Code'
                                )}
                                transform={(v) =>
                                    v.toUpperCase().replace(/\s/g, '_')
                                }
                                placeholder="CATEGORY_CODE"
                                disabled={!!editingCategory}
                                required
                            />
                            <RHFTextInput
                                name="name"
                                label={t(
                                    'knowledgehub.categories.name',
                                    'Name'
                                )}
                                placeholder={t(
                                    'knowledgehub.categories.namePlaceholder',
                                    'Category Name'
                                )}
                                required
                            />
                            <RHFTextInput
                                name="displayname"
                                label={t(
                                    'knowledgehub.categories.displayName',
                                    'Display Name'
                                )}
                                placeholder={t(
                                    'knowledgehub.categories.displayNamePlaceholder',
                                    'Category Display Name'
                                )}
                                required
                            />
                            <RHFSelect
                                name="parentid"
                                label={t(
                                    'knowledgehub.categories.parentCategory',
                                    'Parent Category'
                                )}
                                options={parentOptions}
                                disabled={parentLocked}
                                placeholder={t(
                                    'knowledgehub.categories.selectParent',
                                    'Select parent category'
                                )}
                                clearable
                            />
                            <div className="sm:col-span-2">
                                <RHFTextarea
                                    name="description"
                                    label={t(
                                        'knowledgehub.categories.description',
                                        'Description'
                                    )}
                                    rows={2}
                                    placeholder={t(
                                        'knowledgehub.categories.descriptionPlaceholder',
                                        'Optional description'
                                    )}
                                    inputClassName="min-h-[60px]"
                                />
                            </div>
                        </div>

                        {/* AI Extraction Config - Collapsible */}
                        <div className="mt-4 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                            <button
                                type="button"
                                onClick={() => setShowAiConfig(!showAiConfig)}
                                className="w-full flex items-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors text-left"
                            >
                                {showAiConfig ? (
                                    <ChevronDown className="w-4 h-4 text-slate-500" />
                                ) : (
                                    <ChevronRight className="w-4 h-4 text-slate-500" />
                                )}
                                <Brain className="w-4 h-4 text-purple-500" />
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {t(
                                        'knowledgehub.categories.aiConfig',
                                        'AI Extraction Config'
                                    )}
                                </span>
                                <span className="text-xs text-slate-400 ml-auto">
                                    {t(
                                        'knowledgehub.categories.aiConfigHint',
                                        'Optional — helps AI understand this domain'
                                    )}
                                </span>
                            </button>
                            {showAiConfig && (
                                <div className="p-4 space-y-4 border-t border-slate-200 dark:border-slate-700">
                                    <RHFTextarea
                                        name="domaincontext"
                                        label={t(
                                            'knowledgehub.categories.domainContext',
                                            'Domain Context'
                                        )}
                                        rows={3}
                                        placeholder={t(
                                            'knowledgehub.categories.domainContextPlaceholder',
                                            'e.g. Policy Administration System for Indian insurance. Changes here affect policy lifecycle, premium calculations (IRDAI regulated).'
                                        )}
                                        inputClassName="min-h-[70px]"
                                    />

                                    {/* Extraction Rules */}
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                            {t(
                                                'knowledgehub.categories.extractionRules',
                                                'Extraction Rules'
                                            )}
                                        </label>
                                        <div className="flex gap-2 mb-2">
                                            <input
                                                type="text"
                                                value={ruleInput}
                                                onChange={(e) =>
                                                    setRuleInput(e.target.value)
                                                }
                                                onKeyDown={(e) => {
                                                    if (
                                                        e.key === 'Enter' &&
                                                        ruleInput.trim()
                                                    ) {
                                                        e.preventDefault()
                                                        const current =
                                                            form.getValues(
                                                                'extractionrules'
                                                            ) || []
                                                        form.setValue(
                                                            'extractionrules',
                                                            [
                                                                ...current,
                                                                ruleInput.trim(),
                                                            ]
                                                        )
                                                        setRuleInput('')
                                                    }
                                                }}
                                                placeholder={t(
                                                    'knowledgehub.categories.extractionRulePlaceholder',
                                                    'Type a rule and press Enter'
                                                )}
                                                className="flex-1 px-3 py-1.5 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (ruleInput.trim()) {
                                                        const current =
                                                            form.getValues(
                                                                'extractionrules'
                                                            ) || []
                                                        form.setValue(
                                                            'extractionrules',
                                                            [
                                                                ...current,
                                                                ruleInput.trim(),
                                                            ]
                                                        )
                                                        setRuleInput('')
                                                    }
                                                }}
                                                className="px-3 py-1.5 text-sm bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>
                                        {(form.watch('extractionrules') || [])
                                            .length > 0 && (
                                            <div className="flex flex-wrap gap-1.5">
                                                {(
                                                    form.watch(
                                                        'extractionrules'
                                                    ) || []
                                                ).map((rule, i) => (
                                                    <span
                                                        key={i}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 rounded-full border border-purple-200 dark:border-purple-800"
                                                    >
                                                        {rule}
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const current =
                                                                    form.getValues(
                                                                        'extractionrules'
                                                                    ) || []
                                                                form.setValue(
                                                                    'extractionrules',
                                                                    current.filter(
                                                                        (
                                                                            _,
                                                                            idx
                                                                        ) =>
                                                                            idx !==
                                                                            i
                                                                    )
                                                                )
                                                            }}
                                                            className="hover:text-red-500 transition-colors"
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* High Impact Patterns */}
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                            {t(
                                                'knowledgehub.categories.highImpactPatterns',
                                                'High Impact File Patterns'
                                            )}
                                        </label>
                                        <div className="flex gap-2 mb-2">
                                            <input
                                                type="text"
                                                value={patternInput}
                                                onChange={(e) =>
                                                    setPatternInput(
                                                        e.target.value
                                                    )
                                                }
                                                onKeyDown={(e) => {
                                                    if (
                                                        e.key === 'Enter' &&
                                                        patternInput.trim()
                                                    ) {
                                                        e.preventDefault()
                                                        const current =
                                                            form.getValues(
                                                                'highimpactpatterns'
                                                            ) || []
                                                        form.setValue(
                                                            'highimpactpatterns',
                                                            [
                                                                ...current,
                                                                patternInput.trim(),
                                                            ]
                                                        )
                                                        setPatternInput('')
                                                    }
                                                }}
                                                placeholder={t(
                                                    'knowledgehub.categories.highImpactPlaceholder',
                                                    'e.g. **/FormulaController.cs'
                                                )}
                                                className="flex-1 px-3 py-1.5 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (patternInput.trim()) {
                                                        const current =
                                                            form.getValues(
                                                                'highimpactpatterns'
                                                            ) || []
                                                        form.setValue(
                                                            'highimpactpatterns',
                                                            [
                                                                ...current,
                                                                patternInput.trim(),
                                                            ]
                                                        )
                                                        setPatternInput('')
                                                    }
                                                }}
                                                className="px-3 py-1.5 text-sm bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>
                                        {(
                                            form.watch('highimpactpatterns') ||
                                            []
                                        ).length > 0 && (
                                            <div className="flex flex-wrap gap-1.5">
                                                {(
                                                    form.watch(
                                                        'highimpactpatterns'
                                                    ) || []
                                                ).map((pattern, i) => (
                                                    <span
                                                        key={i}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 rounded-full border border-amber-200 dark:border-amber-800 font-mono"
                                                    >
                                                        {pattern}
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const current =
                                                                    form.getValues(
                                                                        'highimpactpatterns'
                                                                    ) || []
                                                                form.setValue(
                                                                    'highimpactpatterns',
                                                                    current.filter(
                                                                        (
                                                                            _,
                                                                            idx
                                                                        ) =>
                                                                            idx !==
                                                                            i
                                                                    )
                                                                )
                                                            }}
                                                            className="hover:text-red-500 transition-colors"
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
                            <button
                                type="button"
                                onClick={handleCancel}
                                disabled={saveMutation.isPending}
                                className="px-5 py-2 border border-slate-300 dark:border-slate-600 rounded-full text-gray-700 dark:text-gray-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 text-sm"
                            >
                                {t('common.cancel', 'Cancel')}
                            </button>
                            <button
                                type="submit"
                                disabled={saveMutation.isPending}
                                className="px-5 py-2 bg-linear-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-full font-medium transition-all duration-200 hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
                            >
                                {saveMutation.isPending ? (
                                    <>
                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                        {t('common.saving', 'Saving...')}
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-4 h-4" />
                                        {t('common.save', 'Save')}
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </Modal>
            </FormProvider>

            {/* Categories Grid / Tree */}
            {isLoading ? (
                <CategoriesListSkeleton count={5} />
            ) : categories.length === 0 ? (
                <Card className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                    <NoCategoriesState onAdd={handleCreate} />
                </Card>
            ) : viewMode === 'tree' ? (
                <Card className="p-4 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                    <CategoryTree
                        categories={categories}
                        onEdit={handleEdit}
                        onDelete={(id) => setDeleteConfirmId(id)}
                        onAddChild={handleAddChild}
                        onSelect={(cat) => handleViewUnits(cat.code)}
                        onMoveCategory={handleMoveCategory}
                        dragEnabled
                        subscribedCodes={subscribedCodes}
                        onToggleSubscription={toggleSubscription}
                    />
                </Card>
            ) : (
                <div
                    className="space-y-6"
                    role="list"
                    aria-label={t(
                        'knowledgehub.categories.listLabel',
                        'Categories list'
                    )}
                >
                    {groupedCategories.rootCategories.map(
                        (rootCategory, rootIndex) => {
                            const children =
                                groupedCategories.childMap.get(
                                    rootCategory.id
                                ) || []
                            const rootColorScheme = getCategoryColor(rootIndex)

                            return (
                                <div
                                    key={rootCategory.id}
                                    className="space-y-3"
                                >
                                    {/* Root Category Header */}
                                    <div className="flex items-center justify-between">
                                        <div
                                            className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
                                            onClick={() =>
                                                handleViewUnits(
                                                    rootCategory.code
                                                )
                                            }
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) =>
                                                e.key === 'Enter' &&
                                                handleViewUnits(
                                                    rootCategory.code
                                                )
                                            }
                                        >
                                            <div
                                                className={`w-10 h-10 rounded-lg ${rootColorScheme.light} flex items-center justify-center`}
                                            >
                                                <FolderTree
                                                    className={`w-5 h-5 ${rootColorScheme.text}`}
                                                />
                                            </div>
                                            <div>
                                                <h3
                                                    className="font-semibold text-slate-900 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                                                    title={
                                                        rootCategory.displayname
                                                    }
                                                >
                                                    {rootCategory.displayname}
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {rootCategory.description ||
                                                        rootCategory.code}
                                                </p>
                                            </div>
                                        </div>
                                        <div
                                            className="flex items-center gap-1"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <button
                                                onClick={() =>
                                                    toggleSubscription(
                                                        rootCategory
                                                    )
                                                }
                                                className={`p-1.5 rounded-lg transition-colors ${
                                                    subscribedCodes.has(
                                                        rootCategory.code
                                                    )
                                                        ? 'text-amber-500 hover:text-amber-600 bg-amber-50 dark:bg-amber-900/20'
                                                        : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20'
                                                }`}
                                                aria-label={
                                                    subscribedCodes.has(
                                                        rootCategory.code
                                                    )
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
                                                {subscribedCodes.has(
                                                    rootCategory.code
                                                ) ? (
                                                    <Bell className="w-4 h-4" />
                                                ) : (
                                                    <BellOff className="w-4 h-4" />
                                                )}
                                            </button>
                                            <button
                                                onClick={() =>
                                                    handleEdit(rootCategory)
                                                }
                                                className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg transition-colors"
                                                aria-label={`${t('common.edit', 'Edit')} ${rootCategory.displayname}`}
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() =>
                                                    handleAddChild(rootCategory)
                                                }
                                                className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg transition-colors"
                                                aria-label={`${t('knowledgehub.categories.addChild', 'Add child to')} ${rootCategory.displayname}`}
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() =>
                                                    setDeleteConfirmId(
                                                        rootCategory.id
                                                    )
                                                }
                                                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                                                aria-label={`${t('common.delete', 'Delete')} ${rootCategory.displayname}`}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Child Categories - Recursive rendering */}
                                    {children.length > 0 && (
                                        <div className="pl-4 border-l-2 border-slate-200 dark:border-slate-700 ml-5 space-y-4">
                                            {children.map((category, index) => {
                                                const colorScheme =
                                                    getCategoryColor(
                                                        rootIndex * 10 + index
                                                    )
                                                const grandchildren =
                                                    groupedCategories.childMap.get(
                                                        category.id
                                                    ) || []
                                                const hasGrandchildren =
                                                    grandchildren.length > 0

                                                return (
                                                    <div
                                                        key={category.id}
                                                        className="space-y-3"
                                                    >
                                                        {/* Sub-category as clickable header if it has children */}
                                                        {hasGrandchildren ? (
                                                            <>
                                                                <div className="flex items-center justify-between">
                                                                    <div
                                                                        className="flex items-center gap-2.5 cursor-pointer hover:opacity-80 transition-opacity"
                                                                        onClick={() =>
                                                                            handleViewUnits(
                                                                                category.code
                                                                            )
                                                                        }
                                                                        role="button"
                                                                        tabIndex={
                                                                            0
                                                                        }
                                                                        onKeyDown={(
                                                                            e
                                                                        ) =>
                                                                            e.key ===
                                                                                'Enter' &&
                                                                            handleViewUnits(
                                                                                category.code
                                                                            )
                                                                        }
                                                                    >
                                                                        <div
                                                                            className={`w-8 h-8 rounded-lg ${colorScheme.light} flex items-center justify-center`}
                                                                        >
                                                                            <FolderTree
                                                                                className={`w-4 h-4 ${colorScheme.text}`}
                                                                            />
                                                                        </div>
                                                                        <div>
                                                                            <h4 className="font-medium text-sm text-slate-900 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                                                                                {
                                                                                    category.displayname
                                                                                }
                                                                            </h4>
                                                                            <p className="text-2xs text-slate-500 dark:text-slate-400">
                                                                                {
                                                                                    category.code
                                                                                }{' '}
                                                                                •{' '}
                                                                                {category.knowledgeunitcount ||
                                                                                    0}{' '}
                                                                                units
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                    <div
                                                                        className="flex items-center gap-0.5"
                                                                        onClick={(
                                                                            e
                                                                        ) =>
                                                                            e.stopPropagation()
                                                                        }
                                                                    >
                                                                        <button
                                                                            onClick={() =>
                                                                                toggleSubscription(
                                                                                    category
                                                                                )
                                                                            }
                                                                            className={`p-1 rounded transition-colors ${
                                                                                subscribedCodes.has(
                                                                                    category.code
                                                                                )
                                                                                    ? 'text-amber-500 hover:text-amber-600 bg-amber-50 dark:bg-amber-900/20'
                                                                                    : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20'
                                                                            }`}
                                                                            aria-label={
                                                                                subscribedCodes.has(
                                                                                    category.code
                                                                                )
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
                                                                            {subscribedCodes.has(
                                                                                category.code
                                                                            ) ? (
                                                                                <Bell className="w-3.5 h-3.5" />
                                                                            ) : (
                                                                                <BellOff className="w-3.5 h-3.5" />
                                                                            )}
                                                                        </button>
                                                                        <button
                                                                            onClick={() =>
                                                                                handleEdit(
                                                                                    category
                                                                                )
                                                                            }
                                                                            className="p-1 text-slate-400 hover:text-emerald-600 rounded transition-colors"
                                                                        >
                                                                            <Edit2 className="w-3.5 h-3.5" />
                                                                        </button>
                                                                        <button
                                                                            onClick={() =>
                                                                                handleAddChild(
                                                                                    category
                                                                                )
                                                                            }
                                                                            className="p-1 text-slate-400 hover:text-emerald-600 rounded transition-colors"
                                                                        >
                                                                            <Plus className="w-3.5 h-3.5" />
                                                                        </button>
                                                                        <button
                                                                            onClick={() =>
                                                                                setDeleteConfirmId(
                                                                                    category.id
                                                                                )
                                                                            }
                                                                            className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                                                                        >
                                                                            <Trash2 className="w-3.5 h-3.5" />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                                {/* Grandchildren as cards */}
                                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pl-4 border-l-2 border-slate-200 dark:border-slate-700 ml-4">
                                                                    {grandchildren.map(
                                                                        (
                                                                            grandchild,
                                                                            gcIndex
                                                                        ) => {
                                                                            const gcColorScheme =
                                                                                getCategoryColor(
                                                                                    rootIndex *
                                                                                        100 +
                                                                                        index *
                                                                                            10 +
                                                                                        gcIndex
                                                                                )
                                                                            return (
                                                                                <Card
                                                                                    key={
                                                                                        grandchild.id
                                                                                    }
                                                                                    variant="default"
                                                                                    padding="none"
                                                                                    className="group overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer"
                                                                                    role="listitem"
                                                                                    onClick={() =>
                                                                                        handleViewUnits(
                                                                                            grandchild.code
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    <div
                                                                                        className={`h-1 bg-linear-to-r ${gcColorScheme.gradient}`}
                                                                                    />
                                                                                    <div className="p-3">
                                                                                        <div className="flex items-start justify-between gap-2">
                                                                                            <div className="flex items-start gap-2 flex-1 min-w-0">
                                                                                                <div
                                                                                                    className={`w-7 h-7 rounded-lg ${gcColorScheme.light} flex items-center justify-center shrink-0`}
                                                                                                >
                                                                                                    <FolderTree
                                                                                                        className={`w-3.5 h-3.5 ${gcColorScheme.text}`}
                                                                                                    />
                                                                                                </div>
                                                                                                <div className="flex-1 min-w-0">
                                                                                                    <h5
                                                                                                        className="font-medium text-xs text-slate-900 dark:text-slate-100 truncate group-hover:text-emerald-600 transition-colors"
                                                                                                        title={
                                                                                                            grandchild.displayname
                                                                                                        }
                                                                                                    >
                                                                                                        {
                                                                                                            grandchild.displayname
                                                                                                        }
                                                                                                    </h5>
                                                                                                    <span className="text-2xs text-slate-500 dark:text-slate-400">
                                                                                                        {grandchild.knowledgeunitcount ||
                                                                                                            0}{' '}
                                                                                                        units
                                                                                                    </span>
                                                                                                </div>
                                                                                            </div>
                                                                                            <div
                                                                                                className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                                                onClick={(
                                                                                                    e
                                                                                                ) =>
                                                                                                    e.stopPropagation()
                                                                                                }
                                                                                            >
                                                                                                <button
                                                                                                    onClick={() =>
                                                                                                        toggleSubscription(
                                                                                                            grandchild
                                                                                                        )
                                                                                                    }
                                                                                                    className={`p-1 rounded transition-colors ${
                                                                                                        subscribedCodes.has(
                                                                                                            grandchild.code
                                                                                                        )
                                                                                                            ? 'text-amber-500 hover:text-amber-600 bg-amber-50 dark:bg-amber-900/20'
                                                                                                            : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20'
                                                                                                    }`}
                                                                                                >
                                                                                                    {subscribedCodes.has(
                                                                                                        grandchild.code
                                                                                                    ) ? (
                                                                                                        <Bell className="w-3 h-3" />
                                                                                                    ) : (
                                                                                                        <BellOff className="w-3 h-3" />
                                                                                                    )}
                                                                                                </button>
                                                                                                <button
                                                                                                    onClick={() =>
                                                                                                        handleEdit(
                                                                                                            grandchild
                                                                                                        )
                                                                                                    }
                                                                                                    className="p-1 text-slate-400 hover:text-emerald-600 rounded transition-colors"
                                                                                                >
                                                                                                    <Edit2 className="w-3 h-3" />
                                                                                                </button>
                                                                                                <button
                                                                                                    onClick={() =>
                                                                                                        setDeleteConfirmId(
                                                                                                            grandchild.id
                                                                                                        )
                                                                                                    }
                                                                                                    className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                                                                                                >
                                                                                                    <Trash2 className="w-3 h-3" />
                                                                                                </button>
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                </Card>
                                                                            )
                                                                        }
                                                                    )}
                                                                </div>
                                                            </>
                                                        ) : (
                                                            /* Sub-category as card if no children */
                                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                                <Card
                                                                    variant="default"
                                                                    padding="none"
                                                                    className="group overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer"
                                                                    role="listitem"
                                                                    onClick={() =>
                                                                        handleViewUnits(
                                                                            category.code
                                                                        )
                                                                    }
                                                                >
                                                                    <div
                                                                        className={`h-1 bg-linear-to-r ${colorScheme.gradient}`}
                                                                    />
                                                                    <div className="p-4">
                                                                        <div className="flex items-start justify-between gap-2">
                                                                            <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                                                                <div
                                                                                    className={`w-9 h-9 rounded-lg ${colorScheme.light} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300`}
                                                                                >
                                                                                    <FolderTree
                                                                                        className={`w-4 h-4 ${colorScheme.text}`}
                                                                                    />
                                                                                </div>
                                                                                <div className="flex-1 min-w-0">
                                                                                    <h4
                                                                                        className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate group-hover:text-emerald-600 transition-colors"
                                                                                        title={
                                                                                            category.displayname
                                                                                        }
                                                                                    >
                                                                                        {
                                                                                            category.displayname
                                                                                        }
                                                                                    </h4>
                                                                                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                                                                        <span className="text-2xs font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                                                                                            {
                                                                                                category.code
                                                                                            }
                                                                                        </span>
                                                                                        <span className="flex items-center gap-1 text-2xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                                                                            <FileText className="w-2.5 h-2.5 shrink-0" />
                                                                                            {category.knowledgeunitcount ||
                                                                                                0}{' '}
                                                                                            {t(
                                                                                                'knowledgehub.categories.units',
                                                                                                'units'
                                                                                            )}
                                                                                        </span>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                            <div
                                                                                className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                                                                                role="group"
                                                                                onClick={(
                                                                                    e
                                                                                ) =>
                                                                                    e.stopPropagation()
                                                                                }
                                                                            >
                                                                                <button
                                                                                    onClick={() =>
                                                                                        toggleSubscription(
                                                                                            category
                                                                                        )
                                                                                    }
                                                                                    className={`p-1 rounded transition-colors ${
                                                                                        subscribedCodes.has(
                                                                                            category.code
                                                                                        )
                                                                                            ? 'text-amber-500 hover:text-amber-600 bg-amber-50 dark:bg-amber-900/20'
                                                                                            : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20'
                                                                                    }`}
                                                                                >
                                                                                    {subscribedCodes.has(
                                                                                        category.code
                                                                                    ) ? (
                                                                                        <Bell className="w-3.5 h-3.5" />
                                                                                    ) : (
                                                                                        <BellOff className="w-3.5 h-3.5" />
                                                                                    )}
                                                                                </button>
                                                                                <button
                                                                                    onClick={() =>
                                                                                        handleEdit(
                                                                                            category
                                                                                        )
                                                                                    }
                                                                                    className="p-1 text-slate-400 hover:text-emerald-600 rounded transition-colors"
                                                                                >
                                                                                    <Edit2 className="w-3.5 h-3.5" />
                                                                                </button>
                                                                                <button
                                                                                    onClick={() =>
                                                                                        handleAddChild(
                                                                                            category
                                                                                        )
                                                                                    }
                                                                                    className="p-1 text-slate-400 hover:text-emerald-600 rounded transition-colors"
                                                                                >
                                                                                    <Plus className="w-3.5 h-3.5" />
                                                                                </button>
                                                                                <button
                                                                                    onClick={() =>
                                                                                        setDeleteConfirmId(
                                                                                            category.id
                                                                                        )
                                                                                    }
                                                                                    className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                                                                                >
                                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                                </button>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </Card>
                                                            </div>
                                                        )}
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}
                                </div>
                            )
                        }
                    )}
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                isOpen={deleteConfirmId !== null}
                onClose={() => setDeleteConfirmId(null)}
                onConfirm={handleDeleteConfirm}
                title={t(
                    'knowledgehub.categories.deleteTitle',
                    'Delete Category'
                )}
                description={t(
                    'knowledgehub.categories.deleteDescription',
                    'Are you sure you want to delete this category? Knowledge units in this category will become uncategorized.'
                )}
                confirmLabel={t('common.delete', 'Delete')}
                variant="danger"
                isLoading={deleteMutation.isPending}
            />
        </div>
    )
}

// Export with ErrorBoundary wrapper
export const Categories: React.FC = () => (
    <ErrorBoundary>
        <CategoriesContent />
    </ErrorBoundary>
)

export default Categories
