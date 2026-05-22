/**
 * RuleMasterPanel - Accounting rule master and DR/CR entry configuration
 * Premium fintech design with stats, badges, and visual hierarchy
 */

import React, { useState, useMemo, useEffect } from 'react'
import { formatDisplayDate } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import {
    ScrollText,
    Plus,
    Pencil,
    Trash2,
    Lock,
    Search,
    ChevronDown,
    ChevronRight,
    ArrowUpCircle,
    ArrowDownCircle,
    Scale,
    Sigma,
    RefreshCw,
    Download,
    X,
} from 'lucide-react'
import { clsx } from 'clsx'

import { Button, Modal, ConfirmModal, Badge, Input } from '@/components/ui'
import { useFeedback } from '@/components/ui/feedback'
import {
    useRuleMasters,
    useSaveRuleMaster,
    useDeleteRuleMaster,
    useRuleEntries,
    useAllRuleEntries,
    useSaveRuleEntry,
    useDeleteRuleEntry,
    useLedgers,
    useMasterKeywordOptions,
} from '@/hooks/queries'
import type {
    AccountingRuleMaster,
    AccountingRule,
} from '@/types/accountingConfig.types'
import { canModifyRow } from '../helpers'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
    ruleMasterSchema,
    type RuleMasterFormData,
    ruleEntrySchema,
    type RuleEntryFormData,
} from '../schemas/ruleMaster.schema'
import {
    RHFTextInput,
    RHFTextarea,
    RHFSelect,
} from '@/components/ui/form-inputs/rhf'

// Entry type configuration for visual styling
const ENTRY_TYPE_CONFIG = {
    DR: {
        icon: ArrowUpCircle,
        label: 'Debit',
        variant: 'danger' as const,
        bgClass:
            'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800/50',
        iconBgClass: 'bg-rose-100 dark:bg-rose-900/30',
        iconClass: 'text-rose-600 dark:text-rose-400',
        textClass: 'text-rose-700 dark:text-rose-300',
    },
    CR: {
        icon: ArrowDownCircle,
        label: 'Credit',
        variant: 'success' as const,
        bgClass:
            'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50',
        iconBgClass: 'bg-emerald-100 dark:bg-emerald-900/30',
        iconClass: 'text-emerald-600 dark:text-emerald-400',
        textClass: 'text-emerald-700 dark:text-emerald-300',
    },
}

