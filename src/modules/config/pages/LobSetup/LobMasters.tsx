import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import clsx from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui'
import { useFeedback } from '@/components/ui/feedback/useFeedback'
import {
    getMasterTabsForLob,
    MASTER_TAB_KEYWORDS,
    MASTER_SIDEBAR_GROUPS,
} from './Masters/lobMasterTabs.config'
import { MasterEditModal } from './Masters/MasterEditModal'
import { useUpsertLobMasterKeyword } from './Masters/hooks/useUpsertLobMasterKeyword'
import type { MasterEditFormData } from './Masters/schemas/masterEdit.schema'
import {
    ModeMasterTab,
    CountryMasterTab,
    StateMasterTab,
    FundMasterTab,
    CustomMasterTab,
    InputMasterTab,
    MakeMasterTab,
    ModelMasterTab,
    RtoClusterMasterTab,
    RtoMasterTab,
    SubLobCategoryMapTab,
    VehicleMasterTab,
} from './Masters/tabs'
import { MasterTabId } from './Masters/types'

// ─── Tab ID → Component mapping

const TAB_COMPONENTS: Record<
    string,
    React.FC<{
        searchTerm: string
        masterLabel?: string
        keywordName?: string
        lobCode?: string | null
    }>
> = {
    mode: ModeMasterTab,
    country: CountryMasterTab,
    state: StateMasterTab,
    fund: FundMasterTab,
    custom: CustomMasterTab,
    input: InputMasterTab,
    make: MakeMasterTab,
    model: ModelMasterTab,
    rtoCluster: RtoClusterMasterTab,
    rto: RtoMasterTab,
    subLobCategory: SubLobCategoryMapTab,
    vehicle: VehicleMasterTab,
}

// ─── Main LobMasters Page

