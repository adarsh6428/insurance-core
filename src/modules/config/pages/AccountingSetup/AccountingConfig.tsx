/**
 * Accounting Configuration Panel
 * Two-level hierarchy: Master Data + Group-centric configuration with stepper wizard
 *
 * Design: Premium fintech dashboard with refined luxury aesthetics,
 * glassmorphism, and sophisticated micro-interactions.
 */

import React, { useState, useMemo } from 'react'
import { formatDisplayDate } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import {
    Layers,
    Plus,
    Settings2,
    ArrowRightLeft,
    Filter,
    Braces,
    Link2,
    Trash2,
    Pencil,
    Lock,
    Search,
    BookOpen,
    ScrollText,
    Building2,
    Database,
    ChevronRight,
    ChevronLeft,
    X,
    Hash,
    FileText,
    ArrowLeft,
    Check,
    Puzzle,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useNavigate } from 'react-router-dom'
import { useUrlState } from '@/hooks/useUrlState'

import {
    Button,
    Modal,
    ConfirmModal,
    Badge,
    Input,
    Textarea,
} from '@/components/ui'
import { useFeedback } from '@/components/ui/feedback'
import {
    useAccountingGroups,
    useSaveAccountingGroup,
    useDeleteAccountingGroup,
    useLedgers,
    useRuleMasters,
    useHouseBanks,
    useTransactionMappings,
    useScenarioDependencies,
    useScenarioData,
    useScenarioRuleMappings,
} from '@/hooks/queries'
import type { AccountingGroupMaster } from '@/types/accountingConfig.types'

import { canModifyRow } from './helpers'
import {
    HousebankPanel,
    LedgersPanel,
    RuleMasterPanel,
    TransactionsPanel,
    DependenciesPanel,
    ScenariosPanel,
    RuleMappingsPanel,
    COASetupPanel,
} from './panels'

// ===== Types =====

type ViewMode = 'overview' | 'master' | 'group-config'
type MasterTab = 'housebanks' | 'ledgers' | 'rules' | 'coa'
type GroupStep = 'transactions' | 'dependencies' | 'scenarios' | 'rules'

interface GroupStats {
    transactions: number
    dependencies: number
    scenarios: number
    ruleMappings: number
}

// ===== Step Configuration =====

const GROUP_STEPS: {
    key: GroupStep
    label: string
    icon: React.ElementType
    description: string
}[] = [
    {
        key: 'transactions',
        label: 'Transactions',
        icon: ArrowRightLeft,
        description: 'Map transactions to this group',
    },
    {
        key: 'dependencies',
        label: 'Filter Columns',
        icon: Filter,
        description: 'Define filter/output columns',
    },
    {
        key: 'scenarios',
        label: 'Matching Patterns',
        icon: Braces,
        description: 'Create pattern combinations',
    },
    {
        key: 'rules',
        label: 'Rule Mapping',
        icon: Link2,
        description: 'Assign rules to patterns',
    },
]

// ===== Master Data Inline Bar (Collapsible) =====

interface MasterDataBarProps {
    houseBanks: number
    ledgers: number
    rules: number
    onNavigate: (tab: MasterTab) => void
    isExpanded: boolean
    onToggle: () => void
}