export const RuleMasterPanel: React.FC = () => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()
    const [searchTerm, setSearchTerm] = useState('')
    const [expandedRuleId, setExpandedRuleId] = useState<number | null>(null)
    const [showRuleModal, setShowRuleModal] = useState(false)
    const [editingRule, setEditingRule] = useState<AccountingRuleMaster | null>(
        null
    )
    const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
    const [showEntryModal, setShowEntryModal] = useState(false)
    const [editingEntry, setEditingEntry] = useState<AccountingRule | null>(
        null
    )
    const [entryDeleteConfirmId, setEntryDeleteConfirmId] = useState<
        number | null
    >(null)
    const [selectedRuleId, setSelectedRuleId] = useState<number | null>(null)
    const [selectedAccCode, setSelectedAccCode] = useState<string>('')

    const {
        data: ruleMasters = [],
        isLoading: isLoadingRules,
        isFetching,
        invalidate: invalidateRules,
    } = useRuleMasters()
    const { data: ledgers = [] } = useLedgers()
    const { data: allRuleEntries = [] } = useAllRuleEntries()
    const saveRuleMaster = useSaveRuleMaster()
    const deleteRuleMaster = useDeleteRuleMaster()

    // Pass accruleid (number) to fetch entries
    const { data: ruleEntries = [], isLoading: isLoadingEntries } =
        useRuleEntries(selectedRuleId ? String(selectedRuleId) : undefined)
    const saveRuleEntry = useSaveRuleEntry()
    const deleteRuleEntry = useDeleteRuleEntry()

    const isLoading = isLoadingRules

    // Filter rules by search
    const filteredRules = useMemo(() => {
        if (!searchTerm) return ruleMasters
        const search = searchTerm.toLowerCase()
        return ruleMasters.filter(
            (r) =>
                r.acccode.toLowerCase().includes(search) ||
                r.accrulename.toLowerCase().includes(search)
        )
    }, [ruleMasters, searchTerm])

    // Group entries by acccode and sort by sequence
    const entriesByRule = useMemo(() => {
        const map = new Map<string, AccountingRule[]>()
        ruleEntries.forEach((entry) => {
            const existing = map.get(entry.acccode) || []
            existing.push(entry)
            map.set(entry.acccode, existing)
        })
        // Sort each group by sequence
        map.forEach((entries, key) => {
            map.set(
                key,
                entries.sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
            )
        })
        return map
    }, [ruleEntries])

    // Stats calculations
    const stats = useMemo(() => {
        const totalRules = ruleMasters.length
        const localRules = ruleMasters.filter((r) => canModifyRow(r)).length
        const inheritedRules = totalRules - localRules
        return { totalRules, localRules, inheritedRules }
    }, [ruleMasters])

    const handleAddRule = () => {
        setEditingRule(null)
        setShowRuleModal(true)
    }

    const handleEditRule = (rule: AccountingRuleMaster) => {
        setEditingRule(rule)
        setShowRuleModal(true)
    }

    const handleDeleteRule = (rule: AccountingRuleMaster) => {
        if (!rule.id || !canModifyRow(rule)) return
        setDeleteConfirmId(rule.id)
    }

    const confirmDeleteRule = async () => {
        if (!deleteConfirmId) return
        try {
            await deleteRuleMaster.mutateAsync(deleteConfirmId)
            showSuccess(
                t(
                    'accountingSetup.rules.deleteSuccess',
                    'Rule deleted successfully'
                )
            )
        } catch {
            showError(
                t('accountingSetup.rules.deleteError', 'Failed to delete rule')
            )
        }
        setDeleteConfirmId(null)
    }

    const handleSaveRule = async (data: Partial<AccountingRuleMaster>) => {
        try {
            const isOverride = editingRule && !canModifyRow(editingRule)
            await saveRuleMaster.mutateAsync({
                ...editingRule,
                id: isOverride ? undefined : editingRule?.id,
                ...data,
            })
            setShowRuleModal(false)
            showSuccess(
                t(
                    'accountingSetup.rules.saveSuccess',
                    'Rule saved successfully'
                )
            )
        } catch {
            showError(
                t('accountingSetup.rules.saveError', 'Failed to save rule')
            )
        }
    }

    const handleToggleExpand = (rule: AccountingRuleMaster) => {
        if (expandedRuleId === rule.accruleid) {
            setExpandedRuleId(null)
            setSelectedRuleId(null)
            setSelectedAccCode('')
        } else {
            setExpandedRuleId(rule.accruleid)
            setSelectedRuleId(rule.accruleid)
            setSelectedAccCode(rule.acccode)
        }
    }

    // Entry handlers
    const handleAddEntry = (rule: AccountingRuleMaster) => {
        setEditingEntry(null)
        setSelectedAccCode(rule.acccode)
        setShowEntryModal(true)
    }

    const handleEditEntry = (entry: AccountingRule) => {
        setEditingEntry(entry)
        setShowEntryModal(true)
    }

    const handleDeleteEntry = (entry: AccountingRule) => {
        if (!entry.id || !canModifyRow(entry)) return
        setEntryDeleteConfirmId(entry.id)
    }

    const confirmDeleteEntry = async () => {
        if (!entryDeleteConfirmId) return
        try {
            await deleteRuleEntry.mutateAsync(entryDeleteConfirmId)
            showSuccess(
                t(
                    'accountingSetup.entries.deleteSuccess',
                    'Entry deleted successfully'
                )
            )
        } catch {
            showError(
                t(
                    'accountingSetup.entries.deleteError',
                    'Failed to delete entry'
                )
            )
        }
        setEntryDeleteConfirmId(null)
    }

    const handleSaveEntry = async (data: Partial<AccountingRule>) => {
        try {
            const isOverride = editingEntry && !canModifyRow(editingEntry)
            const ruleMaster = ruleMasters.find(
                (r) => r.acccode === selectedAccCode
            )
            await saveRuleEntry.mutateAsync({
                ...editingEntry,
                id: isOverride ? undefined : editingEntry?.id,
                acccode: selectedAccCode,
                accruleid:
                    ruleMaster?.accruleid || editingEntry?.accruleid || 0,
                ...data,
            })
            setShowEntryModal(false)
            showSuccess(
                t(
                    'accountingSetup.entries.saveSuccess',
                    'Entry saved successfully'
                )
            )
        } catch {
            showError(
                t('accountingSetup.entries.saveError', 'Failed to save entry')
            )
        }
    }

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className="animate-pulse h-24 bg-slate-100 dark:bg-slate-700 rounded-2xl"
                        />
                    ))}
                </div>
                <div className="animate-pulse h-48 bg-slate-100 dark:bg-slate-700 rounded-2xl" />
            </div>
        )
    }

    return (
        <div className="space-y-2 animate-fade-in">
            {/* Combined Filter Bar with Stats */}
            <div className="flex items-center justify-between gap-3 px-3 py-2 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 rounded-xl">
                {/* Left: Search */}
                <div className="flex items-center gap-3 flex-1">
                    <Input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={t(
                            'accountingSetup.rules.search',
                            'Search...'
                        )}
                        size="sm"
                        leftIcon={<Search />}
                        wrapperClassName="w-36"
                    />
                    <div className="text-xs font-body text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {filteredRules.length}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500 mx-0.5">
                            /
                        </span>
                        <span>{ruleMasters.length}</span>
                    </div>
                    {/* Inline Stats */}
                    <div className="hidden sm:flex items-center gap-2 ml-2 pl-2 border-l border-slate-200 dark:border-slate-700">
                        <span className="flex items-center gap-1 text-xs font-body">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span className="text-slate-600 dark:text-slate-300">
                                {stats.localRules}
                            </span>
                            <span className="text-slate-400">local</span>
                        </span>
                        <span className="flex items-center gap-1 text-xs font-body">
                            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                            <span className="text-slate-600 dark:text-slate-300">
                                {stats.inheritedRules}
                            </span>
                            <span className="text-slate-400">inherited</span>
                        </span>
                    </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-1">
                    {/* Clear Search */}
                    {searchTerm && (
                        <button
                            onClick={() => setSearchTerm('')}
                            className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
                            title={t('common.clearFilters', 'Clear')}
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}

                    <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1" />

                    {/* Refresh */}
                    <button
                        onClick={() => invalidateRules()}
                        disabled={isFetching}
                        className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-lg transition-colors disabled:opacity-50"
                        title={t('common.refresh', 'Refresh')}
                    >
                        <RefreshCw
                            className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`}
                        />
                    </button>

                    {/* Export */}
                    <button
                        onClick={() => {
                            const csv = [
                                [
                                    'Code',
                                    'Name',
                                    'DR Entries',
                                    'CR Entries',
                                ].join(','),
                                ...filteredRules.map((r) => {
                                    const entries = allRuleEntries.filter(
                                        (e) => e.accruleid === r.accruleid
                                    )
                                    const drCount = entries.filter(
                                        (e) =>
                                            e.accountingtransactiontype === 'DR'
                                    ).length
                                    const crCount = entries.filter(
                                        (e) =>
                                            e.accountingtransactiontype === 'CR'
                                    ).length
                                    return [
                                        r.acccode,
                                        `"${r.accrulename}"`,
                                        drCount,
                                        crCount,
                                    ].join(',')
                                }),
                            ].join('\n')
                            const blob = new Blob([csv], { type: 'text/csv' })
                            const url = URL.createObjectURL(blob)
                            const a = document.createElement('a')
                            a.href = url
                            a.download = 'accounting-rules.csv'
                            a.click()
                        }}
                        className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-lg transition-colors"
                        title={t('common.export', 'Export')}
                    >
                        <Download className="w-4 h-4" />
                    </button>

                    <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1" />

                    {/* Add Rule Master */}
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleAddRule}
                        icon={<Plus className="w-3.5 h-3.5" />}
                    >
                        {t(
                            'accountingSetup.rules.addRuleMaster',
                            'Add Rule Master'
                        )}
                    </Button>
                </div>
            </div>

            {/* Rules List */}
            <div className="space-y-2">
                {filteredRules.length === 0 ? (
                    <div className="text-center py-8 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/50">
                        <div className="w-12 h-12 mx-auto rounded-xl bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center mb-3">
                            <ScrollText className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                        </div>
                        <h4 className="text-base font-display font-semibold text-slate-600 dark:text-slate-400 mb-2">
                            {t(
                                'accountingSetup.rules.noRules',
                                'No accounting rules found'
                            )}
                        </h4>
                        <p className="text-sm font-body text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
                            {t(
                                'accountingSetup.rules.noRulesHint',
                                'Add rules to define debit/credit entries for accounting transactions'
                            )}
                        </p>
                    </div>
                ) : (
                    filteredRules.map((rule, index) => {
                        const isExpanded = expandedRuleId === rule.accruleid
                        const canModify = canModifyRow(rule)
                        const entries = entriesByRule.get(rule.acccode) || []
                        const drCount = entries.filter(
                            (e) => e.accountingtransactiontype === 'DR'
                        ).length
                        const crCount = entries.filter(
                            (e) => e.accountingtransactiontype === 'CR'
                        ).length

                        return (
                            <div
                                key={rule.id || rule.acccode}
                                className="animate-fade-in"
                                style={{ animationDelay: `${index * 20}ms` }}
                            >
                                <div
                                    className={clsx(
                                        'group relative px-3 py-2.5 rounded-xl border bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60 hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-xs transition-all duration-200',
                                        isExpanded &&
                                            'ring-1 ring-primary-300 dark:ring-primary-700'
                                    )}
                                >
                                    <div className="flex items-center justify-between">
                                        <div
                                            className="flex items-center gap-3 flex-1 cursor-pointer"
                                            onClick={() =>
                                                handleToggleExpand(rule)
                                            }
                                        >
                                            <button className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors">
                                                {isExpanded ? (
                                                    <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                                ) : (
                                                    <ChevronRight className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                                )}
                                            </button>
                                            <div className="w-8 h-8 rounded-lg bg-linear-to-br from-secondary-100 to-secondary-200 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center">
                                                <Scale className="w-4 h-4 text-secondary-600 dark:text-secondary-400" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <Badge
                                                        variant="primary"
                                                        size="sm"
                                                        className="font-mono"
                                                    >
                                                        #{rule.accruleid}
                                                    </Badge>
                                                    <span
                                                        className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[200px]"
                                                        title={rule.accrulename}
                                                    >
                                                        {rule.accrulename}
                                                    </span>
                                                    {!canModify && (
                                                        <Badge
                                                            variant="outline"
                                                            size="sm"
                                                            icon={
                                                                <Lock className="w-2.5 h-2.5" />
                                                            }
                                                            className="whitespace-nowrap"
                                                        >
                                                            {t(
                                                                'common.inherited',
                                                                'Inherited'
                                                            )}
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate max-w-[280px]">
                                                    {rule.acccode}
                                                </p>
                                            </div>
                                            {/* Entry counts */}
                                            <div className="flex items-center gap-1.5 mr-2">
                                                {drCount > 0 && (
                                                    <Badge
                                                        variant="danger"
                                                        size="sm"
                                                        icon={
                                                            <ArrowUpCircle className="w-3 h-3" />
                                                        }
                                                        className="whitespace-nowrap"
                                                    >
                                                        {drCount} DR
                                                    </Badge>
                                                )}
                                                {crCount > 0 && (
                                                    <Badge
                                                        variant="success"
                                                        size="sm"
                                                        icon={
                                                            <ArrowDownCircle className="w-3 h-3" />
                                                        }
                                                        className="whitespace-nowrap"
                                                    >
                                                        {crCount} CR
                                                    </Badge>
                                                )}
                                                {isExpanded &&
                                                    entries.length === 0 && (
                                                        <Badge
                                                            variant="warning"
                                                            size="sm"
                                                        >
                                                            {t(
                                                                'accountingSetup.entries.noEntries',
                                                                'No entries'
                                                            )}
                                                        </Badge>
                                                    )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handleEditRule(rule)
                                                }}
                                                className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-lg transition-colors"
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            {canModify ? (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleDeleteRule(rule)
                                                    }}
                                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            ) : (
                                                <div className="w-7" />
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Expanded Entries */}
                                {isExpanded && (
                                    <div className="ml-8 mt-1.5 space-y-1 animate-fade-in">
                                        <div className="flex items-center justify-between px-2 py-1.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                                                <Sigma className="w-3.5 h-3.5" />
                                                {t(
                                                    'accountingSetup.entries.title',
                                                    'DR/CR Entries'
                                                )}
                                            </span>
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                onClick={() =>
                                                    handleAddEntry(rule)
                                                }
                                                icon={
                                                    <Plus className="w-3 h-3" />
                                                }
                                            >
                                                {t(
                                                    'accountingSetup.rules.addRule',
                                                    'Add Rule'
                                                )}
                                            </Button>
                                        </div>

                                        {isLoadingEntries ? (
                                            <div className="animate-pulse h-8 bg-slate-100 dark:bg-slate-700 rounded-lg" />
                                        ) : entries.length === 0 ? (
                                            <div className="text-center py-4 bg-slate-50/50 dark:bg-slate-800/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
                                                <p className="text-xs font-body text-slate-400 dark:text-slate-500">
                                                    {t(
                                                        'accountingSetup.entries.noEntries',
                                                        'No entries defined'
                                                    )}
                                                </p>
                                            </div>
                                        ) : (
                                            entries.map((entry) => {
                                                const entryCanModify =
                                                    canModifyRow(entry)
                                                const ledger = ledgers.find(
                                                    (l) =>
                                                        l.ledgercode ===
                                                        entry.ledgercode
                                                )
                                                const config =
                                                    ENTRY_TYPE_CONFIG[
                                                        entry
                                                            .accountingtransactiontype
                                                    ]
                                                const Icon = config.icon

                                                return (
                                                    <div
                                                        key={
                                                            entry.id ||
                                                            `${entry.acccode}-${entry.ledgercode}-${entry.accountingtransactiontype}`
                                                        }
                                                        className={clsx(
                                                            'flex items-center justify-between px-2.5 py-2 rounded-lg border transition-all',
                                                            config.bgClass
                                                        )}
                                                    >
                                                        <div className="flex items-center gap-2.5">
                                                            <div className="flex items-center justify-center w-5 h-5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-mono font-semibold text-slate-600 dark:text-slate-300">
                                                                {entry.sequence ??
                                                                    '-'}
                                                            </div>
                                                            <div
                                                                className={clsx(
                                                                    'w-7 h-7 rounded-lg flex items-center justify-center',
                                                                    config.iconBgClass
                                                                )}
                                                            >
                                                                <Icon
                                                                    className={clsx(
                                                                        'w-3.5 h-3.5',
                                                                        config.iconClass
                                                                    )}
                                                                />
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <Badge
                                                                    variant={
                                                                        config.variant
                                                                    }
                                                                    size="sm"
                                                                >
                                                                    {
                                                                        entry.accountingtransactiontype
                                                                    }
                                                                </Badge>
                                                                <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                                                                    {
                                                                        entry.ledgercode
                                                                    }
                                                                </span>
                                                                {!entryCanModify && (
                                                                    <Lock className="w-3 h-3 text-slate-400" />
                                                                )}
                                                            </div>
                                                            <span className="text-xs font-body text-slate-600 dark:text-slate-300 hidden sm:inline">
                                                                {ledger?.ledgername ||
                                                                    entry.ledgername}
                                                            </span>
                                                            {entry.accountingkeyword && (
                                                                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono hidden md:inline">
                                                                    (
                                                                    {
                                                                        entry.accountingkeyword
                                                                    }
                                                                    )
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="flex items-center gap-0.5">
                                                            <button
                                                                onClick={() =>
                                                                    handleEditEntry(
                                                                        entry
                                                                    )
                                                                }
                                                                className="p-1 text-slate-400 hover:text-primary-600 rounded transition-colors"
                                                            >
                                                                <Pencil className="w-3.5 h-3.5" />
                                                            </button>
                                                            {canModifyRow(
                                                                entry
                                                            ) && (
                                                                <button
                                                                    onClick={() =>
                                                                        handleDeleteEntry(
                                                                            entry
                                                                        )
                                                                    }
                                                                    className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                )
                                            })
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    })
                )}
            </div>

            {/* Rule Master Modal */}
            <RuleMasterModal
                isOpen={showRuleModal}
                onClose={() => setShowRuleModal(false)}
                rule={editingRule}
                onSave={handleSaveRule}
                isSaving={saveRuleMaster.isPending}
            />

            {/* Entry Modal */}
            <RuleEntryModal
                isOpen={showEntryModal}
                onClose={() => setShowEntryModal(false)}
                entry={editingEntry}
                ledgers={ledgers}
                onSave={handleSaveEntry}
                isSaving={saveRuleEntry.isPending}
            />

            {/* Delete Rule Confirmation */}
            <ConfirmModal
                isOpen={!!deleteConfirmId}
                onClose={() => setDeleteConfirmId(null)}
                onConfirm={confirmDeleteRule}
                title={t('common.confirmDelete', 'Confirm Delete')}
                message={t(
                    'common.deleteConfirmMessage',
                    'Are you sure you want to delete this item? This action cannot be undone.'
                )}
                confirmText={t('common.delete', 'Delete')}
                cancelText={t('common.cancel', 'Cancel')}
                variant="danger"
                icon={<Trash2 className="w-5 h-5" />}
                loading={deleteRuleMaster.isPending}
            />

            {/* Delete Entry Confirmation */}
            <ConfirmModal
                isOpen={!!entryDeleteConfirmId}
                onClose={() => setEntryDeleteConfirmId(null)}
                onConfirm={confirmDeleteEntry}
                title={t('common.confirmDelete', 'Confirm Delete')}
                message={t(
                    'common.deleteConfirmMessage',
                    'Are you sure you want to delete this item? This action cannot be undone.'
                )}
                confirmText={t('common.delete', 'Delete')}
                cancelText={t('common.cancel', 'Cancel')}
                variant="danger"
                icon={<Trash2 className="w-5 h-5" />}
                loading={deleteRuleEntry.isPending}
            />
        </div>
    )
}

// ===== Rule Master Modal =====

interface RuleMasterModalProps {
    isOpen: boolean
    onClose: () => void
    rule: AccountingRuleMaster | null
    onSave: (data: Partial<AccountingRuleMaster>) => void
    isSaving: boolean
}

const RuleMasterModal: React.FC<RuleMasterModalProps> = ({
    isOpen,
    onClose,
    rule,
    onSave,
    isSaving,
}) => {
    const { t } = useTranslation()

    const getInitialValues = (
        r: AccountingRuleMaster | null
    ): RuleMasterFormData => ({
        accruleid: r ? String(r.accruleid) : '',
        acccode: r?.acccode || '',
        accrulename: r?.accrulename || '',
        metadata: r?.metadata || '',
        keywordconfig: r?.keywordconfig || '',
    })

    const form = useForm<RuleMasterFormData>({
        resolver: zodResolver(ruleMasterSchema),
        defaultValues: getInitialValues(rule),
    })

    const {
        handleSubmit,
        watch,
        reset,
        formState: { isSubmitting },
    } = form

    useEffect(() => {
        if (isOpen) {
            reset(getInitialValues(rule))
        }
    }, [isOpen, rule])

    const currentRuleId = watch('accruleid')
    const currentCode = watch('acccode')
    const currentName = watch('accrulename')

    const onValid = (data: RuleMasterFormData) => {
        onSave({
            accruleid: parseInt(data.accruleid, 10),
            acccode: data.acccode,
            accrulename: data.accrulename,
            metadata: data.metadata || undefined,
            keywordconfig: data.keywordconfig || undefined,
        })
    }

    const isOverride = rule && !canModifyRow(rule)

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={
                rule
                    ? t(
                          'accountingSetup.rules.editRuleMaster',
                          'Edit Rule Master'
                      )
                    : t(
                          'accountingSetup.rules.addRuleMasterTitle',
                          'New Rule Master'
                      )
            }
            icon={<Scale className="w-4 h-4" />}
            headerVariant="gradient"
        >
            <FormProvider {...form}>
                <form onSubmit={handleSubmit(onValid)} className="space-y-3">
                    {/* Override Notice */}
                    {isOverride && (
                        <div className="flex items-center gap-2 p-2.5 bg-linear-to-r from-amber-50 to-orange-50 dark:from-amber-900/30 dark:to-orange-900/20 rounded-lg border border-amber-200/60 dark:border-amber-700/40">
                            <div className="w-7 h-7 rounded-md bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center shrink-0">
                                <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            </div>
                            <p className="text-xs font-body text-amber-700 dark:text-amber-300">
                                {t(
                                    'accountingSetup.common.overrideNotice',
                                    'Inherited entry. Saving creates a config override.'
                                )}
                            </p>
                        </div>
                    )}

                    {/* ID and Code */}
                    <div className="grid grid-cols-2 gap-3">
                        <RHFTextInput
                            name="accruleid"
                            label={t('accountingSetup.rules.ruleId', 'Rule ID')}
                            required
                            placeholder="101"
                            disabled={!!rule}
                            inputClassName="font-mono"
                            size="sm"
                        />
                        <RHFTextInput
                            name="acccode"
                            label={t('accountingSetup.rules.code', 'Code')}
                            required
                            placeholder="RCPT_CASH"
                            disabled={!!rule}
                            maxLength={30}
                            transform={(v) => v.toUpperCase()}
                            inputClassName="font-mono"
                            size="sm"
                        />
                    </div>

                    {/* Rule Name */}
                    <RHFTextInput
                        name="accrulename"
                        label={t('accountingSetup.rules.name', 'Rule Name')}
                        required
                        placeholder="Receipt by Cash"
                        size="sm"
                    />

                    {/* Metadata */}
                    <RHFTextarea
                        name="metadata"
                        label={t('accountingSetup.common.metadata', 'Metadata')}
                        placeholder='{"key": "value"}'
                        rows={2}
                        inputClassName="font-mono text-xs"
                    />

                    {/* Keyword Config */}
                    <RHFTextarea
                        name="keywordconfig"
                        label={t(
                            'accountingSetup.rules.keywordConfig',
                            'Keyword Config'
                        )}
                        placeholder='{"repeater": {"keyword": "REINSURERLIST", "identitykeys": ["REINSURERCODE"]}}'
                        rows={2}
                        inputClassName="font-mono text-xs"
                    />

                    {/* Live Preview */}
                    {currentRuleId && currentCode && (
                        <div className="relative overflow-hidden rounded-lg p-3 bg-linear-to-r from-secondary-50 to-secondary-50-30 dark:from-slate-700 dark:to-slate-800 border border-secondary-200-60 dark:border-slate-600">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-linear-to-br from-secondary-100 to-secondary-200 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center">
                                    <Scale className="w-4 h-4 text-secondary-600 dark:text-secondary-400" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <Badge
                                            variant="primary"
                                            size="xs"
                                            className="font-mono"
                                        >
                                            #{currentRuleId}
                                        </Badge>
                                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
                                            {currentName || currentCode}
                                        </span>
                                    </div>
                                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                                        {currentCode}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Audit Info */}
                    {rule && (rule.addedby || rule.addeddate) && (
                        <div className="flex items-center gap-3 px-3 py-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-[10px] font-body text-slate-500 dark:text-slate-400">
                            {rule.addedby && (
                                <span>
                                    {t('common.by', 'By')}:{' '}
                                    <span className="text-slate-600 dark:text-slate-300">
                                        {rule.addedby}
                                    </span>
                                </span>
                            )}
                            {rule.addeddate && (
                                <span>
                                    {t('common.on', 'On')}:{' '}
                                    <span className="text-slate-600 dark:text-slate-300">
                                        {formatDisplayDate(rule.addeddate)}
                                    </span>
                                </span>
                            )}
                        </div>
                    )}

                    {/* Footer */}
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
                            disabled={isSaving || isSubmitting}
                            loading={isSaving}
                        >
                            {isOverride
                                ? t('common.override', 'Override')
                                : t('common.save', 'Save')}
                        </Button>
                    </div>
                </form>
            </FormProvider>
        </Modal>
    )
}

// ===== Rule Entry Modal =====

interface RuleEntryModalProps {
    isOpen: boolean
    onClose: () => void
    entry: AccountingRule | null
    ledgers: { ledgercode: string; ledgername: string; status?: string }[]
    onSave: (data: Partial<AccountingRule>) => void
    isSaving: boolean
}

const RuleEntryModal: React.FC<RuleEntryModalProps> = ({
    isOpen,
    onClose,
    entry,
    ledgers,
    onSave,
    isSaving,
}) => {
    const { t } = useTranslation()
    const { getOptions } = useMasterKeywordOptions(['COAGROUPCODE'])
    const coaGroupOptions = useMemo(
        () =>
            (getOptions?.('COAGROUPCODE') || []).map((o) => ({
                value: o.value,
                label: `${o.value} - ${o.label}`,
            })),
        [getOptions]
    )

    // Parse stakeholderkeyword from metadata JSON
    const parseStakeholder = (metadata?: string): string => {
        if (!metadata) return ''
        try {
            const parsed = JSON.parse(metadata)
            return parsed?.stakeholderkeyword || ''
        } catch {
            return ''
        }
    }

    const getInitialValues = (e: AccountingRule | null): RuleEntryFormData => ({
        ledgercode: e?.ledgercode || '',
        accountingtransactiontype: (e?.accountingtransactiontype || 'DR') as
            | 'DR'
            | 'CR',
        accountingkeyword: e?.accountingkeyword || '',
        evalaccountingkeyword: e?.evalaccountingkeyword ?? false,
        sequence: e?.sequence ?? 1,
        coagroupcode: e?.coagroupcode || '',
        stakeholderkeyword: parseStakeholder(e?.metadata),
        keywordconfig: e?.keywordconfig || '',
    })

    const form = useForm<RuleEntryFormData>({
        resolver: zodResolver(ruleEntrySchema),
        defaultValues: getInitialValues(entry),
    })

    const {
        handleSubmit,
        watch,
        setValue,
        reset,
        formState: { isSubmitting },
    } = form

    useEffect(() => {
        if (isOpen) {
            reset(getInitialValues(entry))
        }
    }, [isOpen, entry])

    const currentEntryType = watch('accountingtransactiontype')
    const currentLedgerCode = watch('ledgercode')
    const currentKeyword = watch('accountingkeyword')
    const currentEval = watch('evalaccountingkeyword')

    const onValid = (data: RuleEntryFormData) => {
        const selectedLedger = ledgers.find(
            (l) => l.ledgercode === data.ledgercode
        )
        // Serialize stakeholderkeyword into metadata JSON
        const metadata = data.stakeholderkeyword
            ? JSON.stringify({ stakeholderkeyword: data.stakeholderkeyword })
            : undefined
        onSave({
            ledgercode: data.ledgercode,
            ledgername: selectedLedger?.ledgername || data.ledgercode,
            accountingtransactiontype: data.accountingtransactiontype,
            accountingkeyword: data.accountingkeyword,
            evalaccountingkeyword: data.evalaccountingkeyword,
            sequence: data.sequence,
            coagroupcode: data.coagroupcode || undefined,
            metadata,
            keywordconfig: data.keywordconfig || undefined,
        })
    }

    const isOverride = entry && !canModifyRow(entry)
    const config = ENTRY_TYPE_CONFIG[currentEntryType]

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title={
                entry
                    ? t('accountingSetup.rules.editRule', 'Edit Rule')
                    : t('accountingSetup.rules.addRuleTitle', 'New Rule')
            }
            icon={
                currentEntryType === 'DR' ? (
                    <ArrowUpCircle className="w-4 h-4" />
                ) : (
                    <ArrowDownCircle className="w-4 h-4" />
                )
            }
            headerVariant="gradient"
        >
            <FormProvider {...form}>
                <form onSubmit={handleSubmit(onValid)} className="space-y-3">
                    {isOverride && (
                        <div className="p-2.5 bg-linear-to-r from-amber-50 to-amber-50/30 dark:from-amber-900/20 dark:to-amber-900/10 border border-amber-200 dark:border-amber-800/50 rounded-lg">
                            <p className="text-xs font-body text-amber-700 dark:text-amber-300 flex items-center gap-2">
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                {t(
                                    'accountingSetup.common.overrideNotice',
                                    'Inherited entry. Saving creates a config override.'
                                )}
                            </p>
                        </div>
                    )}

                    {/* Visual Entry Type Selector */}
                    <div>
                        <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                            <Scale className="w-3 h-3" />
                            Entry Type
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            {(['DR', 'CR'] as const).map((type) => {
                                const typeConfig = ENTRY_TYPE_CONFIG[type]
                                const Icon = typeConfig.icon
                                const isSelected = currentEntryType === type
                                return (
                                    <button
                                        key={type}
                                        type="button"
                                        onClick={() =>
                                            setValue(
                                                'accountingtransactiontype',
                                                type
                                            )
                                        }
                                        className={clsx(
                                            'flex items-center gap-2.5 p-2.5 rounded-lg border transition-all',
                                            isSelected
                                                ? clsx(
                                                      typeConfig.bgClass,
                                                      'ring-1',
                                                      type === 'DR'
                                                          ? 'ring-rose-300 dark:ring-rose-700'
                                                          : 'ring-emerald-300 dark:ring-emerald-700'
                                                  )
                                                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                                        )}
                                    >
                                        <div
                                            className={clsx(
                                                'w-8 h-8 rounded-lg flex items-center justify-center',
                                                isSelected
                                                    ? typeConfig.iconBgClass
                                                    : 'bg-slate-100 dark:bg-slate-800'
                                            )}
                                        >
                                            <Icon
                                                className={clsx(
                                                    'w-4 h-4',
                                                    isSelected
                                                        ? typeConfig.iconClass
                                                        : 'text-slate-400'
                                                )}
                                            />
                                        </div>
                                        <div className="text-left">
                                            <p
                                                className={clsx(
                                                    'font-semibold text-xs',
                                                    isSelected
                                                        ? typeConfig.textClass
                                                        : 'text-slate-700 dark:text-slate-300'
                                                )}
                                            >
                                                {type}
                                            </p>
                                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                                {typeConfig.label}
                                            </p>
                                        </div>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    <RHFSelect
                        name="ledgercode"
                        label="Ledger"
                        required
                        options={[...ledgers]
                            .sort((a, b) => {
                                const aActive = a.status === 'ACTV' ? 0 : 1
                                const bActive = b.status === 'ACTV' ? 0 : 1
                                return aActive - bActive
                            })
                            .map((l) => ({
                                value: l.ledgercode,
                                label: `${l.ledgercode} - ${l.ledgername}`,
                            }))}
                        placeholder={t('common.select', 'Select ledger...')}
                        searchable
                        size="sm"
                    />

                    <div className="grid grid-cols-3 gap-2">
                        <Input
                            type="number"
                            label="Sequence"
                            required
                            value={watch('sequence')}
                            onChange={(e) =>
                                setValue(
                                    'sequence',
                                    parseInt(e.target.value, 10) || 1
                                )
                            }
                            placeholder="1"
                            min={1}
                            inputClassName="font-mono"
                            size="sm"
                        />
                        <RHFTextInput
                            name="accountingkeyword"
                            label="Amount Keyword"
                            required
                            placeholder="RECEIPTAMOUNT"
                            transform={(v) => v.toUpperCase()}
                            inputClassName="font-mono"
                            size="sm"
                        />
                        <div className="flex flex-col justify-end">
                            <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                                <Sigma className="w-3 h-3" />
                                Evaluate
                            </label>
                            <button
                                type="button"
                                onClick={() =>
                                    setValue(
                                        'evalaccountingkeyword',
                                        !currentEval
                                    )
                                }
                                className={clsx(
                                    'relative inline-flex h-8 w-14 items-center rounded-lg transition-colors',
                                    currentEval
                                        ? 'bg-primary-500'
                                        : 'bg-slate-200 dark:bg-slate-700'
                                )}
                            >
                                <span
                                    className={clsx(
                                        'inline-block h-6 w-6 transform rounded-md bg-white shadow-xs transition-transform',
                                        currentEval
                                            ? 'translate-x-7'
                                            : 'translate-x-1'
                                    )}
                                />
                            </button>
                        </div>
                    </div>

                    {/* COA Group Code + Stakeholder */}
                    <div className="grid grid-cols-2 gap-2">
                        <RHFSelect
                            name="coagroupcode"
                            label={t(
                                'accountingSetup.rules.coaGroupCode',
                                'COA Group Code'
                            )}
                            options={[
                                { value: '', label: t('common.none', 'None') },
                                ...coaGroupOptions,
                            ]}
                            size="sm"
                        />
                        <RHFTextInput
                            name="stakeholderkeyword"
                            label={t(
                                'accountingSetup.rules.stakeholderKeyword',
                                'Stakeholder Keyword'
                            )}
                            placeholder="CDACCOUNTHOLDERID"
                            transform={(v) => v.toUpperCase()}
                            inputClassName="font-mono"
                            size="sm"
                        />
                    </div>

                    {/* Keyword Config */}
                    <RHFTextarea
                        name="keywordconfig"
                        label={t(
                            'accountingSetup.rules.keywordConfig',
                            'Keyword Config'
                        )}
                        placeholder='{"repeater": {"keyword": "REINSURERLIST", "identitykeys": ["REINSURERCODE"]}}'
                        rows={2}
                        inputClassName="font-mono text-xs"
                    />

                    {/* Preview */}
                    {currentLedgerCode && (
                        <div
                            className={clsx(
                                'p-2.5 rounded-lg border',
                                config.bgClass
                            )}
                        >
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                Preview
                            </p>
                            <div className="flex items-center gap-2.5">
                                <div
                                    className={clsx(
                                        'w-7 h-7 rounded-lg flex items-center justify-center',
                                        config.iconBgClass
                                    )}
                                >
                                    <config.icon
                                        className={clsx(
                                            'w-3.5 h-3.5',
                                            config.iconClass
                                        )}
                                    />
                                </div>
                                <Badge variant={config.variant} size="sm">
                                    {currentEntryType}
                                </Badge>
                                <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    {currentLedgerCode}
                                </span>
                                {currentKeyword && (
                                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                                        ({currentKeyword})
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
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
                            disabled={isSaving || isSubmitting}
                            loading={isSaving}
                        >
                            {isOverride
                                ? t('common.override', 'Override')
                                : t('common.save', 'Save')}
                        </Button>
                    </div>
                </form>
            </FormProvider>
        </Modal>
    )
}

export default RuleMasterPanel
