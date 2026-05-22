/**
 * RuleMappingsPanel - Scenario to Rule mapping configuration
 * Accordion-based design showing all scenarios with their mapped rules
 * Design: Refined Industrial Fintech - layered cards with smooth animations
 */

import React, { useState, useMemo, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Link2,
    Plus,
    Trash2,
    Lock,
    ScrollText,
    GripVertical,
    ListOrdered,
    ArrowUpCircle,
    ArrowDownCircle,
    Search,
    RefreshCw,
    X,
    Download,
    ChevronDown,
    Braces,
    ChevronsUpDown,
    Check,
    ChevronRight,
    Layers,
    ArrowRight,
    Eye,
    Scale,
    Sparkles,
} from 'lucide-react'
import { clsx } from 'clsx'

import {
    Button,
    Modal,
    ConfirmModal,
    Badge,
    Tooltip,
    Select,
    Input,
    Textarea,
} from '@/components/ui'
import { useFeedback } from '@/components/ui/feedback'
import {
    useScenarioData,
    useScenarioRuleMappings,
    useSaveScenarioRuleMapping,
    useDeleteScenarioRuleMapping,
    useRuleMasters,
    useAllRuleEntries,
    useSaveRuleMaster,
    useLedgers,
    useSaveRuleEntry,
} from '@/hooks/queries'
import type {
    AccountingScenarioRuleMap,
    AccountingScenarioData,
    TransactionEntryType,
} from '@/types/accountingConfig.types'
import { canModifyRow } from '../helpers'

interface RuleMappingsPanelProps {
    groupCode: string
}

