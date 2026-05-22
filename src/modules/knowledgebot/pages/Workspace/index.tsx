/**
 * Workspace - Unified three-panel experience (NotebookLM-inspired)
 * Left: SourcePicker, Center: Tabbed content (Chat/Search/View), Right: StudioSidebar
 */
import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
    MessageSquare,
    Search,
    FileText,
    PanelLeftClose,
    PanelLeftOpen,
    PanelRightClose,
    PanelRightOpen,
    Sparkles,
    Zap,
    BookOpen,
    HelpCircle,
    BarChart3,
    RefreshCw,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { clsx } from 'clsx'
import {
    SourcePicker,
    type SelectedSource,
} from '@/modules/knowledgebot/components/SourcePicker'
import { StudioSidebar } from '@/modules/knowledgebot/components/StudioSidebar'
import { ChatContent } from '@/modules/knowledgebot/pages/Chat'
import {
    knowledgeService,
    contentStudioService,
} from '@/modules/knowledgebot/services/knowledgeBotService'
import { ContentViewerModal } from '@/modules/knowledgebot/pages/ContentStudio/components/Viewers'
import { toast } from '@/utils/toast'
import type {
    ContentStudioListItem,
    ContentStudioOutput,
    ContentType,
    KnowledgeUnit,
} from '@/modules/knowledgebot/types'

type WorkspaceTab = 'chat' | 'search' | 'view'

interface WorkspaceProps {
    className?: string
}

// Tab configuration
const TABS: { id: WorkspaceTab; label: string; icon: React.ReactNode }[] = [
    { id: 'chat', label: 'Chat', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'search', label: 'Search', icon: <Search className="w-4 h-4" /> },
    { id: 'view', label: 'View', icon: <FileText className="w-4 h-4" /> },
]