const MasterDataBar: React.FC<MasterDataBarProps> = ({
    houseBanks,
    ledgers,
    rules,
    onNavigate,
    isExpanded,
    onToggle,
}) => {
    const { t } = useTranslation()

    return (
        <div className="mb-4">
            {/* Collapsible header */}
            <button
                onClick={onToggle}
                className="flex items-center gap-2 px-3 py-2 w-full rounded-lg bg-slate-100/80 dark:bg-slate-800/50 hover:bg-slate-200/80 dark:hover:bg-slate-700/50 transition-colors group"
            >
                <Database className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-body font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                    {t('accountingSetup.masterData', 'Master Data')}
                </span>
                <Badge variant="default" size="xs">
                    {t('accountingSetup.oneTimeSetup', 'One-time setup')}
                </Badge>
                <div className="flex-1" />
                <ChevronRight
                    className={clsx(
                        'w-4 h-4 text-slate-400 transition-transform',
                        isExpanded && 'rotate-90'
                    )}
                />
            </button>

            {/* Expanded content */}
            {isExpanded && (
                <div className="flex items-center gap-2 mt-2 animate-fade-in">
                    {[
                        {
                            key: 'housebanks' as const,
                            label: t(
                                'accountingSetup.tabs.housebanks',
                                'House Banks'
                            ),
                            count: houseBanks,
                            icon: Building2,
                            color: 'primary',
                        },
                        {
                            key: 'ledgers' as const,
                            label: t('accountingSetup.tabs.ledgers', 'Ledgers'),
                            count: ledgers,
                            icon: BookOpen,
                            color: 'emerald',
                        },
                        {
                            key: 'coa' as const,
                            label: t('accountingSetup.tabs.coa', 'COA Setup'),
                            count: 0,
                            icon: Puzzle,
                            color: 'primary',
                        },
                        {
                            key: 'rules' as const,
                            label: t(
                                'accountingSetup.tabs.rulesLibrary',
                                'Rules Library'
                            ),
                            count: rules,
                            icon: ScrollText,
                            color: 'secondary',
                        },
                    ].map((item) => (
                        <button
                            key={item.key}
                            onClick={() => onNavigate(item.key)}
                            className={clsx(
                                'flex items-center gap-2 px-3 py-2 rounded-lg transition-all hover:shadow-xs',
                                'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700',
                                'hover:border-primary-300 dark:hover:border-primary-700'
                            )}
                        >
                            <item.icon
                                className={clsx(
                                    'w-4 h-4',
                                    item.color === 'primary' &&
                                        'text-primary-500',
                                    item.color === 'emerald' &&
                                        'text-emerald-500',
                                    item.color === 'secondary' &&
                                        'text-secondary-500'
                                )}
                            />
                            <span className="text-sm font-body text-slate-700 dark:text-slate-300">
                                {item.label}
                            </span>
                            {item.count > 0 && (
                                <Badge variant="default" size="xs">
                                    {item.count}
                                </Badge>
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}

// ===== Group List Item (Table Row Style) =====

interface GroupListItemProps {
    group: AccountingGroupMaster
    stats: GroupStats
    onConfigure: () => void
    onEdit: () => void
    onDelete: () => void
    canModify: boolean
}

const GroupListItem: React.FC<GroupListItemProps> = ({
    group,
    stats,
    onConfigure,
    onEdit,
    onDelete,
    canModify,
}) => {
    const { t } = useTranslation()

    const steps = [
        {
            key: 'transactions',
            label: t('accountingSetup.tabs.transactions', 'Transactions'),
            icon: ArrowRightLeft,
            done: stats.transactions > 0,
            count: stats.transactions,
        },
        {
            key: 'columns',
            label: t('accountingSetup.tabs.dependencies', 'Filter Columns'),
            icon: Filter,
            done: stats.dependencies > 0,
            count: stats.dependencies,
        },
        {
            key: 'patterns',
            label: t('accountingSetup.tabs.scenarios', 'Matching Patterns'),
            icon: Braces,
            done: stats.scenarios > 0,
            count: stats.scenarios,
        },
        {
            key: 'rules',
            label: t('accountingSetup.tabs.rules', 'Rules'),
            icon: Link2,
            done: stats.ruleMappings > 0,
            count: stats.ruleMappings,
        },
    ]
    const completedSteps = steps.filter((s) => s.done).length
    const isComplete = completedSteps === 4

    return (
        <div
            className={clsx(
                'flex items-center gap-4 px-4 py-3 rounded-xl transition-all cursor-pointer group',
                'bg-white dark:bg-slate-800/50',
                'border border-slate-100 dark:border-slate-700/50 hover:border-primary-200 dark:hover:border-primary-800',
                'hover:shadow-md hover:shadow-primary-500-5',
                isComplete &&
                    'bg-emerald-50/30 dark:bg-emerald-900/10 border-emerald-200/50 dark:border-emerald-800/30'
            )}
            onClick={onConfigure}
        >
            {/* Status indicator */}
            <div
                className={clsx(
                    'w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-800',
                    isComplete
                        ? 'bg-emerald-500 ring-emerald-200 dark:ring-emerald-800'
                        : completedSteps > 0
                          ? 'bg-amber-500 ring-amber-200 dark:ring-amber-800'
                          : 'bg-slate-300 dark:bg-slate-600 ring-slate-100 dark:ring-slate-700'
                )}
            />

            {/* Group info */}
            <div className="min-w-0 w-48 shrink-0">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-display font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {group.accountinggroupdescription ||
                            group.accountinggroupcode}
                    </span>
                    {!canModify && (
                        <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                    )}
                </div>
                <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
                    {group.accountinggroupcode}
                </span>
            </div>

            {/* Progress steps - proper names with icons (right-aligned) */}
            <div className="flex-1 flex items-center justify-end gap-2">
                {steps.map((step) => {
                    const Icon = step.icon
                    return (
                        <div
                            key={step.key}
                            className={clsx(
                                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors',
                                step.done
                                    ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-slate-50 dark:bg-slate-700/30 text-slate-400 dark:text-slate-500'
                            )}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            <span className="hidden xl:inline">
                                {step.label}
                            </span>
                            <span
                                className={clsx(
                                    'min-w-[1.25rem] h-5 flex items-center justify-center rounded text-[10px] font-bold',
                                    step.done
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-slate-200 dark:bg-slate-600 text-slate-500 dark:text-slate-400'
                                )}
                            >
                                {step.done ? (
                                    <Check className="w-3 h-3" />
                                ) : (
                                    step.count
                                )}
                            </span>
                        </div>
                    )
                })}
            </div>

            {/* Completion badge */}
            <Badge
                variant={
                    isComplete
                        ? 'success'
                        : completedSteps > 0
                          ? 'warning'
                          : 'default'
                }
                size="sm"
                className="min-w-[56px] justify-center"
            >
                {isComplete
                    ? t('common.complete', 'Complete')
                    : `${completedSteps}/4`}
            </Badge>

            {/* Actions */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onEdit()
                    }}
                    className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-md transition-colors"
                    title={t('common.edit', 'Edit')}
                >
                    <Pencil className="w-4 h-4" />
                </button>
                {canModify && (
                    <button
                        onClick={(e) => {
                            e.stopPropagation()
                            onDelete()
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-600 rounded-md transition-colors"
                        title={t('common.delete', 'Delete')}
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                )}
                <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-primary-500 ml-1" />
            </div>
        </div>
    )
}

// ===== Stepper Component =====

interface StepperProps {
    steps: typeof GROUP_STEPS
    currentStep: GroupStep
    onStepChange: (step: GroupStep) => void
    completedSteps: Set<GroupStep>
}

const Stepper: React.FC<StepperProps> = ({
    steps,
    currentStep,
    onStepChange,
    completedSteps,
}) => {
    const currentIdx = steps.findIndex((s) => s.key === currentStep)

    return (
        <div className="flex items-center justify-between px-3 py-2 bg-linear-to-r from-slate-50 via-white to-slate-50 dark:from-slate-800/80 dark:via-slate-800 dark:to-slate-800/80 border-b border-slate-200 dark:border-slate-700">
            {steps.map((step, idx) => {
                const isActive = step.key === currentStep
                const isCompleted = completedSteps.has(step.key)
                const isPast = idx < currentIdx
                const Icon = step.icon

                return (
                    <React.Fragment key={step.key}>
                        <button
                            onClick={() => onStepChange(step.key)}
                            className={clsx(
                                'flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-all',
                                isActive
                                    ? 'bg-primary-50 dark:bg-slate-700 ring-2 ring-primary-500-30'
                                    : 'hover:bg-slate-100 dark:hover:bg-slate-700/50'
                            )}
                        >
                            <div
                                className={clsx(
                                    'w-7 h-7 rounded-lg flex items-center justify-center transition-all',
                                    isActive
                                        ? 'bg-primary-500 text-white shadow-md shadow-primary-500-30'
                                        : isCompleted || isPast
                                          ? 'bg-emerald-500 text-white'
                                          : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                )}
                            >
                                {isCompleted || isPast ? (
                                    <Check className="w-3.5 h-3.5" />
                                ) : (
                                    <Icon className="w-3.5 h-3.5" />
                                )}
                            </div>
                            <div className="text-left hidden lg:block">
                                <p
                                    className={clsx(
                                        'text-[10px] font-display font-semibold',
                                        isActive
                                            ? 'text-primary-700 dark:text-primary-300'
                                            : 'text-slate-600 dark:text-slate-300'
                                    )}
                                >
                                    {step.label}
                                </p>
                                <p className="text-3xs font-body text-slate-400 dark:text-slate-500">
                                    {step.description}
                                </p>
                            </div>
                        </button>

                        {idx < steps.length - 1 && (
                            <div
                                className={clsx(
                                    'flex-1 h-0.5 mx-2 rounded-full transition-colors',
                                    idx < currentIdx
                                        ? 'bg-emerald-400 dark:bg-emerald-600'
                                        : 'bg-slate-200 dark:bg-slate-700'
                                )}
                            />
                        )}
                    </React.Fragment>
                )
            })}
        </div>
    )
}

// ===== Main Component =====

// URL state shape for this page
interface AccountingUrlState {
    view: ViewMode
    group: string | null
    step: GroupStep
    tab: MasterTab
}

// Default state (overview mode)
const DEFAULT_URL_STATE: AccountingUrlState = {
    view: 'overview',
    group: null,
    step: 'transactions',
    tab: 'housebanks',
}

// Validate decrypted state
function validateUrlState(state: unknown): AccountingUrlState | null {
    if (!state || typeof state !== 'object') return null
    const s = state as Record<string, unknown>

    // Merge with defaults for partial state
    return {
        view: (s.view as ViewMode) || DEFAULT_URL_STATE.view,
        group: (s.group as string) || DEFAULT_URL_STATE.group,
        step: (s.step as GroupStep) || DEFAULT_URL_STATE.step,
        tab: (s.tab as MasterTab) || DEFAULT_URL_STATE.tab,
    }
}

export const AccountingConfig: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { showSuccess, showError } = useFeedback()

    // URL state - single source of truth for navigation state (synchronous, no loading state)
    const { state: urlState, setState: setUrlState } = useUrlState({
        defaultState: DEFAULT_URL_STATE,
        validate: validateUrlState,
    })

    // Destructure for convenience
    const {
        view: viewMode,
        group: selectedGroupCode,
        step: currentStep,
        tab: masterTab,
    } = urlState

    // Local UI state (not persisted in URL)
    const [searchTerm, setSearchTerm] = useState('')
    const [masterDataExpanded, setMasterDataExpanded] = useState(false)

    // Navigation helpers - update URL state atomically
    // Major navigation (push to history) vs minor changes (replace history)
    const setViewMode = (mode: ViewMode) => {
        if (mode === 'overview') {
            setUrlState(DEFAULT_URL_STATE) // Push - major navigation
        } else {
            setUrlState({ ...urlState, view: mode }) // Push - major navigation
        }
    }

    const setSelectedGroupCode = (code: string | null) => {
        setUrlState({ ...urlState, group: code }) // Push - major navigation
    }

    const setCurrentStep = (step: GroupStep) => {
        setUrlState({ ...urlState, step }, { replace: true }) // Replace - minor change within same view
    }

    const setMasterTab = (tab: MasterTab) => {
        setUrlState({ ...urlState, tab }, { replace: true }) // Replace - minor change within same view
    }

    // Modal states
    const [showGroupModal, setShowGroupModal] = useState(false)
    const [editingGroup, setEditingGroup] =
        useState<AccountingGroupMaster | null>(null)
    const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)

    // Fetch data
    const { data: accountingGroups = [], isLoading: isLoadingGroups } =
        useAccountingGroups()
    const { data: ledgers = [] } = useLedgers()
    const { data: ruleMasters = [] } = useRuleMasters()
    const { data: houseBanks = [] } = useHouseBanks()
    const { data: allTransactionMappings = [] } = useTransactionMappings()
    const { data: allDependencies = [] } = useScenarioDependencies()
    const { data: allScenarios = [] } = useScenarioData()
    const { data: allRuleMappings = [] } = useScenarioRuleMappings()

    const saveGroup = useSaveAccountingGroup()
    const deleteGroup = useDeleteAccountingGroup()

    // Calculate stats per group
    const groupStats = useMemo(() => {
        const stats: Record<string, GroupStats> = {}
        accountingGroups.forEach((group) => {
            const code = group.accountinggroupcode
            stats[code] = {
                transactions: allTransactionMappings.filter(
                    (m) => m.accountinggroupcode === code
                ).length,
                dependencies: allDependencies.filter(
                    (d) => d.accountinggroupcode === code
                ).length,
                scenarios: allScenarios.filter(
                    (s) => s.accountinggroupcode === code
                ).length,
                ruleMappings: allRuleMappings.filter(
                    (r) => r.accountinggroupcode === code
                ).length,
            }
        })
        return stats
    }, [
        accountingGroups,
        allTransactionMappings,
        allDependencies,
        allScenarios,
        allRuleMappings,
    ])

    // Get completed steps for selected group
    const completedSteps = useMemo(() => {
        const completed = new Set<GroupStep>()
        if (!selectedGroupCode) return completed
        const stats = groupStats[selectedGroupCode]
        if (!stats) return completed
        if (stats.transactions > 0) completed.add('transactions')
        if (stats.dependencies > 0) completed.add('dependencies')
        if (stats.scenarios > 0) completed.add('scenarios')
        if (stats.ruleMappings > 0) completed.add('rules')
        return completed
    }, [selectedGroupCode, groupStats])

    // Filter groups
    const filteredGroups = useMemo(() => {
        if (!searchTerm) return accountingGroups
        const search = searchTerm.toLowerCase()
        return accountingGroups.filter(
            (g) =>
                g.accountinggroupcode.toLowerCase().includes(search) ||
                g.accountinggroupdescription?.toLowerCase().includes(search)
        )
    }, [accountingGroups, searchTerm])

    // Get selected group
    const selectedGroup = useMemo(
        () =>
            accountingGroups.find(
                (g) => g.accountinggroupcode === selectedGroupCode
            ) || null,
        [accountingGroups, selectedGroupCode]
    )

    // Handle group actions
    const handleAddGroup = () => {
        setEditingGroup(null)
        setShowGroupModal(true)
    }

    const handleEditGroup = (group: AccountingGroupMaster) => {
        setEditingGroup(group)
        setShowGroupModal(true)
    }

    const handleDeleteGroup = (group: AccountingGroupMaster) => {
        if (!group.id || !canModifyRow(group)) return
        setDeleteConfirmId(group.id)
    }

    const confirmDeleteGroup = async () => {
        if (!deleteConfirmId) return
        const group = accountingGroups.find((g) => g.id === deleteConfirmId)
        try {
            await deleteGroup.mutateAsync(deleteConfirmId)
            showSuccess(
                t(
                    'accountingSetup.groups.deleteSuccess',
                    'Group deleted successfully'
                )
            )
            if (selectedGroupCode === group?.accountinggroupcode) {
                setSelectedGroupCode(null)
                setViewMode('overview')
            }
        } catch {
            showError(
                t(
                    'accountingSetup.groups.deleteError',
                    'Failed to delete group'
                )
            )
        }
        setDeleteConfirmId(null)
    }

    const handleSaveGroup = async (data: Partial<AccountingGroupMaster>) => {
        try {
            const isOverride = editingGroup && !canModifyRow(editingGroup)
            await saveGroup.mutateAsync({
                ...editingGroup,
                id: isOverride ? undefined : editingGroup?.id,
                ...data,
            })
            setShowGroupModal(false)
            showSuccess(
                t(
                    'accountingSetup.groups.saveSuccess',
                    'Group saved successfully'
                )
            )
        } catch {
            showError(
                t('accountingSetup.groups.saveError', 'Failed to save group')
            )
        }
    }

    // Handle configure group - push to history for browser back support
    const handleConfigureGroup = (groupCode: string) => {
        setUrlState({
            view: 'group-config',
            group: groupCode,
            step: 'transactions',
            tab: masterTab,
        })
    }

    // Handle master tab click - push to history for browser back support
    const handleMasterTabClick = (tab: MasterTab) => {
        setUrlState({ view: 'master', group: null, step: currentStep, tab })
    }

    // Handle back to overview - push to history for browser back support
    const handleBackToOverview = () => {
        setUrlState(DEFAULT_URL_STATE)
    }

    return (
        <div className="h-[calc(100vh-112px)] flex flex-col animate-fade-in">
            {/* Header Section */}
            <div className="relative mb-4 shrink-0">
                {/* Decorative top line */}
                <div className="absolute -top-1 left-0 right-0 h-px bg-linear-to-r from-transparent via-primary-500-50 to-transparent" />

                <div className="flex items-center justify-between gap-4">
                    {/* Title & Breadcrumb */}
                    <div className="flex items-center gap-3">
                        {/* Back button for non-overview views */}
                        {viewMode !== 'overview' && (
                            <button
                                onClick={handleBackToOverview}
                                className="p-2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                        )}

                        {/* Icon */}
                        <div className="relative">
                            <div className="w-8 h-8 rounded-lg bg-linear-to-br from-primary-500 via-primary-600 to-primary-700 flex items-center justify-center shadow-sm shadow-primary-500-20">
                                <Settings2 className="w-4 h-4 text-white" />
                            </div>
                        </div>

                        <div>
                            {/* Breadcrumb */}
                            <div className="flex items-center gap-1 text-[11px] leading-tight font-body">
                                <button
                                    onClick={() => navigate('/config')}
                                    className="text-slate-400 dark:text-slate-500 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                                >
                                    {t('common.dashboard', 'Dashboard')}
                                </button>
                                <ChevronRight className="w-2.5 h-2.5 text-slate-300 dark:text-slate-600" />
                                <button
                                    onClick={handleBackToOverview}
                                    className={clsx(
                                        'transition-colors',
                                        viewMode === 'overview'
                                            ? 'text-primary-600 dark:text-primary-400 font-medium'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400'
                                    )}
                                >
                                    {t(
                                        'accountingSetup.title',
                                        'Accounting Setup'
                                    )}
                                </button>
                                {viewMode === 'master' && (
                                    <>
                                        <ChevronRight className="w-2.5 h-2.5 text-slate-300 dark:text-slate-600" />
                                        <span className="text-primary-600 dark:text-primary-400 font-medium">
                                            {t(
                                                'accountingSetup.masterData',
                                                'Master Data'
                                            )}
                                        </span>
                                    </>
                                )}
                                {viewMode === 'group-config' &&
                                    selectedGroup && (
                                        <>
                                            <ChevronRight className="w-2.5 h-2.5 text-slate-300 dark:text-slate-600" />
                                            <span className="text-primary-600 dark:text-primary-400 font-medium">
                                                {selectedGroup.accountinggroupdescription ||
                                                    selectedGroup.accountinggroupcode}
                                            </span>
                                        </>
                                    )}
                            </div>

                            {/* Title */}
                            <h1 className="font-display text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
                                {viewMode === 'overview' &&
                                    t(
                                        'accountingSetup.title',
                                        'Accounting Setup'
                                    )}
                                {viewMode === 'master' &&
                                    t(
                                        'accountingSetup.masterData',
                                        'Master Data'
                                    )}
                                {viewMode === 'group-config' &&
                                    selectedGroup && (
                                        <span className="flex items-center gap-1.5">
                                            <span className="px-1.5 py-0.5 bg-primary-100 dark:bg-slate-700 text-primary-700 dark:text-primary-300 rounded font-mono text-xs">
                                                {
                                                    selectedGroup.accountinggroupcode
                                                }
                                            </span>
                                            <span>
                                                {
                                                    selectedGroup.accountinggroupdescription
                                                }
                                            </span>
                                        </span>
                                    )}
                            </h1>
                        </div>
                    </div>

                    {/* Stats Overview (only in overview) */}
                    {viewMode === 'overview' && (
                        <div className="flex gap-1.5 shrink-0">
                            {[
                                {
                                    label: t(
                                        'accountingSetup.stats.groups',
                                        'Groups'
                                    ),
                                    value: accountingGroups.length,
                                    color: 'primary',
                                },
                                {
                                    label: t(
                                        'accountingSetup.stats.ledgers',
                                        'Ledgers'
                                    ),
                                    value: ledgers.length,
                                    color: 'emerald',
                                },
                                {
                                    label: t(
                                        'accountingSetup.stats.rules',
                                        'Rules'
                                    ),
                                    value: ruleMasters.length,
                                    color: 'secondary',
                                },
                            ].map((stat) => (
                                <div
                                    key={stat.label}
                                    className={clsx(
                                        'flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200/60 dark:border-slate-700/50',
                                        stat.color === 'primary' &&
                                            'bg-primary-50 dark:bg-slate-700',
                                        stat.color === 'emerald' &&
                                            'bg-emerald-50 dark:bg-slate-700',
                                        stat.color === 'secondary' &&
                                            'bg-secondary-50 dark:bg-slate-700'
                                    )}
                                >
                                    <span
                                        className={clsx(
                                            'font-display text-sm font-semibold',
                                            stat.color === 'primary' &&
                                                'text-primary-700 dark:text-primary-300',
                                            stat.color === 'emerald' &&
                                                'text-emerald-700 dark:text-emerald-300',
                                            stat.color === 'secondary' &&
                                                'text-secondary-700 dark:text-secondary-300'
                                        )}
                                    >
                                        {stat.value}
                                    </span>
                                    <span className="text-[10px] font-body uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        {stat.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-hidden">
                {/* Overview Mode */}
                {viewMode === 'overview' && (
                    <div className="h-full overflow-y-auto animate-fade-in">
                        {/* Master Data Bar (Collapsible) */}
                        <MasterDataBar
                            houseBanks={houseBanks.length}
                            ledgers={ledgers.length}
                            rules={ruleMasters.length}
                            onNavigate={handleMasterTabClick}
                            isExpanded={masterDataExpanded}
                            onToggle={() =>
                                setMasterDataExpanded(!masterDataExpanded)
                            }
                        />

                        {/* Accounting Groups Section */}
                        <div className="bg-white dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                            {/* Header */}
                            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/60 dark:border-slate-700/60">
                                <div className="flex items-center gap-3">
                                    <h2 className="text-sm font-display font-semibold text-slate-800 dark:text-slate-200">
                                        {t(
                                            'accountingSetup.groups.title',
                                            'Accounting Groups'
                                        )}
                                    </h2>
                                    <Badge variant="default" size="xs">
                                        {filteredGroups.length}
                                    </Badge>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    {/* Search */}
                                    <Input
                                        value={searchTerm}
                                        onChange={(e) =>
                                            setSearchTerm(e.target.value)
                                        }
                                        placeholder={t(
                                            'common.search',
                                            'Search...'
                                        )}
                                        size="sm"
                                        leftIcon={
                                            <Search className="w-3.5 h-3.5" />
                                        }
                                        rightIcon={
                                            searchTerm ? (
                                                <button
                                                    onClick={() =>
                                                        setSearchTerm('')
                                                    }
                                                    className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                            ) : undefined
                                        }
                                        wrapperClassName="w-36"
                                    />

                                    <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={handleAddGroup}
                                        icon={<Plus className="w-3.5 h-3.5" />}
                                        className="shrink-0 whitespace-nowrap"
                                    >
                                        {t(
                                            'accountingSetup.groups.addNew',
                                            'New Group'
                                        )}
                                    </Button>
                                </div>
                            </div>

                            {/* Groups List */}
                            <div className="divide-y divide-slate-100 dark:divide-slate-800/50">
                                {isLoadingGroups ? (
                                    <div className="p-4 space-y-2">
                                        {[1, 2, 3, 4, 5].map((i) => (
                                            <div
                                                key={i}
                                                className="h-14 bg-slate-100 dark:bg-slate-700 rounded-lg animate-pulse"
                                            />
                                        ))}
                                    </div>
                                ) : filteredGroups.length === 0 ? (
                                    <div className="text-center py-12 px-6">
                                        <Layers className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                        <h3 className="font-display text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">
                                            {searchTerm
                                                ? t(
                                                      'common.noResults',
                                                      'No results found'
                                                  )
                                                : t(
                                                      'accountingSetup.groups.noGroups',
                                                      'No accounting groups'
                                                  )}
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-500 mb-3">
                                            {searchTerm
                                                ? t(
                                                      'common.tryDifferentSearch',
                                                      'Try a different search term'
                                                  )
                                                : t(
                                                      'accountingSetup.groups.createFirst',
                                                      'Create your first accounting group'
                                                  )}
                                        </p>
                                        {!searchTerm && (
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                onClick={handleAddGroup}
                                                icon={
                                                    <Plus className="w-3.5 h-3.5" />
                                                }
                                            >
                                                {t(
                                                    'accountingSetup.groups.addNew',
                                                    'New Group'
                                                )}
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    filteredGroups.map((group) => (
                                        <GroupListItem
                                            key={group.accountinggroupcode}
                                            group={group}
                                            stats={
                                                groupStats[
                                                    group.accountinggroupcode
                                                ] || {
                                                    transactions: 0,
                                                    dependencies: 0,
                                                    scenarios: 0,
                                                    ruleMappings: 0,
                                                }
                                            }
                                            onConfigure={() =>
                                                handleConfigureGroup(
                                                    group.accountinggroupcode
                                                )
                                            }
                                            onEdit={() =>
                                                handleEditGroup(group)
                                            }
                                            onDelete={() =>
                                                handleDeleteGroup(group)
                                            }
                                            canModify={canModifyRow(group)}
                                        />
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Master Data Mode */}
                {viewMode === 'master' && (
                    <div className="h-full flex flex-col rounded-xl overflow-hidden border border-slate-200/60 dark:border-slate-700/60 bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl shadow-xs animate-fade-in">
                        {/* Tab Navigation */}
                        <div className="flex items-center gap-1 p-2 border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80">
                            {[
                                {
                                    key: 'housebanks' as const,
                                    label: t(
                                        'accountingSetup.tabs.housebanks',
                                        'House Banks'
                                    ),
                                    icon: Building2,
                                },
                                {
                                    key: 'ledgers' as const,
                                    label: t(
                                        'accountingSetup.tabs.ledgers',
                                        'Ledgers'
                                    ),
                                    icon: BookOpen,
                                },
                                {
                                    key: 'coa' as const,
                                    label: t(
                                        'accountingSetup.tabs.coa',
                                        'COA Setup'
                                    ),
                                    icon: Puzzle,
                                },
                                {
                                    key: 'rules' as const,
                                    label: t(
                                        'accountingSetup.tabs.rulesLibrary',
                                        'Rules Library'
                                    ),
                                    icon: ScrollText,
                                },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    onClick={() => setMasterTab(tab.key)}
                                    className={clsx(
                                        'flex items-center gap-2 px-4 py-2 rounded-lg font-body text-sm font-medium transition-all',
                                        masterTab === tab.key
                                            ? 'bg-primary-500 text-white shadow-md shadow-primary-500-25'
                                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                                    )}
                                >
                                    <tab.icon className="w-4 h-4" />
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Tab Content */}
                        <div className="flex-1 overflow-y-auto p-4">
                            {masterTab === 'housebanks' && <HousebankPanel />}
                            {masterTab === 'ledgers' && <LedgersPanel />}
                            {masterTab === 'rules' && <RuleMasterPanel />}
                            {masterTab === 'coa' && <COASetupPanel />}
                        </div>
                    </div>
                )}

                {/* Group Config Mode */}
                {viewMode === 'group-config' && selectedGroup && (
                    <div className="h-full flex flex-col rounded-xl overflow-hidden border border-slate-200/60 dark:border-slate-700/60 bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl shadow-xs animate-fade-in">
                        {/* Stepper */}
                        <Stepper
                            steps={GROUP_STEPS}
                            currentStep={currentStep}
                            onStepChange={setCurrentStep}
                            completedSteps={completedSteps}
                        />

                        {/* Step Content */}
                        <div
                            className="flex-1 overflow-y-auto p-4"
                            key={currentStep}
                        >
                            {currentStep === 'transactions' && (
                                <TransactionsPanel
                                    groupCode={selectedGroupCode!}
                                />
                            )}
                            {currentStep === 'dependencies' && (
                                <DependenciesPanel
                                    groupCode={selectedGroupCode!}
                                />
                            )}
                            {currentStep === 'scenarios' && (
                                <ScenariosPanel
                                    groupCode={selectedGroupCode!}
                                />
                            )}
                            {currentStep === 'rules' && (
                                <RuleMappingsPanel
                                    groupCode={selectedGroupCode!}
                                />
                            )}
                        </div>

                        {/* Step Navigation Footer */}
                        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    const currentIdx = GROUP_STEPS.findIndex(
                                        (s) => s.key === currentStep
                                    )
                                    if (currentIdx > 0) {
                                        setCurrentStep(
                                            GROUP_STEPS[currentIdx - 1].key
                                        )
                                    }
                                }}
                                disabled={currentStep === 'transactions'}
                                icon={<ChevronLeft className="w-4 h-4" />}
                            >
                                {t('common.previous', 'Previous')}
                            </Button>

                            <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {t('accountingSetup.step', 'Step')}{' '}
                                    {GROUP_STEPS.findIndex(
                                        (s) => s.key === currentStep
                                    ) + 1}{' '}
                                    / {GROUP_STEPS.length}
                                </span>
                            </div>

                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                    const currentIdx = GROUP_STEPS.findIndex(
                                        (s) => s.key === currentStep
                                    )
                                    if (currentIdx < GROUP_STEPS.length - 1) {
                                        setCurrentStep(
                                            GROUP_STEPS[currentIdx + 1].key
                                        )
                                    } else {
                                        handleBackToOverview()
                                    }
                                }}
                                icon={
                                    currentStep === 'rules' ? (
                                        <Check className="w-4 h-4" />
                                    ) : (
                                        <ChevronRight className="w-4 h-4" />
                                    )
                                }
                                iconPosition={
                                    currentStep === 'rules' ? 'left' : 'right'
                                }
                            >
                                {currentStep === 'rules'
                                    ? t('common.done', 'Done')
                                    : t('common.next', 'Next')}
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Group Modal */}
            <GroupModal
                isOpen={showGroupModal}
                onClose={() => setShowGroupModal(false)}
                group={editingGroup}
                onSave={handleSaveGroup}
                isSaving={saveGroup.isPending}
            />

            {/* Delete Group Confirmation */}
            <ConfirmModal
                isOpen={!!deleteConfirmId}
                onClose={() => setDeleteConfirmId(null)}
                onConfirm={confirmDeleteGroup}
                title={t('common.confirmDelete', 'Confirm Delete')}
                message={t(
                    'common.deleteConfirmMessage',
                    'Are you sure you want to delete this item? This action cannot be undone.'
                )}
                confirmText={t('common.delete', 'Delete')}
                cancelText={t('common.cancel', 'Cancel')}
                variant="danger"
                icon={<Trash2 className="w-5 h-5" />}
                loading={deleteGroup.isPending}
            />
        </div>
    )
}

// ===== Group Modal Component =====

interface GroupModalProps {
    isOpen: boolean
    onClose: () => void
    group: AccountingGroupMaster | null
    onSave: (data: Partial<AccountingGroupMaster>) => void
    isSaving: boolean
}

const GroupModal: React.FC<GroupModalProps> = ({
    isOpen,
    onClose,
    group,
    onSave,
    isSaving,
}) => {
    const { t } = useTranslation()

    // Track previous state to detect changes during render
    const [prevGroup, setPrevGroup] = useState(group)
    const [prevIsOpen, setPrevIsOpen] = useState(isOpen)

    const getInitialForm = (g: typeof group) => ({
        accountinggroupcode: g?.accountinggroupcode || '',
        accountinggroupdescription: g?.accountinggroupdescription || '',
        filtercondition: g?.filtercondition || '',
    })

    const [form, setForm] = useState(() => getInitialForm(group))

    // Reset form during render when modal opens or entity changes - no flash
    if (isOpen && (!prevIsOpen || group !== prevGroup)) {
        setPrevIsOpen(isOpen)
        setPrevGroup(group)
        setForm(getInitialForm(group))
    }
    if (!isOpen && prevIsOpen) {
        setPrevIsOpen(false)
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (form.accountinggroupcode && form.accountinggroupdescription) {
            onSave(form)
        }
    }

    const isOverride = group && !canModifyRow(group)

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={
                group
                    ? t(
                          'accountingSetup.groups.editTitle',
                          'Edit Accounting Group'
                      )
                    : t(
                          'accountingSetup.groups.addTitle',
                          'New Accounting Group'
                      )
            }
            icon={<Layers className="w-4 h-4" />}
            headerVariant="gradient"
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Override Notice */}
                {isOverride && (
                    <div className="flex items-center gap-3 p-3 bg-linear-to-r from-amber-50 to-orange-50 dark:from-amber-900/30 dark:to-orange-900/20 rounded-xl border border-amber-200/60 dark:border-amber-700/40">
                        <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center shrink-0">
                            <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        </div>
                        <p className="text-xs font-body text-amber-700 dark:text-amber-300">
                            {t(
                                'accountingSetup.common.overrideNotice',
                                'Inherited entry. Saving creates a config override.'
                            )}
                        </p>
                    </div>
                )}

                {/* Code and Description */}
                <div className="grid grid-cols-2 gap-3">
                    <Input
                        label={t('accountingSetup.groups.code', 'Code')}
                        required
                        leftIcon={<Hash className="w-3 h-3 text-primary-500" />}
                        value={form.accountinggroupcode}
                        onChange={(e) =>
                            setForm((f) => ({
                                ...f,
                                accountinggroupcode:
                                    e.target.value.toUpperCase(),
                            }))
                        }
                        inputClassName={clsx(
                            'font-mono',
                            group && 'bg-slate-50 dark:bg-slate-800/50'
                        )}
                        placeholder="RCPTC"
                        disabled={!!group}
                        maxLength={10}
                        size="sm"
                    />
                    <Input
                        label={t(
                            'accountingSetup.groups.description',
                            'Description'
                        )}
                        required
                        leftIcon={
                            <FileText className="w-3 h-3 text-emerald-500" />
                        }
                        value={form.accountinggroupdescription}
                        onChange={(e) =>
                            setForm((f) => ({
                                ...f,
                                accountinggroupdescription: e.target.value,
                            }))
                        }
                        placeholder="Receipt Collection"
                        size="sm"
                    />
                </div>

                {/* Filter Condition */}
                <Textarea
                    label={`${t('accountingSetup.groups.filterCondition', 'Filter Condition')} (${t('common.optional', 'optional')})`}
                    value={form.filtercondition}
                    onChange={(e) =>
                        setForm((f) => ({
                            ...f,
                            filtercondition: e.target.value,
                        }))
                    }
                    inputClassName="font-mono text-xs"
                    placeholder="SQL-like filter expression..."
                    rows={2}
                />

                {/* Live Preview */}
                {form.accountinggroupcode && (
                    <div className="relative overflow-hidden rounded-xl p-4 bg-linear-to-r from-primary-50 to-primary-50-30 dark:from-slate-700 dark:to-slate-800 border border-primary-200-60 dark:border-slate-600">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-xs">
                                    <Layers className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                                            {form.accountinggroupdescription ||
                                                form.accountinggroupcode}
                                        </span>
                                    </div>
                                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                                        {form.accountinggroupcode}
                                    </p>
                                </div>
                            </div>
                            <Badge
                                variant="outline"
                                size="sm"
                                className="text-[10px]"
                            >
                                {t('common.preview', 'PREVIEW')}
                            </Badge>
                        </div>
                    </div>
                )}

                {/* Audit Info */}
                {group && (group.addedby || group.addeddate) && (
                    <div className="flex items-center gap-4 px-3 py-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                        <div className="flex items-center gap-2 text-xs font-body text-slate-500 dark:text-slate-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            {group.addedby && (
                                <span>
                                    {t('common.createdBy', 'Created by')}:{' '}
                                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                                        {group.addedby}
                                    </span>
                                </span>
                            )}
                        </div>
                        {group.addeddate && (
                            <div className="flex items-center gap-2 text-xs font-body text-slate-500 dark:text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                                <span>
                                    {formatDisplayDate(group.addeddate)}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {/* Compact Footer */}
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200/60 dark:border-slate-700/60">
                    <Button
                        variant="outline"
                        size="sm"
                        type="button"
                        onClick={onClose}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        type="submit"
                        disabled={
                            !form.accountinggroupcode ||
                            !form.accountinggroupdescription ||
                            isSaving
                        }
                        loading={isSaving}
                    >
                        {isOverride
                            ? t('common.override', 'Override')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            </form>
        </Modal>
    )
}

export default AccountingConfig