export const RuleMappingsPanel: React.FC<RuleMappingsPanelProps> = ({
    groupCode,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()

    // Accordion state - track expanded scenarios
    const [expandedScenarios, setExpandedScenarios] = useState<Set<string>>(
        new Set()
    )
    const [showModal, setShowModal] = useState(false)
    const [modalScenario, setModalScenario] = useState<string | null>(null)
    const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
    const [searchTerm, setSearchTerm] = useState('')

    // Data fetching
    const { data: scenarios = [] } = useScenarioData(groupCode)
    const {
        data: mappings = [],
        isLoading,
        isFetching,
        invalidate,
    } = useScenarioRuleMappings(groupCode)
    const { data: ruleMasters = [], invalidate: invalidateRuleMasters } =
        useRuleMasters()
    const { data: ruleEntries = [] } = useAllRuleEntries()
    const saveMapping = useSaveScenarioRuleMapping()
    const deleteMapping = useDeleteScenarioRuleMapping()

    // Filter scenarios for this group
    const groupScenarios = useMemo(
        () => scenarios.filter((s) => s.accountinggroupcode === groupCode),
        [scenarios, groupCode]
    )

    // Filtered scenarios based on search
    const filteredScenarios = useMemo(() => {
        if (!searchTerm) return groupScenarios
        const search = searchTerm.toLowerCase()
        return groupScenarios.filter(
            (s) =>
                s.accountingscenariocode.toLowerCase().includes(search) ||
                (s.scenariodescription &&
                    s.scenariodescription.toLowerCase().includes(search))
        )
    }, [groupScenarios, searchTerm])

    // All mappings for this group
    const groupMappings = useMemo(
        () => mappings.filter((m) => m.accountinggroupcode === groupCode),
        [mappings, groupCode]
    )

    // Get mappings for a specific scenario
    const getScenarioMappings = (scenarioCode: string) =>
        groupMappings
            .filter((m) => m.accountingscenariocode === scenarioCode)
            .sort((a, b) => a.execsequence - b.execsequence)

    // Get already mapped rule IDs for a scenario
    const getMappedRuleIds = (scenarioCode: string) =>
        new Set(getScenarioMappings(scenarioCode).map((m) => m.accruleid))

    // Stats calculations
    const stats = useMemo(() => {
        const uniqueRules = new Set(groupMappings.map((m) => m.accruleid))
        const totalDR = groupMappings.reduce((acc, m) => {
            const entries = ruleEntries.filter(
                (e) =>
                    e.accruleid === m.accruleid &&
                    e.accountingtransactiontype === 'DR'
            )
            return acc + entries.length
        }, 0)
        const totalCR = groupMappings.reduce((acc, m) => {
            const entries = ruleEntries.filter(
                (e) =>
                    e.accruleid === m.accruleid &&
                    e.accountingtransactiontype === 'CR'
            )
            return acc + entries.length
        }, 0)
        return {
            totalScenarios: groupScenarios.length,
            totalMappings: groupMappings.length,
            uniqueRules: uniqueRules.size,
            totalDR,
            totalCR,
        }
    }, [groupScenarios, groupMappings, ruleEntries])

    // Accordion controls
    const toggleScenario = (code: string) => {
        setExpandedScenarios((prev) => {
            const next = new Set(prev)
            if (next.has(code)) next.delete(code)
            else next.add(code)
            return next
        })
    }

    const expandAll = () => {
        setExpandedScenarios(
            new Set(filteredScenarios.map((s) => s.accountingscenariocode))
        )
    }

    const collapseAll = () => {
        setExpandedScenarios(new Set())
    }

    const allExpanded =
        filteredScenarios.length > 0 &&
        filteredScenarios.every((s) =>
            expandedScenarios.has(s.accountingscenariocode)
        )

    // Get next sequence for a scenario
    const getNextSequence = (scenarioCode: string) => {
        const scenarioMappings = getScenarioMappings(scenarioCode)
        return scenarioMappings.length > 0
            ? Math.max(...scenarioMappings.map((m) => m.execsequence)) + 1
            : 1
    }

    // Handlers
    const handleAddRule = (scenarioCode: string) => {
        setModalScenario(scenarioCode)
        setShowModal(true)
    }

    const handleDelete = (mapping: AccountingScenarioRuleMap) => {
        if (!mapping.id || !canModifyRow(mapping)) return
        setDeleteConfirmId(mapping.id)
    }

    const confirmDelete = async () => {
        if (!deleteConfirmId) return
        try {
            await deleteMapping.mutateAsync(deleteConfirmId)
            showSuccess(
                t(
                    'accountingSetup.rules.deleteSuccess',
                    'Rule mapping deleted successfully'
                )
            )
        } catch {
            showError(
                t(
                    'accountingSetup.rules.deleteError',
                    'Failed to delete rule mapping'
                )
            )
        }
        setDeleteConfirmId(null)
    }

    // Handle bulk save - saves multiple rules sequentially
    const handleBulkSave = async (
        rules: { accruleid: number; execsequence: number; metadata?: string }[]
    ) => {
        if (!modalScenario || rules.length === 0) return

        let successCount = 0
        for (const rule of rules) {
            try {
                await saveMapping.mutateAsync({
                    accountinggroupcode: groupCode,
                    accountingscenariocode: modalScenario,
                    accruleid: rule.accruleid,
                    execsequence: rule.execsequence,
                    metadata: rule.metadata || undefined,
                })
                successCount++
            } catch {
                // Continue with next rule even if one fails
            }
        }

        setShowModal(false)
        setExpandedScenarios((prev) => new Set(prev).add(modalScenario))

        if (successCount === rules.length) {
            showSuccess(
                t(
                    'accountingSetup.rules.bulkSaveSuccess',
                    '{{count}} rules added successfully',
                    { count: successCount }
                )
            )
        } else if (successCount > 0) {
            showSuccess(
                t(
                    'accountingSetup.rules.partialSaveSuccess',
                    '{{success}} of {{total}} rules added',
                    { success: successCount, total: rules.length }
                )
            )
        } else {
            showError(
                t(
                    'accountingSetup.rules.saveError',
                    'Failed to save rule mapping'
                )
            )
        }
    }

    // Export CSV
    const handleExport = () => {
        const csv = [
            ['Scenario', 'Rule Code', 'Rule Name', 'Exec Sequence'].join(','),
            ...groupMappings.map((m) => {
                const rule = ruleMasters.find(
                    (r) => r.accruleid === m.accruleid
                )
                return [
                    m.accountingscenariocode,
                    rule?.acccode || '',
                    rule?.accrulename || '',
                    m.execsequence,
                ].join(',')
            }),
        ].join('\n')
        const blob = new Blob([csv], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `rule-mappings-${groupCode}.csv`
        a.click()
    }

    if (isLoading) {
        return (
            <div className="space-y-3 animate-pulse">
                <div className="h-12 bg-slate-100 dark:bg-slate-700 rounded-xl" />
                {[...Array(3)].map((_, i) => (
                    <div
                        key={i}
                        className="h-20 bg-slate-100 dark:bg-slate-700 rounded-xl"
                    />
                ))}
            </div>
        )
    }

    return (
        <div className="space-y-2 animate-fade-in">
            {/* Filter Bar with Stats */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 px-3 py-2 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 rounded-xl">
                {/* Left: Search */}
                <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t('common.search', 'Search...')}
                    size="sm"
                    leftIcon={<Search />}
                    rightIcon={
                        searchTerm ? (
                            <button
                                onClick={() => setSearchTerm('')}
                                className="text-slate-400 hover:text-rose-500"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        ) : undefined
                    }
                    wrapperClassName="flex-1 sm:flex-initial sm:w-40"
                />

                {/* Center: Stats */}
                <div className="flex items-center justify-center gap-3 text-xs font-body">
                    <span className="text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {filteredScenarios.length}
                        </span>
                        /{groupScenarios.length}
                    </span>
                    <div className="hidden sm:flex items-center gap-2">
                        <span className="flex items-center gap-1 text-primary-600 dark:text-primary-400">
                            <Link2 className="w-3 h-3" />
                            {stats.totalMappings}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">
                            •
                        </span>
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <ArrowUpCircle className="w-3 h-3" />
                            {stats.totalDR}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">
                            •
                        </span>
                        <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                            <ArrowDownCircle className="w-3 h-3" />
                            {stats.totalCR}
                        </span>
                    </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center justify-end gap-1">
                    <button
                        onClick={allExpanded ? collapseAll : expandAll}
                        className="flex items-center gap-1 px-2 py-1.5 text-xs font-body font-medium text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-lg transition-colors"
                        title={
                            allExpanded
                                ? t('common.collapseAll', 'Collapse All')
                                : t('common.expandAll', 'Expand All')
                        }
                    >
                        <ChevronsUpDown className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                            {allExpanded
                                ? t('common.collapse', 'Collapse')
                                : t('common.expand', 'Expand')}
                        </span>
                    </button>
                    <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
                    <button
                        onClick={() => invalidate()}
                        disabled={isFetching}
                        className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-md transition-colors disabled:opacity-50"
                    >
                        <RefreshCw
                            className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`}
                        />
                    </button>
                    <button
                        onClick={handleExport}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-md transition-colors"
                    >
                        <Download className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {/* Scenarios Accordion List */}
            {filteredScenarios.length === 0 ? (
                <div className="text-center py-16 bg-slate-50/50 dark:bg-slate-800/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-linear-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center mb-4">
                        <Braces className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                    </div>
                    <h4 className="font-display text-base font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {searchTerm
                            ? t('common.noResults', 'No results found')
                            : t(
                                  'accountingSetup.rules.noScenarios',
                                  'No scenarios configured'
                              )}
                    </h4>
                    <p className="text-sm font-body text-slate-400 dark:text-slate-500">
                        {searchTerm
                            ? t(
                                  'common.tryDifferentSearch',
                                  'Try a different search term'
                              )
                            : t(
                                  'accountingSetup.rules.configureScenariosFirst',
                                  'Configure scenarios in the Scenarios tab first'
                              )}
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {filteredScenarios.map((scenario, index) => (
                        <ScenarioAccordion
                            key={scenario.accountingscenariocode}
                            scenario={scenario}
                            mappings={getScenarioMappings(
                                scenario.accountingscenariocode
                            )}
                            ruleMasters={ruleMasters}
                            ruleEntries={ruleEntries}
                            isExpanded={expandedScenarios.has(
                                scenario.accountingscenariocode
                            )}
                            onToggle={() =>
                                toggleScenario(scenario.accountingscenariocode)
                            }
                            onAddRule={() =>
                                handleAddRule(scenario.accountingscenariocode)
                            }
                            onDeleteMapping={handleDelete}
                            animationDelay={index * 30}
                        />
                    ))}
                </div>
            )}

            {/* Add Rules Modal - Multi-select */}
            <RuleMappingModal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                scenarioCode={modalScenario}
                ruleMasters={ruleMasters}
                ruleEntries={ruleEntries}
                mappedRuleIds={
                    modalScenario ? getMappedRuleIds(modalScenario) : new Set()
                }
                nextSequence={
                    modalScenario ? getNextSequence(modalScenario) : 1
                }
                onSave={handleBulkSave}
                isSaving={saveMapping.isPending}
                onRuleCreated={invalidateRuleMasters}
            />

            {/* Delete Confirmation */}
            <ConfirmModal
                isOpen={!!deleteConfirmId}
                onClose={() => setDeleteConfirmId(null)}
                onConfirm={confirmDelete}
                title={t('common.confirmDelete', 'Confirm Delete')}
                message={t(
                    'common.deleteConfirmMessage',
                    'Are you sure you want to delete this item? This action cannot be undone.'
                )}
                confirmText={t('common.delete', 'Delete')}
                cancelText={t('common.cancel', 'Cancel')}
                variant="danger"
                icon={<Trash2 className="w-5 h-5" />}
                loading={deleteMapping.isPending}
            />
        </div>
    )
}

// ===== Scenario Accordion Component =====

interface ScenarioAccordionProps {
    scenario: AccountingScenarioData
    mappings: AccountingScenarioRuleMap[]
    ruleMasters: { accruleid: number; acccode: string; accrulename: string }[]
    ruleEntries: {
        accruleid: number
        accountingtransactiontype: string
        ledgercode: string
        ledgername: string
    }[]
    isExpanded: boolean
    onToggle: () => void
    onAddRule: () => void
    onDeleteMapping: (mapping: AccountingScenarioRuleMap) => void
    animationDelay: number
}

const ScenarioAccordion: React.FC<ScenarioAccordionProps> = ({
    scenario,
    mappings,
    ruleMasters,
    ruleEntries,
    isExpanded,
    onToggle,
    onAddRule,
    onDeleteMapping,
    animationDelay,
}) => {
    const { t } = useTranslation()

    // Calculate total DR/CR for all rules in this scenario
    const totals = useMemo(() => {
        let dr = 0,
            cr = 0
        mappings.forEach((m) => {
            const entries = ruleEntries.filter(
                (e) => e.accruleid === m.accruleid
            )
            dr += entries.filter(
                (e) => e.accountingtransactiontype === 'DR'
            ).length
            cr += entries.filter(
                (e) => e.accountingtransactiontype === 'CR'
            ).length
        })
        return { dr, cr }
    }, [mappings, ruleEntries])

    return (
        <div
            className={clsx(
                'rounded-xl border overflow-hidden transition-all duration-300 animate-fade-in',
                isExpanded
                    ? 'bg-white dark:bg-slate-800/70 border-primary-200 dark:border-slate-600 shadow-md'
                    : 'bg-white/80 dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60 hover:border-slate-300 dark:hover:border-slate-600'
            )}
            style={{ animationDelay: `${animationDelay}ms` }}
        >
            {/* Accordion Header */}
            <button
                onClick={onToggle}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left group"
            >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Scenario Icon */}
                    <div
                        className={clsx(
                            'w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                            isExpanded
                                ? 'bg-linear-to-br from-primary-500 to-primary-600 shadow-md shadow-primary-500-25'
                                : 'bg-linear-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600'
                        )}
                    >
                        <Braces
                            className={clsx(
                                'w-4 h-4',
                                isExpanded
                                    ? 'text-white'
                                    : 'text-slate-500 dark:text-slate-400'
                            )}
                        />
                    </div>

                    {/* Scenario Info */}
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span
                                className={clsx(
                                    'font-mono text-sm font-semibold transition-colors',
                                    isExpanded
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-slate-700 dark:text-slate-200'
                                )}
                            >
                                {scenario.accountingscenariocode}
                            </span>
                            {mappings.length > 0 && (
                                <Badge
                                    variant={isExpanded ? 'primary' : 'default'}
                                    size="xs"
                                >
                                    {mappings.length}{' '}
                                    {mappings.length === 1
                                        ? t(
                                              'accountingSetup.rules.rule',
                                              'rule'
                                          )
                                        : t(
                                              'accountingSetup.rules.rulesCount',
                                              'rules'
                                          )}
                                </Badge>
                            )}
                        </div>
                        {scenario.scenariodescription && (
                            <p className="text-xs font-body text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {scenario.scenariodescription}
                            </p>
                        )}
                    </div>
                </div>

                {/* Right Side: Stats & Chevron */}
                <div className="flex items-center gap-2 shrink-0">
                    {mappings.length > 0 && (
                        <div className="hidden sm:flex items-center gap-1.5">
                            <Badge
                                variant="success"
                                size="xs"
                                icon={<ArrowUpCircle className="w-2.5 h-2.5" />}
                            >
                                {totals.dr}
                            </Badge>
                            <Badge
                                variant="danger"
                                size="xs"
                                icon={
                                    <ArrowDownCircle className="w-2.5 h-2.5" />
                                }
                            >
                                {totals.cr}
                            </Badge>
                        </div>
                    )}
                    <div
                        className={clsx(
                            'w-6 h-6 rounded-md flex items-center justify-center transition-all duration-300',
                            isExpanded
                                ? 'bg-primary-100 dark:bg-slate-700'
                                : 'bg-slate-100 dark:bg-slate-700 group-hover:bg-slate-200 dark:group-hover:bg-slate-600'
                        )}
                    >
                        <ChevronDown
                            className={clsx(
                                'w-4 h-4 transition-transform duration-300',
                                isExpanded
                                    ? 'rotate-180 text-primary-600 dark:text-primary-400'
                                    : 'text-slate-400 dark:text-slate-500'
                            )}
                        />
                    </div>
                </div>
            </button>

            {/* Accordion Content */}
            <div
                className={clsx(
                    'overflow-hidden transition-all duration-300 ease-out',
                    isExpanded
                        ? 'max-h-[2000px] opacity-100'
                        : 'max-h-0 opacity-0'
                )}
            >
                <div className="px-4 pb-4 pt-1 border-t border-slate-100 dark:border-slate-700/50">
                    {/* Add Rule Button */}
                    <div className="flex justify-end mb-3">
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                onAddRule()
                            }}
                            icon={<Plus className="w-3.5 h-3.5" />}
                        >
                            {t('accountingSetup.rules.addRules', 'Add Rules')}
                        </Button>
                    </div>

                    {/* Rules List */}
                    {mappings.length === 0 ? (
                        <div className="text-center py-8 bg-slate-50/50 dark:bg-slate-900/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                            <ScrollText className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                            <p className="font-body text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'accountingSetup.rules.noMappings',
                                    'No rules mapped to this scenario'
                                )}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {mappings.map((mapping, idx) => {
                                const rule = ruleMasters.find(
                                    (r) => r.accruleid === mapping.accruleid
                                )
                                const entries = ruleEntries.filter(
                                    (e) => e.accruleid === mapping.accruleid
                                )
                                const drEntries = entries.filter(
                                    (e) => e.accountingtransactiontype === 'DR'
                                )
                                const crEntries = entries.filter(
                                    (e) => e.accountingtransactiontype === 'CR'
                                )
                                const canModify = canModifyRow(mapping)

                                return (
                                    <RuleCard
                                        key={mapping.id}
                                        mapping={mapping}
                                        rule={rule}
                                        drEntries={drEntries}
                                        crEntries={crEntries}
                                        canModify={canModify}
                                        onDelete={() =>
                                            onDeleteMapping(mapping)
                                        }
                                        animationDelay={idx * 50}
                                    />
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

// ===== Rule Card Component =====

interface RuleCardProps {
    mapping: AccountingScenarioRuleMap
    rule?: { accruleid: number; acccode: string; accrulename: string }
    drEntries: { ledgercode: string; ledgername: string }[]
    crEntries: { ledgercode: string; ledgername: string }[]
    canModify: boolean
    onDelete: () => void
    animationDelay: number
}

const RuleCard: React.FC<RuleCardProps> = ({
    mapping,
    rule,
    drEntries,
    crEntries,
    canModify,
    onDelete,
    animationDelay,
}) => {
    const { t } = useTranslation()
    const [showEntries, setShowEntries] = useState(false)

    return (
        <div
            className="group rounded-xl border bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60 hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-xs transition-all duration-200 animate-fade-in"
            style={{ animationDelay: `${animationDelay}ms` }}
        >
            {/* Rule Header */}
            <div className="flex items-center justify-between gap-3 p-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Sequence Badge */}
                    <div className="w-8 h-8 flex items-center justify-center bg-linear-to-br from-secondary-400 to-secondary-500 text-white rounded-lg text-xs font-bold shadow-xs shadow-secondary-500-25 shrink-0">
                        {mapping.execsequence}
                    </div>

                    {/* Rule Icon */}
                    <div className="w-9 h-9 rounded-lg bg-linear-to-br from-blue-100 to-blue-200 dark:from-blue-900/50 dark:to-blue-800/30 flex items-center justify-center shrink-0">
                        <ScrollText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>

                    {/* Rule Info */}
                    <div className="min-w-0 flex-1">
                        <span className="font-mono text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {rule?.acccode || mapping.accruleid}
                        </span>
                        {rule && (
                            <p className="font-body text-xs text-slate-500 dark:text-slate-400 truncate">
                                {rule.accrulename}
                            </p>
                        )}
                    </div>
                </div>

                {/* Right: Badges & Actions */}
                <div className="flex items-center gap-2 shrink-0">
                    <button
                        onClick={() => setShowEntries(!showEntries)}
                        className="flex items-center gap-1.5"
                    >
                        <Badge
                            variant="success"
                            size="sm"
                            icon={<ArrowUpCircle className="w-3 h-3" />}
                            className="cursor-pointer hover:ring-2 hover:ring-emerald-200 dark:hover:ring-emerald-800"
                        >
                            {drEntries.length} DR
                        </Badge>
                        <Badge
                            variant="danger"
                            size="sm"
                            icon={<ArrowDownCircle className="w-3 h-3" />}
                            className="cursor-pointer hover:ring-2 hover:ring-rose-200 dark:hover:ring-rose-800"
                        >
                            {crEntries.length} CR
                        </Badge>
                    </button>
                    {canModify ? (
                        <button
                            onClick={onDelete}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    ) : (
                        <Lock className="w-4 h-4 text-slate-300 dark:text-slate-600 ml-1" />
                    )}
                </div>
            </div>

            {/* Expanded Ledger Entries */}
            {showEntries && (drEntries.length > 0 || crEntries.length > 0) && (
                <div className="px-3 pb-3 pt-0">
                    <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-100 dark:border-slate-700/50">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {/* Debit Entries */}
                            <div>
                                <p className="font-body text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-2 flex items-center gap-1.5">
                                    <ArrowUpCircle className="w-3.5 h-3.5" />
                                    {t('accountingSetup.rules.debit', 'Debit')}
                                </p>
                                <div className="space-y-1.5">
                                    {drEntries.length === 0 ? (
                                        <p className="font-body text-xs text-slate-400 italic">
                                            —
                                        </p>
                                    ) : (
                                        drEntries.map((entry, idx) => (
                                            <div
                                                key={idx}
                                                className="text-xs bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/30 rounded-lg px-2.5 py-1.5"
                                            >
                                                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                                                    {entry.ledgercode}
                                                </span>
                                                <span className="font-body text-slate-500 dark:text-slate-400 ml-1.5">
                                                    — {entry.ledgername}
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                            {/* Credit Entries */}
                            <div>
                                <p className="font-body text-xs font-semibold text-rose-600 dark:text-rose-400 mb-2 flex items-center gap-1.5">
                                    <ArrowDownCircle className="w-3.5 h-3.5" />
                                    {t(
                                        'accountingSetup.rules.credit',
                                        'Credit'
                                    )}
                                </p>
                                <div className="space-y-1.5">
                                    {crEntries.length === 0 ? (
                                        <p className="font-body text-xs text-slate-400 italic">
                                            —
                                        </p>
                                    ) : (
                                        crEntries.map((entry, idx) => (
                                            <div
                                                key={idx}
                                                className="text-xs bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-800/30 rounded-lg px-2.5 py-1.5"
                                            >
                                                <span className="font-mono font-semibold text-rose-700 dark:text-rose-300">
                                                    {entry.ledgercode}
                                                </span>
                                                <span className="font-body text-slate-500 dark:text-slate-400 ml-1.5">
                                                    — {entry.ledgername}
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

// ===== Multi-Select Rule Mapping Modal =====

interface SelectedRule {
    accruleid: number
    acccode: string
    accrulename: string
    execsequence: number
}

interface RuleMappingModalProps {
    isOpen: boolean
    onClose: () => void
    scenarioCode: string | null
    ruleMasters: { accruleid: number; acccode: string; accrulename: string }[]
    ruleEntries: {
        accruleid: number
        accountingtransactiontype: string
        ledgercode: string
        ledgername: string
    }[]
    mappedRuleIds: Set<number>
    nextSequence: number
    onSave: (
        rules: { accruleid: number; execsequence: number; metadata?: string }[]
    ) => void
    isSaving: boolean
    onRuleCreated: () => void // Callback to refresh rules after creation
}

const RuleMappingModal: React.FC<RuleMappingModalProps> = ({
    isOpen,
    onClose,
    scenarioCode: _scenarioCode,
    ruleMasters,
    ruleEntries,
    mappedRuleIds,
    nextSequence,
    onSave,
    isSaving,
    onRuleCreated,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()

    // Hooks for rule creation
    const saveRuleMaster = useSaveRuleMaster()
    const saveRuleEntry = useSaveRuleEntry()
    const { data: ledgers = [] } = useLedgers()

    // State
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedRules, setSelectedRules] = useState<SelectedRule[]>([])
    const [previewRuleId, setPreviewRuleId] = useState<number | null>(null)
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
    const [metadata, setMetadata] = useState('')

    // Create Rule state
    const [showCreateRule, setShowCreateRule] = useState(false)
    const [newRuleForm, setNewRuleForm] = useState({
        accruleid: '',
        acccode: '',
        accrulename: '',
    })
    const [newRuleEntries, setNewRuleEntries] = useState<
        { type: TransactionEntryType; ledgercode: string }[]
    >([])

    // Track previous state for reset
    const [prevIsOpen, setPrevIsOpen] = useState(isOpen)

    // Reset on modal open
    if (isOpen && !prevIsOpen) {
        setPrevIsOpen(isOpen)
        setSearchTerm('')
        setSelectedRules([])
        setPreviewRuleId(null)
        setDraggedIndex(null)
        setMetadata('')
        setShowCreateRule(false)
        setNewRuleForm({ accruleid: '', acccode: '', accrulename: '' })
        setNewRuleEntries([])
    }
    if (!isOpen && prevIsOpen) {
        setPrevIsOpen(false)
    }

    // Create new rule handler
    const handleCreateRule = async () => {
        if (
            !newRuleForm.accruleid ||
            !newRuleForm.acccode ||
            !newRuleForm.accrulename
        ) {
            showError(
                t(
                    'accountingSetup.rules.fillRequiredFields',
                    'Please fill all required fields'
                )
            )
            return
        }

        try {
            // Save the rule master
            await saveRuleMaster.mutateAsync({
                accruleid: parseInt(newRuleForm.accruleid, 10),
                acccode: newRuleForm.acccode,
                accrulename: newRuleForm.accrulename,
            })

            // Save entries if any
            for (const entry of newRuleEntries) {
                if (entry.ledgercode) {
                    const ledger = ledgers.find(
                        (l) => l.ledgercode === entry.ledgercode
                    )
                    await saveRuleEntry.mutateAsync({
                        accruleid: parseInt(newRuleForm.accruleid, 10),
                        acccode: newRuleForm.acccode,
                        accountingtransactiontype: entry.type,
                        ledgercode: entry.ledgercode,
                        ledgername: ledger?.ledgername || entry.ledgercode,
                    })
                }
            }

            showSuccess(
                t(
                    'accountingSetup.rules.ruleCreatedSuccess',
                    'Rule created successfully'
                )
            )
            setShowCreateRule(false)
            setNewRuleForm({ accruleid: '', acccode: '', accrulename: '' })
            setNewRuleEntries([])
            onRuleCreated() // Refresh the rules list
        } catch {
            showError(
                t(
                    'accountingSetup.rules.ruleCreateError',
                    'Failed to create rule'
                )
            )
        }
    }

    // Add entry row
    const addEntryRow = (type: TransactionEntryType) => {
        setNewRuleEntries((prev) => [...prev, { type, ledgercode: '' }])
    }

    // Update entry
    const updateEntry = (index: number, ledgercode: string) => {
        setNewRuleEntries((prev) =>
            prev.map((e, i) => (i === index ? { ...e, ledgercode } : e))
        )
    }

    // Remove entry
    const removeEntry = (index: number) => {
        setNewRuleEntries((prev) => prev.filter((_, i) => i !== index))
    }

    // Available rules (not already mapped and not selected)
    const availableRules = useMemo(() => {
        const selectedIds = new Set(selectedRules.map((r) => r.accruleid))
        return ruleMasters.filter(
            (r) =>
                !mappedRuleIds.has(r.accruleid) && !selectedIds.has(r.accruleid)
        )
    }, [ruleMasters, mappedRuleIds, selectedRules])

    // Filtered available rules
    const filteredRules = useMemo(() => {
        if (!searchTerm) return availableRules
        const search = searchTerm.toLowerCase()
        return availableRules.filter(
            (r) =>
                r.acccode.toLowerCase().includes(search) ||
                r.accrulename.toLowerCase().includes(search)
        )
    }, [availableRules, searchTerm])

    // Get DR/CR counts for a rule
    const getRuleCounts = useCallback(
        (ruleId: number) => {
            const entries = ruleEntries.filter((e) => e.accruleid === ruleId)
            return {
                dr: entries.filter((e) => e.accountingtransactiontype === 'DR')
                    .length,
                cr: entries.filter((e) => e.accountingtransactiontype === 'CR')
                    .length,
            }
        },
        [ruleEntries]
    )

    // Add rule to selection
    const addRule = (rule: (typeof ruleMasters)[0]) => {
        const newSeq =
            selectedRules.length > 0
                ? Math.max(...selectedRules.map((r) => r.execsequence)) + 1
                : nextSequence
        setSelectedRules((prev) => [...prev, { ...rule, execsequence: newSeq }])
    }

    // Remove rule from selection
    const removeRule = (ruleId: number) => {
        setSelectedRules((prev) => {
            const filtered = prev.filter((r) => r.accruleid !== ruleId)
            // Resequence
            return filtered.map((r, idx) => ({
                ...r,
                execsequence: nextSequence + idx,
            }))
        })
    }

    // Select all visible
    const selectAll = () => {
        const newRules = filteredRules.map((r, idx) => ({
            ...r,
            execsequence: nextSequence + selectedRules.length + idx,
        }))
        setSelectedRules((prev) => [...prev, ...newRules])
    }

    // Clear selection
    const clearSelection = () => {
        setSelectedRules([])
    }

    // Drag and drop handlers
    const handleDragStart = (index: number) => {
        setDraggedIndex(index)
    }

    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault()
        if (draggedIndex === null || draggedIndex === index) return

        setSelectedRules((prev) => {
            const newRules = [...prev]
            const [dragged] = newRules.splice(draggedIndex, 1)
            newRules.splice(index, 0, dragged)
            // Resequence
            return newRules.map((r, idx) => ({
                ...r,
                execsequence: nextSequence + idx,
            }))
        })
        setDraggedIndex(index)
    }

    const handleDragEnd = () => {
        setDraggedIndex(null)
    }

    // Move up/down
    const moveUp = (index: number) => {
        if (index === 0) return
        setSelectedRules((prev) => {
            const newRules = [...prev]
            ;[newRules[index - 1], newRules[index]] = [
                newRules[index],
                newRules[index - 1],
            ]
            return newRules.map((r, idx) => ({
                ...r,
                execsequence: nextSequence + idx,
            }))
        })
    }

    const moveDown = (index: number) => {
        if (index === selectedRules.length - 1) return
        setSelectedRules((prev) => {
            const newRules = [...prev]
            ;[newRules[index], newRules[index + 1]] = [
                newRules[index + 1],
                newRules[index],
            ]
            return newRules.map((r, idx) => ({
                ...r,
                execsequence: nextSequence + idx,
            }))
        })
    }

    // Submit
    const handleSubmit = () => {
        if (selectedRules.length === 0) return
        onSave(
            selectedRules.map((r) => ({
                accruleid: r.accruleid,
                execsequence: r.execsequence,
                metadata: metadata || undefined,
            }))
        )
    }

    // Preview entries
    const previewEntries = previewRuleId
        ? ruleEntries.filter((e) => e.accruleid === previewRuleId)
        : []
    const previewDR = previewEntries.filter(
        (e) => e.accountingtransactiontype === 'DR'
    )
    const previewCR = previewEntries.filter(
        (e) => e.accountingtransactiontype === 'CR'
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="xl"
            title={t('accountingSetup.rules.addRules', 'Add Rules')}
            icon={<Layers className="w-4 h-4" />}
            headerVariant="gradient"
        >
            <div className="flex flex-col h-[80vh] max-h-[700px]">
                {/* Two-Panel Layout */}
                <div className="flex-1 flex flex-col sm:flex-row gap-3 min-h-0 overflow-hidden">
                    {/* Left Panel - Available Rules */}
                    <div className="flex-1 flex flex-col min-h-0 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                        {/* Panel Header */}
                        <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50">
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="font-display text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                    <ScrollText className="w-3.5 h-3.5 text-primary-500" />
                                    {t(
                                        'accountingSetup.rules.availableRules',
                                        'Available Rules'
                                    )}
                                </h4>
                                <Badge variant="default" size="xs">
                                    {filteredRules.length}
                                </Badge>
                            </div>
                            {/* Search */}
                            <Input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder={t('common.search', 'Search...')}
                                size="sm"
                                leftIcon={<Search />}
                                rightIcon={
                                    searchTerm ? (
                                        <button
                                            onClick={() => setSearchTerm('')}
                                            className="text-slate-400 hover:text-rose-500"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    ) : undefined
                                }
                            />
                            {/* Bulk Actions + Create Rule */}
                            <div className="flex items-center justify-between mt-2">
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={selectAll}
                                        disabled={filteredRules.length === 0}
                                        className="text-[10px] font-body font-medium text-primary-600 dark:text-primary-400 hover:underline disabled:opacity-50 disabled:no-underline"
                                    >
                                        {t('common.selectAll', 'Select All')}
                                    </button>
                                    <span className="text-slate-300 dark:text-slate-600">
                                        |
                                    </span>
                                    <button
                                        onClick={clearSelection}
                                        disabled={selectedRules.length === 0}
                                        className="text-[10px] font-body font-medium text-slate-500 dark:text-slate-400 hover:text-rose-500 disabled:opacity-50"
                                    >
                                        {t('common.clear', 'Clear')}
                                    </button>
                                </div>
                                <button
                                    onClick={() =>
                                        setShowCreateRule(!showCreateRule)
                                    }
                                    className={clsx(
                                        'flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-body font-medium transition-all',
                                        showCreateRule
                                            ? 'bg-secondary-100 dark:bg-slate-700 text-secondary-700 dark:text-secondary-300'
                                            : 'text-secondary-600 dark:text-secondary-400 hover:bg-secondary-50 dark:hover:bg-slate-600'
                                    )}
                                >
                                    <Sparkles className="w-3 h-3" />
                                    {t(
                                        'accountingSetup.rules.createNew',
                                        'Create New'
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Inline Create Rule Form */}
                        {showCreateRule && (
                            <div className="px-3 py-3 border-b border-slate-200 dark:border-slate-700 bg-linear-to-r from-secondary-50-80 to-amber-50/50 dark:from-slate-700 dark:to-slate-800 animate-fade-in">
                                <div className="flex items-center gap-2 mb-2">
                                    <Scale className="w-4 h-4 text-secondary-500" />
                                    <h5 className="text-xs font-display font-semibold text-slate-700 dark:text-slate-300">
                                        {t(
                                            'accountingSetup.rules.createNewRule',
                                            'Create New Rule'
                                        )}
                                    </h5>
                                </div>
                                {/* Rule Details */}
                                <div className="grid grid-cols-3 gap-2 mb-2">
                                    <Input
                                        type="number"
                                        label={t(
                                            'accountingSetup.rules.ruleId',
                                            'Rule ID'
                                        )}
                                        value={newRuleForm.accruleid}
                                        onChange={(e) =>
                                            setNewRuleForm((f) => ({
                                                ...f,
                                                accruleid: e.target.value,
                                            }))
                                        }
                                        placeholder="101"
                                        min={1}
                                        inputClassName="font-mono text-xs"
                                        size="sm"
                                    />
                                    <Input
                                        label={t(
                                            'accountingSetup.rules.code',
                                            'Code'
                                        )}
                                        value={newRuleForm.acccode}
                                        onChange={(e) =>
                                            setNewRuleForm((f) => ({
                                                ...f,
                                                acccode:
                                                    e.target.value.toUpperCase(),
                                            }))
                                        }
                                        placeholder="RCPT_CASH"
                                        maxLength={30}
                                        inputClassName="font-mono text-xs"
                                        size="sm"
                                    />
                                    <Input
                                        label={t(
                                            'accountingSetup.rules.name',
                                            'Name'
                                        )}
                                        value={newRuleForm.accrulename}
                                        onChange={(e) =>
                                            setNewRuleForm((f) => ({
                                                ...f,
                                                accrulename: e.target.value,
                                            }))
                                        }
                                        placeholder="Receipt by Cash"
                                        inputClassName="text-xs"
                                        size="sm"
                                    />
                                </div>
                                {/* DR/CR Entries */}
                                <div className="mb-2">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[10px] font-body font-medium text-slate-500 dark:text-slate-400 uppercase">
                                            {t(
                                                'accountingSetup.rules.entries',
                                                'Entries'
                                            )}
                                        </span>
                                        <div className="flex items-center gap-1">
                                            <button
                                                onClick={() =>
                                                    addEntryRow('DR')
                                                }
                                                className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded"
                                            >
                                                <ArrowUpCircle className="w-2.5 h-2.5" />{' '}
                                                DR
                                            </button>
                                            <button
                                                onClick={() =>
                                                    addEntryRow('CR')
                                                }
                                                className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded"
                                            >
                                                <ArrowDownCircle className="w-2.5 h-2.5" />{' '}
                                                CR
                                            </button>
                                        </div>
                                    </div>
                                    {newRuleEntries.length === 0 ? (
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 italic text-center py-1">
                                            {t(
                                                'accountingSetup.rules.noEntriesHint',
                                                'Add DR/CR entries (optional)'
                                            )}
                                        </p>
                                    ) : (
                                        <div className="space-y-1">
                                            {newRuleEntries.map(
                                                (entry, idx) => (
                                                    <div
                                                        key={idx}
                                                        className="flex items-center gap-2"
                                                    >
                                                        <Badge
                                                            variant={
                                                                entry.type ===
                                                                'DR'
                                                                    ? 'success'
                                                                    : 'danger'
                                                            }
                                                            size="xs"
                                                        >
                                                            {entry.type}
                                                        </Badge>
                                                        <Select
                                                            options={ledgers.map(
                                                                (l) => ({
                                                                    value: l.ledgercode,
                                                                    label: `${l.ledgercode} - ${l.ledgername}`,
                                                                })
                                                            )}
                                                            value={
                                                                entry.ledgercode
                                                            }
                                                            onChange={(val) =>
                                                                updateEntry(
                                                                    idx,
                                                                    String(
                                                                        Array.isArray(
                                                                            val
                                                                        )
                                                                            ? val[0]
                                                                            : val
                                                                    )
                                                                )
                                                            }
                                                            placeholder={t(
                                                                'accountingSetup.rules.selectLedger',
                                                                'Select ledger...'
                                                            )}
                                                            searchable
                                                            className="flex-1 text-xs"
                                                        />
                                                        <button
                                                            onClick={() =>
                                                                removeEntry(idx)
                                                            }
                                                            className="p-1 text-slate-400 hover:text-rose-500"
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    )}
                                </div>
                                {/* Actions */}
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => {
                                            setShowCreateRule(false)
                                            setNewRuleForm({
                                                accruleid: '',
                                                acccode: '',
                                                accrulename: '',
                                            })
                                            setNewRuleEntries([])
                                        }}
                                        className="px-2 py-1 text-[10px] font-medium text-slate-500 hover:text-slate-700"
                                    >
                                        {t('common.cancel', 'Cancel')}
                                    </button>
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={handleCreateRule}
                                        loading={saveRuleMaster.isPending}
                                        disabled={
                                            !newRuleForm.accruleid ||
                                            !newRuleForm.acccode ||
                                            !newRuleForm.accrulename
                                        }
                                        icon={<Plus className="w-3 h-3" />}
                                    >
                                        {t(
                                            'accountingSetup.rules.createRule',
                                            'Create'
                                        )}
                                    </Button>
                                </div>
                            </div>
                        )}

                        {/* Rules List */}
                        <div className="flex-1 overflow-y-auto p-2 space-y-1.5 scroll-smooth">
                            {filteredRules.length === 0 ? (
                                <div className="text-center py-8">
                                    <ScrollText className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                                    <p className="text-xs font-body text-slate-400">
                                        {searchTerm
                                            ? t(
                                                  'common.noResults',
                                                  'No results found'
                                              )
                                            : t(
                                                  'accountingSetup.rules.allRulesMapped',
                                                  'All rules have been mapped'
                                              )}
                                    </p>
                                </div>
                            ) : (
                                filteredRules.map((rule) => {
                                    const counts = getRuleCounts(rule.accruleid)
                                    const isPreviewing =
                                        previewRuleId === rule.accruleid
                                    return (
                                        <div
                                            key={rule.accruleid}
                                            className={clsx(
                                                'group flex items-center gap-2 p-2 rounded-lg transition-all',
                                                isPreviewing
                                                    ? 'bg-primary-50 dark:bg-slate-700 border border-primary-200 dark:border-primary-800'
                                                    : 'bg-white dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 hover:border-slate-300 dark:hover:border-slate-600'
                                            )}
                                        >
                                            {/* Preview button */}
                                            <Tooltip
                                                content={t(
                                                    'common.preview',
                                                    'Preview'
                                                )}
                                                position="top"
                                            >
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        setPreviewRuleId(
                                                            isPreviewing
                                                                ? null
                                                                : rule.accruleid
                                                        )
                                                    }}
                                                    className={clsx(
                                                        'w-6 h-6 rounded-md flex items-center justify-center transition-colors shrink-0',
                                                        isPreviewing
                                                            ? 'bg-primary-500 text-white'
                                                            : 'bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-primary-100 hover:text-primary-600 dark:hover:bg-slate-600 dark:hover:text-primary-400'
                                                    )}
                                                >
                                                    <Eye className="w-3 h-3" />
                                                </button>
                                            </Tooltip>
                                            {/* Rule info - click to add */}
                                            <div
                                                onClick={() => addRule(rule)}
                                                className="flex-1 min-w-0 cursor-pointer"
                                            >
                                                <p className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                                                    {rule.acccode}
                                                </p>
                                                <p className="text-[10px] font-body text-slate-500 dark:text-slate-400 truncate">
                                                    {rule.accrulename}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                                                    {counts.dr}DR
                                                </span>
                                                <span className="text-[10px] font-mono text-rose-600 dark:text-rose-400">
                                                    {counts.cr}CR
                                                </span>
                                            </div>
                                            {/* Add button */}
                                            <Tooltip
                                                content={t('common.add', 'Add')}
                                                position="top"
                                            >
                                                <button
                                                    onClick={() =>
                                                        addRule(rule)
                                                    }
                                                    className="w-6 h-6 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-800/50 flex items-center justify-center transition-colors shrink-0"
                                                >
                                                    <Plus className="w-3 h-3" />
                                                </button>
                                            </Tooltip>
                                        </div>
                                    )
                                })
                            )}
                        </div>
                    </div>

                    {/* Center Arrow */}
                    <div className="hidden sm:flex items-center justify-center">
                        <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-slate-700 flex items-center justify-center">
                            <ArrowRight className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                        </div>
                    </div>

                    {/* Right Panel - Selected Rules Queue */}
                    <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                        {/* Panel Header */}
                        <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-700 bg-linear-to-r from-primary-50 to-white dark:from-slate-700 dark:to-slate-800">
                            <div className="flex items-center justify-between">
                                <h4 className="font-display text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                    <ListOrdered className="w-3.5 h-3.5 text-secondary-500" />
                                    {t(
                                        'accountingSetup.rules.selectedQueue',
                                        'Selected Queue'
                                    )}
                                </h4>
                                <Badge variant="primary" size="xs">
                                    {selectedRules.length}
                                </Badge>
                            </div>
                            <p className="text-[10px] font-body text-slate-400 dark:text-slate-500 mt-0.5">
                                {t(
                                    'accountingSetup.rules.dragToReorder',
                                    'Drag to reorder execution sequence'
                                )}
                            </p>
                        </div>

                        {/* Selected Rules List */}
                        <div className="flex-1 overflow-y-auto p-2 space-y-1.5 scroll-smooth">
                            {selectedRules.length === 0 ? (
                                <div className="text-center py-8">
                                    <div className="w-12 h-12 mx-auto rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-2">
                                        <ChevronRight className="w-6 h-6 text-slate-400" />
                                    </div>
                                    <p className="text-xs font-body text-slate-400">
                                        {t(
                                            'accountingSetup.rules.selectRulesHint',
                                            'Click rules on the left to add them'
                                        )}
                                    </p>
                                </div>
                            ) : (
                                selectedRules.map((rule, index) => {
                                    const counts = getRuleCounts(rule.accruleid)
                                    return (
                                        <div
                                            key={rule.accruleid}
                                            draggable
                                            onDragStart={() =>
                                                handleDragStart(index)
                                            }
                                            onDragOver={(e) =>
                                                handleDragOver(e, index)
                                            }
                                            onDragEnd={handleDragEnd}
                                            className={clsx(
                                                'group flex items-center gap-2 p-2 rounded-lg border transition-all cursor-move',
                                                draggedIndex === index
                                                    ? 'bg-primary-50 dark:bg-slate-700 border-primary-300 dark:border-primary-700 shadow-lg scale-[1.02]'
                                                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60 hover:border-primary-300 dark:hover:border-primary-700'
                                            )}
                                        >
                                            {/* Drag Handle */}
                                            <div className="flex flex-col items-center gap-0.5">
                                                <button
                                                    onClick={() =>
                                                        moveUp(index)
                                                    }
                                                    disabled={index === 0}
                                                    className="p-0.5 text-slate-400 hover:text-primary-600 disabled:opacity-30 disabled:cursor-not-allowed"
                                                >
                                                    <ChevronDown className="w-3 h-3 rotate-180" />
                                                </button>
                                                <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab active:cursor-grabbing" />
                                                <button
                                                    onClick={() =>
                                                        moveDown(index)
                                                    }
                                                    disabled={
                                                        index ===
                                                        selectedRules.length - 1
                                                    }
                                                    className="p-0.5 text-slate-400 hover:text-primary-600 disabled:opacity-30 disabled:cursor-not-allowed"
                                                >
                                                    <ChevronDown className="w-3 h-3" />
                                                </button>
                                            </div>

                                            {/* Sequence Number */}
                                            <div className="w-7 h-7 rounded-md bg-linear-to-br from-secondary-400 to-secondary-500 text-white flex items-center justify-center text-xs font-bold shadow-xs shrink-0">
                                                {rule.execsequence}
                                            </div>

                                            {/* Rule Info */}
                                            <div className="flex-1 min-w-0">
                                                <p className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                                                    {rule.acccode}
                                                </p>
                                                <p className="text-[10px] font-body text-slate-500 dark:text-slate-400 truncate">
                                                    {rule.accrulename}
                                                </p>
                                            </div>

                                            {/* Badges */}
                                            <div className="flex items-center gap-1 shrink-0">
                                                <Badge
                                                    variant="success"
                                                    size="xs"
                                                >
                                                    {counts.dr}
                                                </Badge>
                                                <Badge
                                                    variant="danger"
                                                    size="xs"
                                                >
                                                    {counts.cr}
                                                </Badge>
                                            </div>

                                            {/* Remove Button */}
                                            <button
                                                onClick={() =>
                                                    removeRule(rule.accruleid)
                                                }
                                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-md opacity-0 group-hover:opacity-100 transition-all"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    )
                                })
                            )}
                        </div>
                    </div>
                </div>

                {/* Preview Section - Auto height based on content */}
                <div className="border-t border-slate-200 dark:border-slate-700 pt-3 mt-2 shrink-0">
                    {previewRuleId && previewEntries.length > 0 ? (
                        (() => {
                            const previewRule = ruleMasters.find(
                                (r) => r.accruleid === previewRuleId
                            )
                            return (
                                <div className="animate-fade-in">
                                    {/* Compact Preview Header */}
                                    <div className="flex items-center gap-2 mb-2">
                                        <ScrollText className="w-3.5 h-3.5 text-primary-500" />
                                        <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 truncate">
                                            {previewRule?.accrulename}
                                        </span>
                                        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                                            ({previewRule?.acccode})
                                        </span>
                                        <span className="ml-auto text-[10px] text-slate-500 dark:text-slate-400">
                                            {previewEntries.length}{' '}
                                            {t(
                                                'accountingSetup.rules.entries',
                                                'entries'
                                            )}
                                        </span>
                                    </div>

                                    {/* DR/CR Grid */}
                                    <div className="grid grid-cols-2 gap-3">
                                        {/* Debit Entries */}
                                        <div className="rounded-lg bg-emerald-50/80 dark:bg-emerald-900/20 p-2 border border-emerald-200/50 dark:border-emerald-700/30">
                                            <div className="flex items-center gap-1.5 mb-1.5">
                                                <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                                <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                                    DR
                                                </span>
                                                <span className="text-[10px] font-bold bg-emerald-200 dark:bg-emerald-800/50 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded-full">
                                                    {previewDR.length}
                                                </span>
                                            </div>
                                            <div className="space-y-1 max-h-20 overflow-y-auto scrollbar-thin">
                                                {previewDR.length === 0 ? (
                                                    <p className="text-[10px] text-emerald-500/60 italic">
                                                        {t(
                                                            'common.none',
                                                            'None'
                                                        )}
                                                    </p>
                                                ) : (
                                                    previewDR.map(
                                                        (entry, idx) => (
                                                            <div
                                                                key={idx}
                                                                className="text-[10px] px-1.5 py-1 rounded bg-white/60 dark:bg-slate-800/40 text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
                                                            >
                                                                <span className="font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
                                                                    {
                                                                        entry.ledgercode
                                                                    }
                                                                </span>
                                                                <span className="text-emerald-700/80 dark:text-emerald-300/80 truncate">
                                                                    {
                                                                        entry.ledgername
                                                                    }
                                                                </span>
                                                            </div>
                                                        )
                                                    )
                                                )}
                                            </div>
                                        </div>

                                        {/* Credit Entries */}
                                        <div className="rounded-lg bg-rose-50/80 dark:bg-rose-900/20 p-2 border border-rose-200/50 dark:border-rose-700/30">
                                            <div className="flex items-center gap-1.5 mb-1.5">
                                                <ArrowDownCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                                                <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                                                    CR
                                                </span>
                                                <span className="text-[10px] font-bold bg-rose-200 dark:bg-rose-800/50 text-rose-700 dark:text-rose-300 px-1.5 py-0.5 rounded-full">
                                                    {previewCR.length}
                                                </span>
                                            </div>
                                            <div className="space-y-1 max-h-20 overflow-y-auto scrollbar-thin">
                                                {previewCR.length === 0 ? (
                                                    <p className="text-[10px] text-rose-500/60 italic">
                                                        {t(
                                                            'common.none',
                                                            'None'
                                                        )}
                                                    </p>
                                                ) : (
                                                    previewCR.map(
                                                        (entry, idx) => (
                                                            <div
                                                                key={idx}
                                                                className="text-[10px] px-1.5 py-1 rounded bg-white/60 dark:bg-slate-800/40 text-rose-700 dark:text-rose-300 flex items-center gap-2"
                                                            >
                                                                <span className="font-mono text-rose-600 dark:text-rose-400 shrink-0">
                                                                    {
                                                                        entry.ledgercode
                                                                    }
                                                                </span>
                                                                <span className="text-rose-700/80 dark:text-rose-300/80 truncate">
                                                                    {
                                                                        entry.ledgername
                                                                    }
                                                                </span>
                                                            </div>
                                                        )
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )
                        })()
                    ) : (
                        /* Empty state placeholder - horizontal layout */
                        <div className="h-full flex items-center justify-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                <Eye className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                            </div>
                            <div>
                                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                    {t(
                                        'accountingSetup.rules.clickToPreview',
                                        'Click the eye icon to preview a rule'
                                    )}
                                </p>
                                <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                    {t(
                                        'accountingSetup.rules.previewDescription',
                                        'See DR/CR entries before adding'
                                    )}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Metadata Field */}
                <div className="mt-3 shrink-0">
                    <Textarea
                        label={t('accountingSetup.common.metadata', 'Metadata')}
                        value={metadata}
                        onChange={(e) => setMetadata(e.target.value)}
                        placeholder='{"key": "value"}'
                        rows={2}
                        inputClassName="font-mono text-xs"
                    />
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-200 dark:border-slate-700">
                    <div className="text-xs font-body text-slate-500 dark:text-slate-400">
                        {selectedRules.length > 0 && (
                            <span className="flex items-center gap-1.5">
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                {t(
                                    'accountingSetup.rules.rulesSelected',
                                    '{{count}} rules selected',
                                    { count: selectedRules.length }
                                )}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={onClose}>
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleSubmit}
                            disabled={selectedRules.length === 0 || isSaving}
                            loading={isSaving}
                            icon={<Plus className="w-3.5 h-3.5" />}
                        >
                            {t('accountingSetup.rules.addSelected', 'Add')}{' '}
                            {selectedRules.length > 0 &&
                                `(${selectedRules.length})`}
                        </Button>
                    </div>
                </div>
            </div>
        </Modal>
    )
}

export default RuleMappingsPanel
