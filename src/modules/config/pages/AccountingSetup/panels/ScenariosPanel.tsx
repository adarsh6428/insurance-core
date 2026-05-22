/**
 * ScenariosPanel - Scenario patterns configuration
 * Premium fintech design with stats cards and table layout
 */

import React, { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Braces,
    Filter,
    Plus,
    Pencil,
    Trash2,
    Lock,
    GripVertical,
    Database,
    ChevronDown,
    ChevronRight,
    FileJson,
    Search,
    RefreshCw,
    X,
    Download,
} from 'lucide-react'
import { clsx } from 'clsx'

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
    useScenarioData,
    useSaveScenarioData,
    useDeleteScenarioData,
    useScenarioDependencies,
} from '@/hooks/queries'
import type {
    AccountingScenarioData,
    AccountingScenarioDependency,
} from '@/types/accountingConfig.types'
import { canModifyRow, parseScenarioData, sanitizeForApi } from '../helpers'

interface ScenariosPanelProps {
    groupCode: string
}

export const ScenariosPanel: React.FC<ScenariosPanelProps> = ({
    groupCode,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedback()
    const [showModal, setShowModal] = useState(false)
    const [editingScenario, setEditingScenario] =
        useState<AccountingScenarioData | null>(null)
    const [deleteConfirmUid, setDeleteConfirmUid] = useState<string | null>(
        null
    )

    const {
        data: scenarios = [],
        isLoading,
        isFetching,
        invalidate,
    } = useScenarioData(groupCode)
    const { data: dependencies = [] } = useScenarioDependencies(groupCode)
    const [searchTerm, setSearchTerm] = useState('')
    const saveScenario = useSaveScenarioData()
    const deleteScenario = useDeleteScenarioData()

    const groupScenarios = useMemo(
        () => scenarios.filter((s) => s.accountinggroupcode === groupCode),
        [scenarios, groupCode]
    )
    const groupDeps = useMemo(
        () =>
            dependencies
                .filter((d) => d.accountinggroupcode === groupCode)
                .sort((a, b) => a.colindex - b.colindex),
        [dependencies, groupCode]
    )

    // Filtered scenarios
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

    // Stats
    const stats = useMemo(() => {
        const totalScenarios = groupScenarios.length
        const totalPatterns = groupScenarios.reduce(
            (sum, s) => sum + parseScenarioData(s.scenariodata).length,
            0
        )
        const totalSize = groupScenarios.reduce(
            (sum, s) => sum + (s.jsonsizeinkb || 0),
            0
        )
        return { totalScenarios, totalPatterns, totalSize }
    }, [groupScenarios])

    const handleAdd = () => {
        setEditingScenario(null)
        setShowModal(true)
    }
    const handleEdit = (scenario: AccountingScenarioData) => {
        setEditingScenario(scenario)
        setShowModal(true)
    }

    const handleDelete = (scenario: AccountingScenarioData) => {
        if (!scenario.accountingscenariodatauid || !canModifyRow(scenario))
            return
        setDeleteConfirmUid(scenario.accountingscenariodatauid)
    }

    const confirmDelete = async () => {
        if (!deleteConfirmUid) return
        try {
            await deleteScenario.mutateAsync(deleteConfirmUid)
            showSuccess(
                t(
                    'accountingSetup.scenarios.deleteSuccess',
                    'Scenario deleted successfully'
                )
            )
        } catch {
            showError(
                t(
                    'accountingSetup.scenarios.deleteError',
                    'Failed to delete scenario'
                )
            )
        }
        setDeleteConfirmUid(null)
    }

    const handleSave = async (data: Partial<AccountingScenarioData>) => {
        try {
            const isOverride = editingScenario && !canModifyRow(editingScenario)
            await saveScenario.mutateAsync(
                sanitizeForApi({
                    ...editingScenario,
                    id: isOverride ? undefined : editingScenario?.id,
                    accountinggroupcode: groupCode,
                    ...data,
                })
            )
            setShowModal(false)
            showSuccess(
                t(
                    'accountingSetup.scenarios.saveSuccess',
                    'Scenario saved successfully'
                )
            )
        } catch {
            showError(
                t(
                    'accountingSetup.scenarios.saveError',
                    'Failed to save scenario'
                )
            )
        }
    }

    // Track expanded scenarios for multiple patterns
    const [expandedScenarios, setExpandedScenarios] = useState<Set<string>>(
        new Set()
    )

    const toggleExpanded = (code: string) => {
        setExpandedScenarios((prev) => {
            const next = new Set(prev)
            if (next.has(code)) next.delete(code)
            else next.add(code)
            return next
        })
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
            {/* Combined Filter Bar with Inline Stats */}
            <div className="flex items-center justify-between gap-3 px-3 py-2 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 rounded-xl">
                {/* Left: Search */}
                <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t('common.search', 'Search...')}
                    size="sm"
                    leftIcon={<Search />}
                    wrapperClassName="w-36"
                />

                {/* Center: Count + Inline Stats */}
                <div className="flex items-center gap-3 flex-1 justify-center">
                    <span className="text-xs font-body text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {filteredScenarios.length}
                        </span>
                        /{groupScenarios.length}
                    </span>
                    <div className="hidden sm:flex items-center gap-2 text-xs font-body">
                        <span className="flex items-center gap-1 text-secondary-600 dark:text-secondary-400">
                            <FileJson className="w-3 h-3" />
                            {stats.totalPatterns}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">
                            •
                        </span>
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <Database className="w-3 h-3" />
                            {stats.totalSize.toFixed(1)}KB
                        </span>
                    </div>
                </div>

                {/* Right: Actions + Add Button */}
                <div className="flex items-center gap-1">
                    {searchTerm && (
                        <button
                            onClick={() => setSearchTerm('')}
                            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-md transition-colors"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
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
                        onClick={() => {
                            const csv = [
                                [
                                    'Scenario Code',
                                    'Description',
                                    'Pattern Count',
                                ].join(','),
                                ...filteredScenarios.map((s) =>
                                    [
                                        s.accountingscenariocode,
                                        s.scenariodescription || '',
                                        parseScenarioData(s.scenariodata)
                                            .length,
                                    ].join(',')
                                ),
                            ].join('\n')
                            const blob = new Blob([csv], { type: 'text/csv' })
                            const url = URL.createObjectURL(blob)
                            const a = document.createElement('a')
                            a.href = url
                            a.download = `scenarios-${groupCode}.csv`
                            a.click()
                        }}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-md transition-colors"
                    >
                        <Download className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleAdd}
                        icon={<Plus className="w-3.5 h-3.5" />}
                    >
                        {t('accountingSetup.scenarios.addScenario', 'Add')}
                    </Button>
                </div>
            </div>

            {/* Info: No Dependencies configured */}
            {groupDeps.length === 0 && (
                <div className="p-3 bg-linear-to-r from-primary-50 to-primary-50/30 dark:from-slate-700 dark:to-slate-700/50 border border-primary-200 dark:border-primary-800/50 rounded-xl">
                    <p className="text-xs font-body text-primary-700 dark:text-primary-300 flex items-center gap-2">
                        <Filter className="w-3.5 h-3.5" />
                        {t(
                            'accountingSetup.scenarios.noDepsInfo',
                            'No dependency columns configured. Scenarios will be saved without pattern data.'
                        )}
                    </p>
                </div>
            )}

            {/* Scenarios Table */}
            {groupDeps.length > 0 ? (
                <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden bg-white dark:bg-slate-800/50 shadow-xs">
                    {filteredScenarios.length === 0 ? (
                        <div className="text-center py-16">
                            <div className="w-20 h-20 mx-auto rounded-2xl bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center mb-4 shadow-inner">
                                <Braces className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                            </div>
                            <h4 className="text-base font-display font-semibold text-slate-600 dark:text-slate-400 mb-2">
                                {searchTerm
                                    ? t(
                                          'common.noSearchResults',
                                          'No results found'
                                      )
                                    : t(
                                          'accountingSetup.scenarios.noScenarios',
                                          'No scenarios configured'
                                      )}
                            </h4>
                            <p className="text-sm font-body text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
                                {searchTerm
                                    ? t(
                                          'common.tryDifferentSearch',
                                          'Try a different search term'
                                      )
                                    : t(
                                          'accountingSetup.scenarios.noScenariosHint',
                                          'Add scenarios to define JSONB patterns for rule matching'
                                      )}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                {/* Table Header */}
                                <thead>
                                    <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700">
                                        <th className="w-10 px-3 py-4" />
                                        <th className="sticky left-0 z-10 bg-slate-50 dark:bg-slate-900/50 px-4 py-4 text-left font-display font-semibold text-slate-700 dark:text-slate-200 border-r border-slate-200 dark:border-slate-700 min-w-[160px]">
                                            <div className="flex flex-col gap-1 items-start">
                                                <span>
                                                    {t(
                                                        'accountingSetup.scenarios.scenarioCode',
                                                        'Scenario'
                                                    )}
                                                </span>
                                                <Badge
                                                    variant="secondary"
                                                    size="sm"
                                                    className="w-fit"
                                                >
                                                    {t(
                                                        'accountingSetup.scenarios.fetch',
                                                        'FETCH'
                                                    )}
                                                </Badge>
                                            </div>
                                        </th>
                                        {groupDeps.map((dep) => (
                                            <th
                                                key={dep.keyword}
                                                className="px-4 py-4 text-left font-medium text-slate-600 dark:text-slate-300 min-w-[120px] max-w-[180px]"
                                            >
                                                <div className="flex flex-col gap-1 items-start">
                                                    <span
                                                        className="font-mono text-xs truncate"
                                                        title={dep.keyword}
                                                    >
                                                        {dep.keyword}
                                                        {dep.ismandatory && (
                                                            <span className="text-rose-500 ml-0.5">
                                                                *
                                                            </span>
                                                        )}
                                                    </span>
                                                    <Badge
                                                        variant={
                                                            dep.filterorfetch ===
                                                            'FILTER'
                                                                ? 'primary'
                                                                : 'secondary'
                                                        }
                                                        size="sm"
                                                        className="w-fit"
                                                    >
                                                        {dep.filterorfetch}
                                                    </Badge>
                                                </div>
                                            </th>
                                        ))}
                                        <th className="w-24 px-4 py-4 text-right font-medium text-slate-500 dark:text-slate-400">
                                            {t('common.actions', 'Actions')}
                                        </th>
                                    </tr>
                                </thead>

                                {/* Table Body */}
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredScenarios.map(
                                        (scenario, scenarioIdx) => {
                                            const canModify =
                                                canModifyRow(scenario)
                                            const patterns = parseScenarioData(
                                                scenario.scenariodata
                                            )
                                            const patternCount = patterns.length
                                            const isExpanded =
                                                expandedScenarios.has(
                                                    scenario.accountingscenariocode
                                                )
                                            const hasMultiple = patternCount > 1

                                            return (
                                                <React.Fragment
                                                    key={
                                                        scenario.id ||
                                                        scenario.accountingscenariocode
                                                    }
                                                >
                                                    {/* First Pattern Row */}
                                                    <tr
                                                        className={clsx(
                                                            'group transition-colors',
                                                            scenarioIdx % 2 ===
                                                                0
                                                                ? 'bg-white dark:bg-slate-800/30'
                                                                : 'bg-slate-50/50 dark:bg-slate-800/50',
                                                            'hover:bg-primary-50-50 dark:hover:bg-slate-700/50'
                                                        )}
                                                    >
                                                        <td className="px-3 py-4 text-center">
                                                            {hasMultiple && (
                                                                <button
                                                                    onClick={() =>
                                                                        toggleExpanded(
                                                                            scenario.accountingscenariocode
                                                                        )
                                                                    }
                                                                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                                                                >
                                                                    {isExpanded ? (
                                                                        <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                                                    ) : (
                                                                        <ChevronRight className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                                                    )}
                                                                </button>
                                                            )}
                                                        </td>

                                                        <td
                                                            className={clsx(
                                                                'sticky left-0 z-10 px-4 py-4 border-r border-slate-200 dark:border-slate-700',
                                                                scenarioIdx %
                                                                    2 ===
                                                                    0
                                                                    ? 'bg-white dark:bg-slate-800/30'
                                                                    : 'bg-slate-50/50 dark:bg-slate-800/50',
                                                                'group-hover:bg-primary-50-50 dark:group-hover:bg-slate-700/50'
                                                            )}
                                                        >
                                                            <div className="flex flex-col gap-1">
                                                                <div className="flex items-center gap-2">
                                                                    <span
                                                                        className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[140px]"
                                                                        title={
                                                                            scenario.scenariodescription ||
                                                                            scenario.accountingscenariocode
                                                                        }
                                                                    >
                                                                        {scenario.scenariodescription ||
                                                                            scenario.accountingscenariocode}
                                                                    </span>
                                                                    {!canModify && (
                                                                        <Badge
                                                                            variant="outline"
                                                                            size="sm"
                                                                        >
                                                                            <Lock className="w-3 h-3" />
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                                <span className="text-xs font-mono font-body text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                                                                    {
                                                                        scenario.accountingscenariocode
                                                                    }
                                                                </span>
                                                                {hasMultiple && (
                                                                    <Badge
                                                                        variant="info"
                                                                        size="sm"
                                                                        className="mt-1 w-fit"
                                                                    >
                                                                        {
                                                                            patternCount
                                                                        }{' '}
                                                                        {t(
                                                                            'accountingSetup.scenarios.patterns',
                                                                            'patterns'
                                                                        )}
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </td>

                                                        {groupDeps.map(
                                                            (dep, colIdx) => {
                                                                const cellValue =
                                                                    patterns[0]?.[
                                                                        colIdx
                                                                    ]
                                                                return (
                                                                    <td
                                                                        key={
                                                                            dep.keyword
                                                                        }
                                                                        className="px-4 py-4"
                                                                    >
                                                                        {cellValue !==
                                                                            undefined &&
                                                                        cellValue !==
                                                                            null &&
                                                                        cellValue !==
                                                                            '' ? (
                                                                            <span
                                                                                className={clsx(
                                                                                    'inline-block px-2.5 py-1 rounded-lg font-mono text-xs',
                                                                                    dep.filterorfetch ===
                                                                                        'FILTER'
                                                                                        ? 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                                                                        : 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                                                                                )}
                                                                            >
                                                                                {String(
                                                                                    cellValue
                                                                                )}
                                                                            </span>
                                                                        ) : (
                                                                            <span className="text-slate-300 dark:text-slate-600">
                                                                                —
                                                                            </span>
                                                                        )}
                                                                    </td>
                                                                )
                                                            }
                                                        )}

                                                        <td className="px-4 py-4">
                                                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <button
                                                                    onClick={() =>
                                                                        handleEdit(
                                                                            scenario
                                                                        )
                                                                    }
                                                                    className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-lg transition-colors"
                                                                    title={t(
                                                                        'common.edit',
                                                                        'Edit'
                                                                    )}
                                                                >
                                                                    <Pencil className="w-4 h-4" />
                                                                </button>
                                                                {canModify ? (
                                                                    <button
                                                                        onClick={() =>
                                                                            handleDelete(
                                                                                scenario
                                                                            )
                                                                        }
                                                                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
                                                                        title={t(
                                                                            'common.delete',
                                                                            'Delete'
                                                                        )}
                                                                    >
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </button>
                                                                ) : (
                                                                    <Lock className="w-4 h-4 text-slate-300 dark:text-slate-600 mx-2" />
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>

                                                    {/* Additional Pattern Rows (OR conditions) */}
                                                    {hasMultiple &&
                                                        isExpanded &&
                                                        patterns
                                                            .slice(1)
                                                            .map(
                                                                (
                                                                    pattern,
                                                                    patternIdx
                                                                ) => (
                                                                    <tr
                                                                        key={`${scenario.accountingscenariocode}-${patternIdx + 1}`}
                                                                        className="bg-slate-50/80 dark:bg-slate-900/30 border-l-3 border-l-primary-400 dark:border-l-primary-600"
                                                                    >
                                                                        <td className="px-3 py-3" />
                                                                        <td className="sticky left-0 z-10 px-4 py-3 bg-slate-50/80 dark:bg-slate-900/30 border-r border-slate-200 dark:border-slate-700">
                                                                            <Badge
                                                                                variant="primary"
                                                                                size="sm"
                                                                            >
                                                                                OR
                                                                            </Badge>
                                                                        </td>
                                                                        {groupDeps.map(
                                                                            (
                                                                                dep,
                                                                                colIdx
                                                                            ) => {
                                                                                const cellValue =
                                                                                    pattern[
                                                                                        colIdx
                                                                                    ]
                                                                                return (
                                                                                    <td
                                                                                        key={
                                                                                            dep.keyword
                                                                                        }
                                                                                        className="px-4 py-3"
                                                                                    >
                                                                                        {cellValue !==
                                                                                            undefined &&
                                                                                        cellValue !==
                                                                                            null &&
                                                                                        cellValue !==
                                                                                            '' ? (
                                                                                            <span
                                                                                                className={clsx(
                                                                                                    'inline-block px-2.5 py-1 rounded-lg font-mono text-xs',
                                                                                                    dep.filterorfetch ===
                                                                                                        'FILTER'
                                                                                                        ? 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                                                                                        : 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                                                                                                )}
                                                                                            >
                                                                                                {String(
                                                                                                    cellValue
                                                                                                )}
                                                                                            </span>
                                                                                        ) : (
                                                                                            <span className="text-slate-300 dark:text-slate-600">
                                                                                                —
                                                                                            </span>
                                                                                        )}
                                                                                    </td>
                                                                                )
                                                                            }
                                                                        )}
                                                                        <td className="px-4 py-3" />
                                                                    </tr>
                                                                )
                                                            )}
                                                </React.Fragment>
                                            )
                                        }
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Table Footer */}
                    {filteredScenarios.length > 0 && (
                        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                            <span className="text-xs font-body text-slate-600 dark:text-slate-400">
                                <span className="font-semibold">
                                    {filteredScenarios.length}
                                </span>{' '}
                                {filteredScenarios.length === 1
                                    ? t(
                                          'accountingSetup.scenarios.scenario',
                                          'scenario'
                                      )
                                    : t(
                                          'accountingSetup.scenarios.scenarios',
                                          'scenarios'
                                      )}
                                {searchTerm && (
                                    <span className="text-slate-400">
                                        {' '}
                                        of {groupScenarios.length}
                                    </span>
                                )}
                                <span className="mx-2 text-slate-300 dark:text-slate-600">
                                    •
                                </span>
                                <span className="font-semibold">
                                    {stats.totalPatterns}
                                </span>{' '}
                                {t(
                                    'accountingSetup.scenarios.totalPatterns',
                                    'total patterns'
                                )}
                            </span>
                            <span className="text-xs font-body text-slate-500 dark:text-slate-500">
                                {groupDeps.length}{' '}
                                {t(
                                    'accountingSetup.scenarios.columns',
                                    'columns'
                                )}
                            </span>
                        </div>
                    )}
                </div>
            ) : (
                /* Simple list when no dependencies */
                <div className="space-y-2">
                    {filteredScenarios.length === 0 ? (
                        <div className="text-center py-12 border border-slate-200 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-800/50">
                            <div className="w-16 h-16 mx-auto rounded-2xl bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center mb-4">
                                <Braces className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                            </div>
                            <p className="text-sm font-body text-slate-500 dark:text-slate-400">
                                {t(
                                    'accountingSetup.scenarios.noScenarios',
                                    'No scenarios configured'
                                )}
                            </p>
                        </div>
                    ) : (
                        filteredScenarios.map((scenario) => {
                            const canModify = canModifyRow(scenario)
                            return (
                                <div
                                    key={
                                        scenario.id ||
                                        scenario.accountingscenariocode
                                    }
                                    className="group p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-md transition-all"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-linear-to-br from-primary-100 to-primary-200 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center">
                                                <Braces className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                        {scenario.scenariodescription ||
                                                            scenario.accountingscenariocode}
                                                    </span>
                                                    {!canModify && (
                                                        <Badge
                                                            variant="outline"
                                                            size="sm"
                                                            icon={
                                                                <Lock className="w-2.5 h-2.5" />
                                                            }
                                                        >
                                                            {t(
                                                                'common.inherited',
                                                                'Inherited'
                                                            )}
                                                        </Badge>
                                                    )}
                                                </div>
                                                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                                    {
                                                        scenario.accountingscenariocode
                                                    }
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={() =>
                                                    handleEdit(scenario)
                                                }
                                                className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-600 rounded-lg transition-colors"
                                            >
                                                <Pencil className="w-4 h-4" />
                                            </button>
                                            {canModify ? (
                                                <button
                                                    onClick={() =>
                                                        handleDelete(scenario)
                                                    }
                                                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            ) : (
                                                <div className="w-8" />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>
            )}

            <ScenarioModal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                scenario={editingScenario}
                dependencies={groupDeps}
                onSave={handleSave}
                isSaving={saveScenario.isPending}
            />

            {/* Delete Confirmation */}
            <ConfirmModal
                isOpen={!!deleteConfirmUid}
                onClose={() => setDeleteConfirmUid(null)}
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
                loading={deleteScenario.isPending}
            />
        </div>
    )
}

// ===== Scenario Modal =====

interface ScenarioModalProps {
    isOpen: boolean
    onClose: () => void
    scenario: AccountingScenarioData | null
    dependencies: AccountingScenarioDependency[]
    onSave: (data: Partial<AccountingScenarioData>) => void
    isSaving: boolean
}

const ScenarioModal: React.FC<ScenarioModalProps> = ({
    isOpen,
    onClose,
    scenario,
    dependencies,
    onSave,
    isSaving,
}) => {
    const { t } = useTranslation()

    // Track previous state to detect changes during render
    const [prevScenario, setPrevScenario] = useState(scenario)
    const [prevIsOpen, setPrevIsOpen] = useState(isOpen)

    const getInitialForm = (s: typeof scenario, deps: typeof dependencies) => {
        // When no dependencies, patterns is empty (scenariodata will be [])
        const hasDeps = deps.length > 0
        if (s) {
            const parsed = parseScenarioData(s.scenariodata)
            return {
                code: s.accountingscenariocode,
                metadata: s?.metadata || '',
                patterns: hasDeps
                    ? parsed.length > 0
                        ? parsed.map((row) => (row as unknown[]).map(String))
                        : [deps.map(() => '')]
                    : [],
            }
        }
        return {
            code: '',
            metadata: '',
            patterns: hasDeps ? [deps.map(() => '')] : [],
        }
    }

    const [form, setForm] = useState(() =>
        getInitialForm(scenario, dependencies)
    )

    // Reset form during render when modal opens or entity changes - no flash
    if (isOpen && (!prevIsOpen || scenario !== prevScenario)) {
        setPrevIsOpen(isOpen)
        setPrevScenario(scenario)
        setForm(getInitialForm(scenario, dependencies))
    }
    if (!isOpen && prevIsOpen) {
        setPrevIsOpen(false)
    }

    const isOverride = scenario && !canModifyRow(scenario)

    const handleAddRow = () =>
        setForm((f) => ({
            ...f,
            patterns: [...f.patterns, dependencies.map(() => '')],
        }))
    const handleRemoveRow = (idx: number) => {
        if (form.patterns.length > 1)
            setForm((f) => ({
                ...f,
                patterns: f.patterns.filter((_, i) => i !== idx),
            }))
    }
    const handleCellChange = (
        rowIdx: number,
        colIdx: number,
        value: string
    ) => {
        setForm((f) => ({
            ...f,
            patterns: f.patterns.map((row, ri) =>
                ri === rowIdx
                    ? row.map((cell, ci) => (ci === colIdx ? value : cell))
                    : row
            ),
        }))
    }

    const hasDependencies = dependencies.length > 0

    // Validate value against datatype (handles both uppercase and original case)
    const validateDatatype = (value: string, datatype?: string): boolean => {
        if (!value || value.trim() === '') return true // Empty is valid (required check is separate)
        const trimmed = value.trim()
        const dt = (datatype || 'String').toLowerCase()

        switch (dt) {
            case 'integer':
                return /^-?\d+$/.test(trimmed)
            case 'decimal':
            case 'number':
                return /^-?\d+(\.\d+)?$/.test(trimmed)
            case 'dob':
            case 'date':
                // Accept common date formats: YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, or valid Date
                return (
                    /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ||
                    /^\d{2}[\/\-]\d{2}[\/\-]\d{4}$/.test(trimmed) ||
                    !isNaN(Date.parse(trimmed))
                )
            case 'boolean':
            case 'bool':
                return [
                    'true',
                    'false',
                    'yes',
                    'no',
                    '1',
                    '0',
                    'y',
                    'n',
                ].includes(trimmed.toLowerCase())
            case 'string':
            default:
                return true
        }
    }

    // Get validation error message
    const getValidationError = (datatype?: string): string => {
        const dt = (datatype || 'String').toLowerCase()
        switch (dt) {
            case 'integer':
                return 'Must be a whole number'
            case 'decimal':
            case 'number':
                return 'Must be a number'
            case 'dob':
            case 'date':
                return 'Must be a valid date (YYYY-MM-DD)'
            case 'boolean':
            case 'bool':
                return 'Must be true/false, yes/no, or 1/0'
            default:
                return ''
        }
    }

    const jsonPreview = useMemo(() => {
        if (!hasDependencies) {
            return { json: 'null', sizeKb: '0.00' }
        }
        const data = form.patterns.map((row) => row.map((v) => v || null))
        const jsonStr = JSON.stringify(data)
        const sizeKb = (
            new TextEncoder().encode(jsonStr).length / 1024
        ).toFixed(2)
        return { json: jsonStr, sizeKb }
    }, [form.patterns, hasDependencies])

    // Check if required fields are filled in all pattern rows
    const hasRequiredFieldsMissing = useMemo(() => {
        if (!hasDependencies) return false
        return form.patterns.some((row) =>
            dependencies.some(
                (dep, colIdx) =>
                    dep.ismandatory &&
                    (!row[colIdx] || row[colIdx].trim() === '')
            )
        )
    }, [form.patterns, dependencies, hasDependencies])

    // Check for datatype validation errors
    const hasValidationErrors = useMemo(() => {
        if (!hasDependencies) return false
        return form.patterns.some((row) =>
            dependencies.some(
                (dep, colIdx) =>
                    row[colIdx] && !validateDatatype(row[colIdx], dep.datatype)
            )
        )
    }, [form.patterns, dependencies, hasDependencies])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (form.code) {
            // When no dependencies, scenariodata is empty array; otherwise it's JSONB array of patterns
            const scenariodataJson = hasDependencies
                ? JSON.stringify(
                      form.patterns.map((row) => row.map((v) => v || null))
                  )
                : '[]'
            onSave({
                accountingscenariocode: form.code,
                metadata: form.metadata || undefined,
                scenariodata: scenariodataJson,
            })
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            title={
                scenario
                    ? t('common.edit', 'Edit Scenario')
                    : t('common.add', 'Add Scenario')
            }
            icon={<Braces className="w-4 h-4" />}
            headerVariant="gradient"
        >
            <form onSubmit={handleSubmit} className="space-y-3">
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

                <Input
                    label="Scenario Code"
                    required
                    value={form.code}
                    onChange={(e) =>
                        setForm((f) => ({
                            ...f,
                            code: e.target.value.toUpperCase(),
                        }))
                    }
                    placeholder="e.g., PYGT_ACPT"
                    disabled={!!scenario}
                    inputClassName="font-mono"
                    size="sm"
                />

                <Textarea
                    label={t('accountingSetup.common.metadata', 'Metadata')}
                    helperText={t('common.optional', 'Optional')}
                    value={form.metadata}
                    onChange={(e) =>
                        setForm((f) => ({ ...f, metadata: e.target.value }))
                    }
                    placeholder='{"key": "value"}'
                    rows={2}
                    inputClassName="font-mono text-xs"
                />

                {/* Column Reference */}
                {dependencies.length > 0 && (
                    <div className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                            Column Reference
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {dependencies.map((dep) => (
                                <Badge
                                    key={dep.keyword}
                                    variant={
                                        dep.filterorfetch === 'FILTER'
                                            ? 'primary'
                                            : 'secondary'
                                    }
                                    size="sm"
                                >
                                    [{dep.colindex}] {dep.keyword}
                                </Badge>
                            ))}
                        </div>
                    </div>
                )}

                {/* Pattern Editor - only show when dependencies exist */}
                {hasDependencies ? (
                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                                <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    <GripVertical className="w-3 h-3" />
                                    Pattern Values
                                </label>
                                <Badge variant="info" size="sm">
                                    {form.patterns.length}{' '}
                                    {form.patterns.length === 1
                                        ? 'row'
                                        : 'rows'}
                                </Badge>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                type="button"
                                onClick={handleAddRow}
                                icon={<Plus className="w-3 h-3" />}
                            >
                                Row
                            </Button>
                        </div>

                        {/* Column Headers */}
                        <div className="flex gap-1.5 mb-1.5 pl-6">
                            {dependencies.map((dep) => (
                                <div
                                    key={dep.keyword}
                                    className="flex-1 text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate px-1"
                                >
                                    <span className="text-primary-500">
                                        [{dep.colindex}]
                                    </span>{' '}
                                    {dep.keyword}
                                    {dep.ismandatory && (
                                        <span className="text-rose-500 ml-0.5">
                                            *
                                        </span>
                                    )}
                                </div>
                            ))}
                            <div className="w-7" />
                        </div>

                        {/* Pattern Rows */}
                        <div className="space-y-1.5 max-h-32 overflow-y-auto">
                            {form.patterns.map((row, rowIdx) => (
                                <div
                                    key={rowIdx}
                                    className="flex gap-1.5 items-center group"
                                >
                                    <GripVertical className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 cursor-grab shrink-0" />
                                    {row.map((cell, colIdx) => {
                                        const dep = dependencies[colIdx]
                                        const isRequired = dep?.ismandatory
                                        const isEmpty =
                                            !cell || cell.trim() === ''
                                        const isInvalid =
                                            cell &&
                                            !validateDatatype(
                                                cell,
                                                dep?.datatype
                                            )
                                        const hasError =
                                            (isRequired && isEmpty) || isInvalid
                                        return (
                                            <div
                                                key={colIdx}
                                                className="flex-1 relative"
                                            >
                                                <input
                                                    type="text"
                                                    value={cell}
                                                    onChange={(e) =>
                                                        handleCellChange(
                                                            rowIdx,
                                                            colIdx,
                                                            e.target.value
                                                        )
                                                    }
                                                    className={clsx(
                                                        'input-sm w-full font-mono text-xs',
                                                        hasError &&
                                                            'border-rose-300 dark:border-rose-700 focus:border-rose-400 focus:ring-rose-200'
                                                    )}
                                                    placeholder={
                                                        dep?.keyword || ''
                                                    }
                                                    required={isRequired}
                                                    title={
                                                        isInvalid
                                                            ? getValidationError(
                                                                  dep?.datatype
                                                              )
                                                            : undefined
                                                    }
                                                />
                                                {isInvalid && (
                                                    <span className="absolute -bottom-3.5 left-0 text-[10px] text-rose-500 truncate max-w-full">
                                                        {getValidationError(
                                                            dep?.datatype
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        )
                                    })}
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveRow(rowIdx)}
                                        disabled={form.patterns.length <= 1}
                                        className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 rounded transition-colors"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="p-3 bg-primary-50 dark:bg-slate-700 rounded-lg border border-primary-200 dark:border-primary-800/50">
                        <p className="text-xs text-primary-700 dark:text-primary-300">
                            {t(
                                'accountingSetup.scenarios.noDependencies',
                                'No dependencies defined for this group. Scenario will be created without pattern matching (scenariodata = []).'
                            )}
                        </p>
                    </div>
                )}

                {/* JSON Preview */}
                <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-2.5 border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-1.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Database className="w-3 h-3" />
                            JSONB Preview
                        </p>
                        <Badge variant="secondary" size="sm">
                            {jsonPreview.sizeKb} KB
                        </Badge>
                    </div>
                    <pre className="text-[10px] font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded p-1.5 overflow-x-auto max-h-16 whitespace-pre-wrap break-all">
                        {jsonPreview.json}
                    </pre>
                </div>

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
                        disabled={
                            !form.code ||
                            isSaving ||
                            hasRequiredFieldsMissing ||
                            hasValidationErrors
                        }
                        loading={isSaving}
                        title={
                            hasRequiredFieldsMissing
                                ? t(
                                      'accountingSetup.scenarios.fillRequiredFields',
                                      'Please fill all required fields (marked with *)'
                                  )
                                : hasValidationErrors
                                  ? t(
                                        'accountingSetup.scenarios.fixValidationErrors',
                                        'Please fix validation errors'
                                    )
                                  : undefined
                        }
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

export default ScenariosPanel