export const Workspace: React.FC<WorkspaceProps> = ({ className = '' }) => {
    const { t } = useTranslation()
    const [searchParams, setSearchParams] = useSearchParams()

    // Panel visibility state - collapsed by default on mobile
    const [leftPanelOpen, setLeftPanelOpen] = useState(
        () => window.innerWidth >= 768
    )
    const [rightPanelOpen, setRightPanelOpen] = useState(
        () => window.innerWidth >= 1024
    )

    // Track if mobile view for overlay behavior
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768)

    // Update mobile state on resize
    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 768
            setIsMobile(mobile)
            // Auto-collapse panels when switching to mobile
            if (mobile) {
                setLeftPanelOpen(false)
                setRightPanelOpen(false)
            }
        }
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    // Active tab
    const [activeTab, setActiveTab] = useState<WorkspaceTab>(() => {
        const tab = searchParams.get('tab')
        return (tab as WorkspaceTab) || 'chat'
    })

    // Selected sources for context
    const [selectedSources, setSelectedSources] = useState<SelectedSource[]>([])

    // Search state for search tab
    const [searchQuery, setSearchQuery] = useState('')

    // Viewing unit for view tab
    const [viewingUnitId, setViewingUnitId] = useState<number | null>(null)

    // Quick generate dropdown
    const [quickGenerateOpen, setQuickGenerateOpen] = useState(false)

    // Content viewer modal
    const [viewingOutput, setViewingOutput] =
        useState<ContentStudioOutput | null>(null)
    const [isLoadingOutput, setIsLoadingOutput] = useState(false)

    // Fetch categories
    const {
        data: categories = [],
        isLoading: isLoadingCategories,
        refetch: refetchCategories,
    } = useQuery({
        queryKey: ['knowledgebot', 'categories'],
        queryFn: () => knowledgeService.getCategories(),
        staleTime: 5 * 60 * 1000,
    })

    // Fetch units for selected categories
    const selectedCategoryCodes = useMemo(() => {
        return selectedSources
            .filter((s) => s.type === 'category')
            .map((s) => s.id as string)
    }, [selectedSources])

    const { data: units = [], isLoading: isLoadingUnits } = useQuery({
        queryKey: ['knowledgebot', 'units', 'workspace', selectedCategoryCodes],
        queryFn: async () => {
            if (selectedCategoryCodes.length === 0) {
                // Fetch all units if no category selected
                return knowledgeService.getKnowledgeUnits(
                    undefined,
                    undefined,
                    1,
                    100
                )
            }
            // Fetch units for each selected category
            const results = await Promise.all(
                selectedCategoryCodes.map((code) =>
                    knowledgeService.getKnowledgeUnits(code, undefined, 1, 100)
                )
            )
            // Dedupe by id
            const unitMap = new Map<number, KnowledgeUnit>()
            results.forEach((r) => r.forEach((u) => unitMap.set(u.id, u)))
            return Array.from(unitMap.values())
        },
        staleTime: 30_000,
    })

    // Compute selected unit IDs for generation
    const selectedUnitIds = useMemo(() => {
        const unitIds = new Set<number>()

        // Add directly selected units
        selectedSources
            .filter((s) => s.type === 'unit')
            .forEach((s) => unitIds.add(s.id as number))

        // Add all units from selected categories (units were already fetched for these categories)
        if (selectedCategoryCodes.length > 0 && units.length > 0) {
            units.forEach((u) => unitIds.add(u.id))
        }

        return Array.from(unitIds)
    }, [selectedSources, selectedCategoryCodes, units])

    // Update URL when tab changes
    useEffect(() => {
        setSearchParams({ tab: activeTab }, { replace: true })
    }, [activeTab, setSearchParams])

    // Close quick generate dropdown on outside click
    useEffect(() => {
        if (!quickGenerateOpen) return
        const handleClickOutside = () => setQuickGenerateOpen(false)
        document.addEventListener('click', handleClickOutside)
        return () => document.removeEventListener('click', handleClickOutside)
    }, [quickGenerateOpen])

    // Handle tab change
    const handleTabChange = useCallback((tab: WorkspaceTab) => {
        setActiveTab(tab)
    }, [])

    // Handle source selection change
    const handleSourceSelectionChange = useCallback(
        (sources: SelectedSource[]) => {
            setSelectedSources(sources)
        },
        []
    )

    // Handle generation started
    const handleGenerationStarted = useCallback((_contentType: ContentType) => {
        // Could show a toast or update UI
        setQuickGenerateOpen(false)
    }, [])

    // Quick generate options
    const quickGenerateOptions = useMemo(
        () => [
            {
                type: 'flashcards' as ContentType,
                label: 'Flashcards',
                icon: <BookOpen className="w-4 h-4" />,
                color: 'text-violet-600 dark:text-violet-400',
            },
            {
                type: 'faq' as ContentType,
                label: 'FAQ',
                icon: <HelpCircle className="w-4 h-4" />,
                color: 'text-emerald-600 dark:text-emerald-400',
            },
            {
                type: 'study_guide' as ContentType,
                label: 'Study Guide',
                icon: <FileText className="w-4 h-4" />,
                color: 'text-blue-600 dark:text-blue-400',
            },
            {
                type: 'mind_map' as ContentType,
                label: 'Mind Map',
                icon: <BarChart3 className="w-4 h-4" />,
                color: 'text-amber-600 dark:text-amber-400',
            },
        ],
        []
    )

    // Handle view output - open in modal
    const handleViewOutput = useCallback(
        async (output: ContentStudioListItem) => {
            setIsLoadingOutput(true)
            try {
                const fullOutput = await contentStudioService.getOutputById(
                    output.id
                )
                setViewingOutput(fullOutput)
            } catch {
                toast.error(
                    t(
                        'knowledgehub.contentStudio.loadFailed',
                        'Failed to load output'
                    )
                )
            } finally {
                setIsLoadingOutput(false)
            }
        },
        [t]
    )

    // Handle unit view
    const handleViewUnit = useCallback((unitId: number) => {
        setViewingUnitId(unitId)
        setActiveTab('view')
    }, [])

    // Render main content based on active tab
    const renderMainContent = () => {
        switch (activeTab) {
            case 'chat':
                return (
                    <ChatContent
                        embedded
                        scopeKey="workspace"
                        categoryCode={
                            selectedCategoryCodes.length === 1
                                ? selectedCategoryCodes[0]
                                : undefined
                        }
                        className="h-full"
                    />
                )

            case 'search':
                return (
                    <div className="h-full flex flex-col">
                        {/* Search Header - Enhanced */}
                        <div className="shrink-0 p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-linear-to-r from-blue-50/50 to-cyan-50/50 dark:from-blue-900/10 dark:to-cyan-900/10">
                            <div className="relative max-w-2xl mx-auto">
                                <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-blue-500 dark:text-blue-400" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder={t(
                                        'knowledgehub.workspace.searchPlaceholder',
                                        'Search knowledge base...'
                                    )}
                                    className="w-full pl-10 sm:pl-12 pr-3 sm:pr-4 py-2.5 sm:py-3 text-sm sm:text-base bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-xs"
                                />
                            </div>
                            {selectedCategoryCodes.length > 0 && (
                                <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-2">
                                    {t(
                                        'knowledgehub.workspace.searchingIn',
                                        'Searching in {{count}} selected categories',
                                        { count: selectedCategoryCodes.length }
                                    )}
                                </p>
                            )}
                        </div>

                        {/* Search Results */}
                        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
                            {searchQuery.trim() ? (
                                <SearchResults
                                    query={searchQuery}
                                    categoryCodes={selectedCategoryCodes}
                                    onViewUnit={handleViewUnit}
                                />
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full text-center px-4">
                                    <div className="p-3 sm:p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 mb-3 sm:mb-4">
                                        <Search className="w-6 sm:w-8 h-6 sm:h-8 text-blue-500 dark:text-blue-400" />
                                    </div>
                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        {t(
                                            'knowledgehub.workspace.searchHintTitle',
                                            'Search Knowledge Base'
                                        )}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {t(
                                            'knowledgehub.workspace.searchHint',
                                            'Enter a search query to find knowledge units'
                                        )}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                )

            case 'view':
                return (
                    <div className="h-full flex flex-col">
                        {viewingUnitId ? (
                            <UnitViewer
                                unitId={viewingUnitId}
                                onClose={() => setViewingUnitId(null)}
                            />
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center px-4">
                                <div className="p-3 sm:p-4 rounded-2xl bg-slate-100 dark:bg-slate-700/50 mb-3 sm:mb-4">
                                    <FileText className="w-6 sm:w-8 h-6 sm:h-8 text-slate-400 dark:text-slate-500" />
                                </div>
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 text-center">
                                    {t(
                                        'knowledgehub.workspace.selectUnit',
                                        'Select a unit to view'
                                    )}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs text-center">
                                    {t(
                                        'knowledgehub.workspace.selectUnitHint',
                                        'Use search or click on a unit from the source picker'
                                    )}
                                </p>
                            </div>
                        )}
                    </div>
                )

            default:
                return null
        }
    }

    return (
        <div
            className={`flex flex-col h-[calc(100vh-4rem)] overflow-hidden bg-slate-50 dark:bg-slate-900 ${className}`}
        >
            {/* Workspace Header with Status */}
            <div className="flex items-center justify-between px-2 sm:px-4 py-2 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <Breadcrumb className="p-0! hidden sm:flex" />
                    {/* Status Indicator - compact on mobile */}
                    <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700/50">
                        <span className="flex h-2 w-2 relative">
                            <span
                                className={clsx(
                                    'animate-ping absolute inline-flex h-2 w-2 rounded-full opacity-75',
                                    selectedSources.length > 0
                                        ? 'bg-emerald-400'
                                        : 'bg-slate-400'
                                )}
                            />
                            <span
                                className={clsx(
                                    'relative inline-flex rounded-full h-2 w-2',
                                    selectedSources.length > 0
                                        ? 'bg-emerald-500'
                                        : 'bg-slate-400'
                                )}
                            />
                        </span>
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            <span className="hidden sm:inline">
                                {selectedSources.length > 0
                                    ? t(
                                          'knowledgehub.workspace.activeContext',
                                          'Context Active'
                                      )
                                    : t(
                                          'knowledgehub.workspace.noContext',
                                          'No Context'
                                      )}
                            </span>
                            <span className="sm:hidden">
                                {selectedSources.length > 0
                                    ? selectedSources.length
                                    : '0'}
                            </span>
                        </span>
                    </div>
                </div>

                {/* Quick Actions */}
                {selectedSources.length > 0 && (
                    <div className="relative shrink-0">
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Zap className="w-4 h-4" />}
                            onClick={() =>
                                setQuickGenerateOpen(!quickGenerateOpen)
                            }
                            className="bg-linear-to-r! from-violet-600! to-purple-600! hover:from-violet-700! hover:to-purple-700! shadow-md shadow-violet-500/20"
                        >
                            <span className="hidden sm:inline">
                                {t(
                                    'knowledgehub.workspace.quickGenerate',
                                    'Quick Generate'
                                )}
                            </span>
                        </Button>

                        {/* Quick Generate Dropdown */}
                        {quickGenerateOpen && (
                            <div className="absolute right-0 top-full mt-2 w-44 sm:w-48 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl z-50 overflow-hidden animate-fade-in">
                                <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-700">
                                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                        {t(
                                            'knowledgehub.workspace.generateFrom',
                                            'Generate from {{count}} sources',
                                            { count: selectedSources.length }
                                        )}
                                    </p>
                                </div>
                                {quickGenerateOptions.map((option) => (
                                    <button
                                        key={option.type}
                                        onClick={() => {
                                            handleGenerationStarted(option.type)
                                            // Trigger generation through StudioSidebar if available
                                        }}
                                        className="w-full flex items-center gap-2.5 sm:gap-3 px-3 py-2 sm:py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        <span className={option.color}>
                                            {option.icon}
                                        </span>
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
            <div className="flex flex-1 min-h-0 relative">
                {/* Mobile Overlay Backdrop */}
                {isMobile && (leftPanelOpen || rightPanelOpen) && (
                    <div
                        className="absolute inset-0 bg-black/50 z-30 md:hidden"
                        onClick={() => {
                            setLeftPanelOpen(false)
                            setRightPanelOpen(false)
                        }}
                    />
                )}

                {/* Left Panel - Source Picker */}
                <div
                    className={clsx(
                        'shrink-0 border-r border-slate-200 dark:border-slate-700 transition-all duration-300 flex flex-col overflow-hidden bg-white dark:bg-slate-800',
                        // Mobile: overlay style
                        isMobile && 'absolute left-0 top-0 bottom-0 z-40',
                        // Desktop: inline style
                        !isMobile && leftPanelOpen && 'w-72',
                        !isMobile && !leftPanelOpen && 'w-0',
                        // Mobile: slide in/out
                        isMobile && leftPanelOpen && 'w-72 translate-x-0',
                        isMobile && !leftPanelOpen && 'w-72 -translate-x-full'
                    )}
                >
                    {/* Panel Header */}
                    {leftPanelOpen && (
                        <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-slate-700 bg-linear-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/10">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="p-1.5 rounded-lg bg-violet-100 dark:bg-violet-800/40">
                                        <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                                    </div>
                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                        {t(
                                            'knowledgehub.workspace.sources',
                                            'Sources'
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    {selectedSources.length > 0 && (
                                        <span className="text-xs px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-800/40 text-violet-700 dark:text-violet-300 font-medium">
                                            {selectedSources.length}
                                        </span>
                                    )}
                                    <button
                                        onClick={() => refetchCategories()}
                                        aria-label={t(
                                            'common.refresh',
                                            'Refresh'
                                        )}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-violet-100 dark:hover:bg-violet-800/40 transition-colors"
                                    >
                                        <RefreshCw className="w-4 h-4" />
                                    </button>
                                    {/* Mobile close button */}
                                    {isMobile && (
                                        <button
                                            onClick={() =>
                                                setLeftPanelOpen(false)
                                            }
                                            className="p-1.5 rounded-lg hover:bg-violet-100 dark:hover:bg-violet-800/40 text-slate-500 hover:text-slate-700 dark:text-slate-400"
                                            aria-label={t(
                                                'ui.knowledgeWorkspace.closeSourcesPanel',
                                                'Close sources panel'
                                            )}
                                        >
                                            <PanelLeftClose className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                    <SourcePicker
                        categories={categories}
                        units={units}
                        selectedSources={selectedSources}
                        onSelectionChange={handleSourceSelectionChange}
                        isLoading={isLoadingCategories}
                        isLoadingUnits={isLoadingUnits}
                        hideHeader
                        className="flex-1 overflow-hidden"
                    />
                </div>

                {/* Main Panel */}
                <div className="flex-1 flex flex-col min-w-0">
                    {/* Tab Bar - Mission Control styled */}
                    <div className="shrink-0 flex items-center justify-between px-2 sm:px-3 py-1.5 border-b border-slate-200 dark:border-slate-700 bg-linear-to-r from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-800/50">
                        <div className="flex items-center gap-1">
                            {/* Left Panel Toggle */}
                            <Tooltip
                                content={
                                    leftPanelOpen
                                        ? t('common.hidePanel', 'Hide sources')
                                        : t('common.showPanel', 'Show sources')
                                }
                            >
                                <button
                                    onClick={() =>
                                        setLeftPanelOpen(!leftPanelOpen)
                                    }
                                    aria-label={
                                        leftPanelOpen
                                            ? t(
                                                  'ui.knowledgeWorkspace.hideSources',
                                                  'Hide sources'
                                              )
                                            : t(
                                                  'ui.knowledgeWorkspace.showSources',
                                                  'Show sources'
                                              )
                                    }
                                    className={clsx(
                                        'p-1.5 rounded-lg transition-colors',
                                        leftPanelOpen
                                            ? 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/30'
                                            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                                    )}
                                >
                                    {leftPanelOpen ? (
                                        <PanelLeftClose className="w-5 h-5" />
                                    ) : (
                                        <PanelLeftOpen className="w-5 h-5" />
                                    )}
                                </button>
                            </Tooltip>

                            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1 sm:mx-1.5" />

                            {/* Tabs */}
                            <div className="flex items-center gap-0.5 bg-white dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700 shadow-xs">
                                {TABS.map((tab) => (
                                    <button
                                        key={tab.id}
                                        onClick={() => handleTabChange(tab.id)}
                                        className={clsx(
                                            'flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200',
                                            activeTab === tab.id
                                                ? 'bg-linear-to-r from-violet-500 to-purple-600 text-white shadow-xs'
                                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                                        )}
                                    >
                                        {tab.icon}
                                        <span className="hidden sm:inline">
                                            {t(
                                                `knowledgehub.workspace.tab.${tab.id}`,
                                                tab.label
                                            )}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            {/* Context indicator - compact, hidden on smallest screens */}
                            {selectedSources.length > 0 && (
                                <div className="hidden xs:flex items-center gap-1.5 px-2 py-1 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800/50 mr-1">
                                    <Sparkles className="w-3 h-3 text-emerald-500" />
                                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                                        {selectedSources.length}
                                    </span>
                                </div>
                            )}

                            {/* Right Panel Toggle */}
                            <Tooltip
                                content={
                                    rightPanelOpen
                                        ? t('common.hideStudio', 'Hide studio')
                                        : t('common.showStudio', 'Show studio')
                                }
                            >
                                <button
                                    onClick={() =>
                                        setRightPanelOpen(!rightPanelOpen)
                                    }
                                    aria-label={
                                        rightPanelOpen
                                            ? t(
                                                  'ui.knowledgeWorkspace.hideStudio',
                                                  'Hide studio'
                                              )
                                            : t(
                                                  'ui.knowledgeWorkspace.showStudio',
                                                  'Show studio'
                                              )
                                    }
                                    className={clsx(
                                        'p-1.5 rounded-lg transition-colors',
                                        rightPanelOpen
                                            ? 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/30'
                                            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                                    )}
                                >
                                    {rightPanelOpen ? (
                                        <PanelRightClose className="w-5 h-5" />
                                    ) : (
                                        <PanelRightOpen className="w-5 h-5" />
                                    )}
                                </button>
                            </Tooltip>
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div className="flex-1 overflow-hidden bg-white dark:bg-slate-800">
                        {renderMainContent()}
                    </div>
                </div>

                {/* Right Panel - Studio Sidebar */}
                <div
                    className={clsx(
                        'shrink-0 border-l border-slate-200 dark:border-slate-700 transition-all duration-300 flex flex-col overflow-hidden bg-white dark:bg-slate-800',
                        // Mobile: overlay style
                        isMobile && 'absolute right-0 top-0 bottom-0 z-40',
                        // Desktop: inline style
                        !isMobile && rightPanelOpen && 'w-64',
                        !isMobile && !rightPanelOpen && 'w-0',
                        // Mobile: slide in/out
                        isMobile && rightPanelOpen && 'w-64 translate-x-0',
                        isMobile && !rightPanelOpen && 'w-64 translate-x-full'
                    )}
                >
                    {/* Panel Header */}
                    {rightPanelOpen && (
                        <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-slate-700 bg-linear-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/10">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-800/40">
                                        <Zap className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                    </div>
                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                        {t(
                                            'knowledgehub.workspace.studio',
                                            'Studio'
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    {/* Mobile close button */}
                                    {isMobile && (
                                        <button
                                            onClick={() =>
                                                setRightPanelOpen(false)
                                            }
                                            className="p-1.5 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-800/40 text-slate-500 hover:text-slate-700 dark:text-slate-400"
                                            aria-label={t(
                                                'ui.knowledgeWorkspace.closeStudioPanel',
                                                'Close studio panel'
                                            )}
                                        >
                                            <PanelRightClose className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                    <StudioSidebar
                        selectedUnitIds={selectedUnitIds}
                        categoryCode={
                            selectedCategoryCodes.length === 1
                                ? selectedCategoryCodes[0]
                                : undefined
                        }
                        onGenerationStarted={handleGenerationStarted}
                        onViewOutput={handleViewOutput}
                        hideHeader
                        className="flex-1 overflow-hidden"
                    />
                </div>
            </div>

            {/* Content Viewer Modal */}
            <ContentViewerModal
                isOpen={!!viewingOutput || isLoadingOutput}
                onClose={() => setViewingOutput(null)}
                output={viewingOutput}
                isLoading={isLoadingOutput}
            />
        </div>
    )
}

// Search Results Component
const SearchResults: React.FC<{
    query: string
    categoryCodes: string[]
    onViewUnit: (unitId: number) => void
}> = ({ query, categoryCodes, onViewUnit }) => {
    const { t } = useTranslation()

    const { data: results = [], isLoading } = useQuery({
        queryKey: ['knowledgebot', 'search', query, categoryCodes],
        queryFn: () =>
            knowledgeService.searchKnowledge({
                query,
                categorycode:
                    categoryCodes.length === 1 ? categoryCodes[0] : undefined,
                maxresults: 20,
            }),
        enabled: query.trim().length > 0,
        staleTime: 30_000,
    })

    if (isLoading) {
        return (
            <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                    <div
                        key={i}
                        className="animate-pulse bg-slate-100 dark:bg-slate-700 rounded-xl h-20"
                    />
                ))}
            </div>
        )
    }

    if (results.length === 0) {
        return (
            <div className="text-center py-8 sm:py-12 text-slate-500 dark:text-slate-400 px-4">
                <Search className="w-6 sm:w-8 h-6 sm:h-8 mx-auto mb-3 opacity-30" />
                <p>
                    {t('knowledgehub.workspace.noResults', 'No results found')}
                </p>
                <p className="text-sm mt-1">
                    {t(
                        'knowledgehub.workspace.tryDifferent',
                        'Try different keywords'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-2 sm:space-y-3">
            {results.map((result, index) => (
                <button
                    key={result.knowledgeunitid || index}
                    onClick={() =>
                        result.knowledgeunitid &&
                        onViewUnit(result.knowledgeunitid)
                    }
                    className="w-full text-left p-3 sm:p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-md transition-all group"
                >
                    <div className="flex items-start gap-2.5 sm:gap-3">
                        <div className="shrink-0 w-7 sm:w-8 h-7 sm:h-8 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                            <FileText className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200 group-hover:text-primary-600 dark:group-hover:text-primary-400 truncate">
                                {result.title}
                            </h4>
                            {result.snippet && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                                    {result.snippet}
                                </p>
                            )}
                            {result.similarity !== undefined && (
                                <span className="inline-block mt-2 text-2xs px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-slate-500 dark:text-slate-400">
                                    {Math.round(result.similarity * 100)}% match
                                </span>
                            )}
                        </div>
                    </div>
                </button>
            ))}
        </div>
    )
}

// Unit Viewer Component
const UnitViewer: React.FC<{
    unitId: number
    onClose: () => void
}> = ({ unitId, onClose }) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const { data: unit, isLoading } = useQuery({
        queryKey: ['knowledgebot', 'unit', unitId],
        queryFn: () => knowledgeService.getKnowledgeUnitById(unitId),
        staleTime: 5 * 60 * 1000,
    })

    if (isLoading) {
        return (
            <div className="h-full flex items-center justify-center">
                <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
            </div>
        )
    }

    if (!unit) {
        return (
            <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400">
                <p>
                    {t('knowledgehub.workspace.unitNotFound', 'Unit not found')}
                </p>
            </div>
        )
    }

    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="shrink-0 p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base sm:text-lg font-semibold text-slate-800 dark:text-slate-100 truncate min-w-0 flex-1">
                        {unit.title}
                    </h2>
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <button
                            onClick={() =>
                                navigate(`/knowledgehub/units/${unitId}`)
                            }
                            className="text-xs sm:text-sm text-primary-600 dark:text-primary-400 hover:underline whitespace-nowrap"
                        >
                            {t('common.viewFull', 'View full')}
                        </button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onClose}
                            aria-label={t('common.close', 'Close')}
                            icon={<span className="text-lg">&times;</span>}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        />
                    </div>
                </div>
                {unit.categorycode && (
                    <span className="inline-block mt-2 text-xs px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded-full text-slate-600 dark:text-slate-400">
                        {unit.categorycode}
                    </span>
                )}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-4">
                <div
                    className="prose prose-sm dark:prose-invert max-w-none"
                    dangerouslySetInnerHTML={{
                        __html: unit.content || unit.summary || '',
                    }}
                />
            </div>
        </div>
    )
}

export default Workspace