export function LobMasters() {
    const { t } = useTranslation()
    const { selectedConfig } = useAuthStore()
    const lobCode = selectedConfig?.lob

    const [searchParams, setSearchParams] = useSearchParams()
    const masterTabs = useMemo(() => getMasterTabsForLob(lobCode), [lobCode])

    const defaultTab = 'mode'
    const tabFromUrl = searchParams.get('tab')
    const tabIds: string[] = useMemo(
        () => masterTabs.map((t) => t.id),
        [masterTabs]
    )
    const activeTab =
        tabFromUrl && tabIds.includes(tabFromUrl) ? tabFromUrl : defaultTab

    const setActiveTab = (tabId: string) => {
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev)
                next.set('tab', tabId)
                return next
            },
            { replace: true }
        )
    }

    const [searchTerm, setSearchTerm] = useState('')
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const upsertMutation = useUpsertLobMasterKeyword()
    const { showSuccess } = useFeedback()

    // Track which accordion groups are expanded — always start with 'product' open
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => {
        const initial = new Set<string>(['product'])
        for (const group of MASTER_SIDEBAR_GROUPS) {
            if (group.tabIds.includes(activeTab as MasterTabId)) {
                initial.add(group.id)
            }
        }
        return initial
    })

    const toggleGroup = (groupId: string) => {
        setExpandedGroups((prev) => {
            const next = new Set(prev)
            if (next.has(groupId)) next.delete(groupId)
            else next.add(groupId)
            return next
        })
    }

    const handleSave = async (data: MasterEditFormData) => {
        await upsertMutation.mutateAsync({ formData: data })
        showSuccess(t('config.masters.toast.added', 'Data added successfully'))
        setIsAddModalOpen(false)
    }

    // Reset active tab when LOB changes
    useEffect(() => {
        if (tabFromUrl && !tabIds.includes(tabFromUrl)) {
            setActiveTab(defaultTab)
            setSearchTerm('')
        }
    }, [tabIds, tabFromUrl, defaultTab])

    // Auto-expand group when active tab changes
    useEffect(() => {
        for (const group of MASTER_SIDEBAR_GROUPS) {
            if (group.tabIds.includes(activeTab as MasterTabId)) {
                setExpandedGroups((prev) => {
                    if (prev.has(group.id)) return prev
                    return new Set(prev).add(group.id)
                })
            }
        }
    }, [activeTab])

    const activeConfig = masterTabs.find((tc) => tc.id === activeTab)
    const activeLabel = activeConfig
        ? t(activeConfig.labelKey, activeConfig.labelDefault)
        : 'Master'
    const activeMasterName = activeLabel.replace(' Master', '')

    const ActiveComponent = TAB_COMPONENTS[activeTab]

    // ─── Build grouped + ungrouped tabs

    const availableTabIds = new Set(masterTabs.map((t) => t.id))
    const groupedTabIds = new Set<string>()

    // Filter groups to only include tabs available for this LOB
    const visibleGroups = MASTER_SIDEBAR_GROUPS.map((group) => ({
        ...group,
        tabs: group.tabIds
            .filter((id) => availableTabIds.has(id))
            .map((id) => {
                groupedTabIds.add(id)
                return masterTabs.find((t) => t.id === id)!
            }),
    })).filter((group) => group.tabs.length > 0)

    // Tabs not in any group
    const ungroupedTabs = masterTabs.filter((t) => !groupedTabIds.has(t.id))

    // ─── Sidebar item renderer

    const renderSidebarItem = (tab: (typeof masterTabs)[number]) => {
        const Icon = tab.icon
        const isActive = activeTab === tab.id
        return (
            <li key={tab.id}>
                <button
                    type="button"
                    onClick={() => {
                        setActiveTab(tab.id)
                        setSearchTerm('')
                    }}
                    className={clsx(
                        'w-full flex items-center gap-3 pl-6 pr-4 py-2 text-[13px] font-medium transition-all duration-150 text-left',
                        'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                        isActive
                            ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border-r-[3px] border-primary-600 dark:border-primary-400'
                            : 'text-slate-600 dark:text-slate-400'
                    )}
                >
                    <Icon
                        className={clsx(
                            'w-3.5 h-3.5 shrink-0 transition-colors',
                            isActive
                                ? 'text-primary-600 dark:text-primary-400'
                                : 'text-slate-400 dark:text-slate-500'
                        )}
                    />
                    {t(tab.labelKey, tab.labelDefault).replace(' Master', '')}
                </button>
            </li>
        )
    }

    return (
        <div className="flex gap-4 min-h-[600px] mt-3">
            {/* ─── Accordion Sidebar ─── */}
            <nav className="w-56 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 shadow-sm overflow-hidden self-start sticky top-20">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t('config.masters.sidebar.title', 'Masters')}
                    </h4>
                </div>

                <div className="py-1">
                    {/* Grouped tabs */}
                    {visibleGroups.map((group) => {
                        const isExpanded = expandedGroups.has(group.id)
                        const hasActiveChild = group.tabs.some(
                            (tab) => tab.id === activeTab
                        )
                        return (
                            <div key={group.id}>
                                {/* Group header */}
                                <button
                                    type="button"
                                    onClick={() => toggleGroup(group.id)}
                                    className={clsx(
                                        'w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors',
                                        'hover:bg-slate-50 dark:hover:bg-slate-700/50',
                                        hasActiveChild
                                            ? 'text-primary-700 dark:text-primary-400'
                                            : 'text-slate-500 dark:text-slate-400'
                                    )}
                                >
                                    {t(group.labelKey, group.labelDefault)}
                                    <ChevronDown
                                        className={clsx(
                                            'w-3.5 h-3.5 transition-transform duration-200',
                                            isExpanded ? 'rotate-180' : ''
                                        )}
                                    />
                                </button>

                                {/* Group items */}
                                {isExpanded && (
                                    <ul className="pb-1">
                                        {group.tabs.map(renderSidebarItem)}
                                    </ul>
                                )}
                            </div>
                        )
                    })}

                    {/* Ungrouped tabs */}
                    {ungroupedTabs.length > 0 && (
                        <>
                            {visibleGroups.length > 0 && (
                                <div className="mx-3 my-1 border-t border-slate-200 dark:border-slate-700" />
                            )}
                            <ul className="py-1">
                                {ungroupedTabs.map((tab) => {
                                    const Icon = tab.icon
                                    const isActive = activeTab === tab.id
                                    return (
                                        <li key={tab.id}>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setActiveTab(tab.id)
                                                    setSearchTerm('')
                                                }}
                                                className={clsx(
                                                    'w-full flex items-center gap-3 pl-6 pr-4 py-2.5 text-[13px] font-medium transition-all duration-150 text-left',
                                                    'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                                                    isActive
                                                        ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border-r-[3px] border-primary-600 dark:border-primary-400'
                                                        : 'text-slate-600 dark:text-slate-400'
                                                )}
                                            >
                                                <Icon
                                                    className={clsx(
                                                        'w-3.5 h-3.5 shrink-0 transition-colors',
                                                        isActive
                                                            ? 'text-primary-600 dark:text-primary-400'
                                                            : 'text-slate-400 dark:text-slate-500'
                                                    )}
                                                />
                                                {t(
                                                    tab.labelKey,
                                                    tab.labelDefault
                                                )}
                                            </button>
                                        </li>
                                    )
                                })}
                            </ul>
                        </>
                    )}
                </div>
            </nav>

            {/* ─── Content Area ─── */}
            <div className="flex-1 min-w-0 space-y-4">
                {activeTab === 'mode' && (
                    <div className="flex items-center justify-between gap-4">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                            {activeLabel}
                        </h2>
                        <Button
                            variant="primary"
                            onClick={() => setIsAddModalOpen(true)}
                        >
                            {t('config.masters.addButton', 'Add {{master}}', {
                                master: activeMasterName,
                            })}
                        </Button>
                    </div>
                )}

                {ActiveComponent ? (
                    <ActiveComponent
                        searchTerm={searchTerm}
                        lobCode={lobCode}
                    />
                ) : null}
            </div>

            {/* Add Modal */}
            <MasterEditModal
                isOpen={isAddModalOpen}
                item={null}
                masterLabel={activeMasterName}
                keywordName={MASTER_TAB_KEYWORDS[activeTab as MasterTabId]}
                onClose={() => setIsAddModalOpen(false)}
                isSaving={upsertMutation.isPending}
                onSave={handleSave}
            />
        </div>
    )
}

export default LobMasters
