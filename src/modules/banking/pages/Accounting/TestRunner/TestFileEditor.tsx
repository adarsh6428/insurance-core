/**
 * TestFileEditor Component
 * Allows viewing and editing test scenarios with both raw JSON and structured form views
 * Supports session persistence (sessionStorage) and file download
 */

import { useState, useCallback, useEffect, memo } from 'react'
import { logger } from '@/utils/logger'
import { useTranslation } from '@/context/LanguageContext'
import {
    X,
    Code,
    FormInput,
    Save,
    Download,
    RotateCcw,
    Plus,
    Trash2,
    ChevronDown,
    ChevronRight,
    AlertCircle,
    Copy,
    Check,
    FlaskConical,
    GripVertical,
} from 'lucide-react'
import { Select, type SelectOption, Input, Textarea } from '@/components/ui'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import type {
    ParsedCollection,
    ParsedScenario,
    ParsedStep,
} from './postmanParser'

interface TestFileEditorProps {
    collection: ParsedCollection
    onClose: () => void
    onApplyChanges: (collection: ParsedCollection) => void
    onResetToFile: () => void
    hasSessionChanges: boolean
}

type EditorTab = 'form' | 'json'

// Static dropdown options
const MAPPING_OPTIONS: SelectOption[] = [
    { value: 'FULL', label: 'Full Mapping' },
    { value: 'PARTIAL', label: 'Partial Mapping' },
    { value: 'NA', label: 'N/A - No Mapping' },
]

const METHOD_OPTIONS: SelectOption[] = [
    { value: 'POST', label: 'POST' },
    { value: 'GET', label: 'GET' },
    { value: 'PUT', label: 'PUT' },
    { value: 'DELETE', label: 'DELETE' },
]

export const TestFileEditor = memo<TestFileEditorProps>(
    function TestFileEditor({
        collection,
        onClose,
        onApplyChanges,
        onResetToFile,
        hasSessionChanges,
    }) {
        const { t } = useTranslation()

        // Fetch instrument and purpose options from API
        const { getOptions: getMasterOptions } = useMasterKeywordOptions([
            'RECEIPTINSTRUMENT',
            'RECEIPTPURPOSE',
        ])
        const instrumentOptions = getMasterOptions('RECEIPTINSTRUMENT')
        const purposeOptions = getMasterOptions('RECEIPTPURPOSE')

        const [activeTab, setActiveTab] = useState<EditorTab>('form')
        const [editedCollection, setEditedCollection] =
            useState<ParsedCollection>(collection)
        const [jsonText, setJsonText] = useState(() =>
            JSON.stringify(collection, null, 2)
        )
        const [jsonError, setJsonError] = useState<string | null>(null)
        const [expandedScenarios, setExpandedScenarios] = useState<Set<string>>(
            new Set()
        )
        const [expandedSteps, setExpandedSteps] = useState<Set<string>>(
            new Set()
        )
        const [copied, setCopied] = useState(false)
        const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)

        // Sync JSON text when switching to JSON tab
        useEffect(() => {
            if (activeTab === 'json') {
                setJsonText(JSON.stringify(editedCollection, null, 2))
                setJsonError(null)
            }
        }, [activeTab, editedCollection])

        // Toggle scenario expansion
        const toggleScenario = useCallback((scenarioId: string) => {
            setExpandedScenarios((prev) => {
                const next = new Set(prev)
                if (next.has(scenarioId)) {
                    next.delete(scenarioId)
                } else {
                    next.add(scenarioId)
                }
                return next
            })
        }, [])

        // Toggle step expansion
        const toggleStep = useCallback((stepId: string) => {
            setExpandedSteps((prev) => {
                const next = new Set(prev)
                if (next.has(stepId)) {
                    next.delete(stepId)
                } else {
                    next.add(stepId)
                }
                return next
            })
        }, [])

        // Update scenario field
        const updateScenario = useCallback(
            (
                scenarioId: string,
                field: keyof ParsedScenario,
                value: unknown
            ) => {
                setEditedCollection((prev) => ({
                    ...prev,
                    scenarios: prev.scenarios.map((s) =>
                        s.id === scenarioId ? { ...s, [field]: value } : s
                    ),
                    groups: prev.groups.map((g) => ({
                        ...g,
                        scenarios: g.scenarios.map((s) =>
                            s.id === scenarioId ? { ...s, [field]: value } : s
                        ),
                    })),
                }))
                setHasUnsavedChanges(true)
            },
            []
        )

        // Update step field
        const updateStep = useCallback(
            (
                scenarioId: string,
                stepId: string,
                field: keyof ParsedStep,
                value: unknown
            ) => {
                setEditedCollection((prev) => ({
                    ...prev,
                    scenarios: prev.scenarios.map((s) =>
                        s.id === scenarioId
                            ? {
                                  ...s,
                                  steps: s.steps.map((st) =>
                                      st.id === stepId
                                          ? { ...st, [field]: value }
                                          : st
                                  ),
                              }
                            : s
                    ),
                    groups: prev.groups.map((g) => ({
                        ...g,
                        scenarios: g.scenarios.map((s) =>
                            s.id === scenarioId
                                ? {
                                      ...s,
                                      steps: s.steps.map((st) =>
                                          st.id === stepId
                                              ? { ...st, [field]: value }
                                              : st
                                      ),
                                  }
                                : s
                        ),
                    })),
                }))
                setHasUnsavedChanges(true)
            },
            []
        )

        // Add new scenario
        const addScenario = useCallback(() => {
            const newId = `scenario_${Date.now()}`
            const newScenario: ParsedScenario = {
                id: newId,
                name: 'New Scenario',
                description: 'New test scenario',
                instrument: 'PYGT',
                purpose: 'NWBS',
                mapping: 'NA',
                steps: [],
            }
            setEditedCollection((prev) => ({
                ...prev,
                scenarios: [...prev.scenarios, newScenario],
            }))
            setExpandedScenarios((prev) => new Set([...prev, newId]))
            setHasUnsavedChanges(true)
        }, [])

        // Remove scenario
        const removeScenario = useCallback((scenarioId: string) => {
            setEditedCollection((prev) => ({
                ...prev,
                scenarios: prev.scenarios.filter((s) => s.id !== scenarioId),
                groups: prev.groups
                    .map((g) => ({
                        ...g,
                        scenarios: g.scenarios.filter(
                            (s) => s.id !== scenarioId
                        ),
                    }))
                    .filter((g) => g.scenarios.length > 0),
            }))
            setHasUnsavedChanges(true)
        }, [])

        // Add new step to scenario
        const addStep = useCallback((scenarioId: string) => {
            const newStepId = `step_${Date.now()}`
            const newStep: ParsedStep = {
                id: newStepId,
                name: 'New Step',
                endpoint: 'pastransaction/api/',
                method: 'POST',
                bodyTemplate: '{\n  \n}',
                extractsReceiptId: false,
                variableExtractions: [],
            }
            setEditedCollection((prev) => ({
                ...prev,
                scenarios: prev.scenarios.map((s) =>
                    s.id === scenarioId
                        ? { ...s, steps: [...s.steps, newStep] }
                        : s
                ),
                groups: prev.groups.map((g) => ({
                    ...g,
                    scenarios: g.scenarios.map((s) =>
                        s.id === scenarioId
                            ? { ...s, steps: [...s.steps, newStep] }
                            : s
                    ),
                })),
            }))
            setExpandedSteps((prev) => new Set([...prev, newStepId]))
            setHasUnsavedChanges(true)
        }, [])

        // Remove step from scenario
        const removeStep = useCallback((scenarioId: string, stepId: string) => {
            setEditedCollection((prev) => ({
                ...prev,
                scenarios: prev.scenarios.map((s) =>
                    s.id === scenarioId
                        ? {
                              ...s,
                              steps: s.steps.filter((st) => st.id !== stepId),
                          }
                        : s
                ),
                groups: prev.groups.map((g) => ({
                    ...g,
                    scenarios: g.scenarios.map((s) =>
                        s.id === scenarioId
                            ? {
                                  ...s,
                                  steps: s.steps.filter(
                                      (st) => st.id !== stepId
                                  ),
                              }
                            : s
                    ),
                })),
            }))
            setHasUnsavedChanges(true)
        }, [])

        // Move scenario up/down
        const moveScenario = useCallback(
            (scenarioId: string, direction: 'up' | 'down') => {
                setEditedCollection((prev) => {
                    const scenarios = [...prev.scenarios]
                    const index = scenarios.findIndex(
                        (s) => s.id === scenarioId
                    )
                    if (index === -1) return prev

                    const newIndex = direction === 'up' ? index - 1 : index + 1
                    if (newIndex < 0 || newIndex >= scenarios.length)
                        return prev
                    ;[scenarios[index], scenarios[newIndex]] = [
                        scenarios[newIndex],
                        scenarios[index],
                    ]
                    return { ...prev, scenarios }
                })
                setHasUnsavedChanges(true)
            },
            []
        )

        // Move step up/down within scenario
        const moveStep = useCallback(
            (scenarioId: string, stepId: string, direction: 'up' | 'down') => {
                setEditedCollection((prev) => ({
                    ...prev,
                    scenarios: prev.scenarios.map((s) => {
                        if (s.id !== scenarioId) return s
                        const steps = [...s.steps]
                        const index = steps.findIndex((st) => st.id === stepId)
                        if (index === -1) return s

                        const newIndex =
                            direction === 'up' ? index - 1 : index + 1
                        if (newIndex < 0 || newIndex >= steps.length) return s
                        ;[steps[index], steps[newIndex]] = [
                            steps[newIndex],
                            steps[index],
                        ]
                        return { ...s, steps }
                    }),
                    groups: prev.groups.map((g) => ({
                        ...g,
                        scenarios: g.scenarios.map((s) => {
                            if (s.id !== scenarioId) return s
                            const steps = [...s.steps]
                            const index = steps.findIndex(
                                (st) => st.id === stepId
                            )
                            if (index === -1) return s

                            const newIndex =
                                direction === 'up' ? index - 1 : index + 1
                            if (newIndex < 0 || newIndex >= steps.length)
                                return s
                            ;[steps[index], steps[newIndex]] = [
                                steps[newIndex],
                                steps[index],
                            ]
                            return { ...s, steps }
                        }),
                    })),
                }))
                setHasUnsavedChanges(true)
            },
            []
        )

        // Parse JSON and update collection
        const handleJsonChange = useCallback((text: string) => {
            setJsonText(text)
            try {
                const parsed = JSON.parse(text) as ParsedCollection
                // Basic validation
                if (!parsed.scenarios || !Array.isArray(parsed.scenarios)) {
                    throw new Error('Invalid format: missing scenarios array')
                }
                setEditedCollection(parsed)
                setJsonError(null)
                setHasUnsavedChanges(true)
            } catch (err) {
                setJsonError(
                    err instanceof Error ? err.message : 'Invalid JSON'
                )
            }
        }, [])

        // Apply changes (save to session)
        const handleApplyChanges = useCallback(() => {
            onApplyChanges(editedCollection)
            setHasUnsavedChanges(false)
        }, [editedCollection, onApplyChanges])

        // Download as file
        const handleDownload = useCallback(() => {
            const blob = new Blob([JSON.stringify(editedCollection, null, 2)], {
                type: 'application/json',
            })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = 'test-scenarios.json'
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            URL.revokeObjectURL(url)
        }, [editedCollection])

        // Copy JSON to clipboard
        const handleCopyJson = useCallback(async () => {
            try {
                await navigator.clipboard.writeText(
                    JSON.stringify(editedCollection, null, 2)
                )
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
            } catch (err) {
                logger.error('TestFileEditor', 'Failed to copy:', err)
            }
        }, [editedCollection])

        // Reset to original file
        const handleReset = useCallback(() => {
            onResetToFile()
            onClose()
        }, [onResetToFile, onClose])

        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
                <div className="w-full max-w-5xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 dark:border-slate-700">
                    {/* Header & Tabs Container */}
                    <div className="p-6 pb-0 shrink-0">
                        {/* Gradient Header */}
                        <div className="relative overflow-hidden rounded-xl p-4 -mx-2 -mt-2 bg-linear-to-r from-primary-500 to-primary-600">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                            <div className="relative flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                                        <FlaskConical className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <h2 className="font-display text-lg font-semibold text-white">
                                            {t(
                                                'accounting.testRunner.editTestFile',
                                                'Edit Test File'
                                            )}
                                        </h2>
                                        <p className="text-sm text-white/80 font-body">
                                            {collection.name} •{' '}
                                            {collection.scenarios.length}{' '}
                                            {t(
                                                'accounting.testRunner.scenarios',
                                                'scenarios'
                                            )}
                                            {hasSessionChanges && (
                                                <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-100 text-xs">
                                                    {t(
                                                        'accounting.testRunner.sessionEditsActive',
                                                        'session edits active'
                                                    )}
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
                                >
                                    <X className="w-4 h-4 text-white" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="flex items-center gap-1 px-6 py-3 border-b border-slate-200 dark:border-slate-700 shrink-0">
                        <button
                            type="button"
                            onClick={() => setActiveTab('form')}
                            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                                activeTab === 'form'
                                    ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-slate-700/50'
                            }`}
                        >
                            <FormInput className="w-4 h-4" />
                            {t(
                                'accounting.testRunner.formEditor',
                                'Form Editor'
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('json')}
                            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                                activeTab === 'json'
                                    ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-slate-700/50'
                            }`}
                        >
                            <Code className="w-4 h-4" />
                            {t(
                                'accounting.testRunner.jsonEditor',
                                'JSON Editor'
                            )}
                        </button>
                        <div className="flex-1" />
                        <button
                            type="button"
                            onClick={handleCopyJson}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                        >
                            {copied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                                <Copy className="w-3.5 h-3.5" />
                            )}
                            {copied ? 'Copied!' : 'Copy JSON'}
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-6">
                        {activeTab === 'form' ? (
                            <div className="space-y-4">
                                {/* Collection Info */}
                                <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                                    <Input
                                        label="Collection Name"
                                        value={editedCollection.name}
                                        onChange={(e) => {
                                            setEditedCollection((prev) => ({
                                                ...prev,
                                                name: e.target.value,
                                            }))
                                            setHasUnsavedChanges(true)
                                        }}
                                    />
                                    <Input
                                        label="Description"
                                        value={editedCollection.description}
                                        onChange={(e) => {
                                            setEditedCollection((prev) => ({
                                                ...prev,
                                                description: e.target.value,
                                            }))
                                            setHasUnsavedChanges(true)
                                        }}
                                    />
                                </div>

                                {/* Scenarios */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                            Scenarios (
                                            {editedCollection.scenarios.length})
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={addScenario}
                                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            Add Scenario
                                        </button>
                                    </div>

                                    {editedCollection.scenarios.map(
                                        (scenario, scenarioIndex) => (
                                            <div
                                                key={scenario.id}
                                                className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden"
                                            >
                                                {/* Scenario Header */}
                                                <div className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800/50">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            toggleScenario(
                                                                scenario.id
                                                            )
                                                        }
                                                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                                                    >
                                                        {expandedScenarios.has(
                                                            scenario.id
                                                        ) ? (
                                                            <ChevronDown className="w-4 h-4 text-slate-500" />
                                                        ) : (
                                                            <ChevronRight className="w-4 h-4 text-slate-500" />
                                                        )}
                                                    </button>
                                                    <span className="text-xs font-mono text-slate-400 w-6">
                                                        {scenarioIndex + 1}.
                                                    </span>
                                                    <span className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                                                        {scenario.name}
                                                    </span>
                                                    <span className="text-xs text-slate-500">
                                                        {scenario.steps.length}{' '}
                                                        steps
                                                    </span>
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                moveScenario(
                                                                    scenario.id,
                                                                    'up'
                                                                )
                                                            }
                                                            disabled={
                                                                scenarioIndex ===
                                                                0
                                                            }
                                                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-30"
                                                            title="Move up"
                                                        >
                                                            <GripVertical className="w-4 h-4 text-slate-400 rotate-90" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                removeScenario(
                                                                    scenario.id
                                                                )
                                                            }
                                                            className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/30 text-rose-500 transition-colors"
                                                            title="Remove scenario"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Scenario Content */}
                                                {expandedScenarios.has(
                                                    scenario.id
                                                ) && (
                                                    <div className="p-4 space-y-4">
                                                        {/* Scenario Fields */}
                                                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                                                            <Input
                                                                label="Name"
                                                                size="sm"
                                                                value={
                                                                    scenario.name
                                                                }
                                                                onChange={(e) =>
                                                                    updateScenario(
                                                                        scenario.id,
                                                                        'name',
                                                                        e.target
                                                                            .value
                                                                    )
                                                                }
                                                            />
                                                            <div>
                                                                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                                                                    Instrument
                                                                </label>
                                                                <Select
                                                                    value={
                                                                        scenario.instrument
                                                                    }
                                                                    onChange={(
                                                                        val
                                                                    ) =>
                                                                        updateScenario(
                                                                            scenario.id,
                                                                            'instrument',
                                                                            val as string
                                                                        )
                                                                    }
                                                                    options={
                                                                        instrumentOptions
                                                                    }
                                                                    size="sm"
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                                                                    Purpose
                                                                </label>
                                                                <Select
                                                                    value={
                                                                        scenario.purpose
                                                                    }
                                                                    onChange={(
                                                                        val
                                                                    ) =>
                                                                        updateScenario(
                                                                            scenario.id,
                                                                            'purpose',
                                                                            val as string
                                                                        )
                                                                    }
                                                                    options={
                                                                        purposeOptions
                                                                    }
                                                                    size="sm"
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                                                                    Mapping
                                                                </label>
                                                                <Select
                                                                    value={
                                                                        scenario.mapping
                                                                    }
                                                                    onChange={(
                                                                        val
                                                                    ) =>
                                                                        updateScenario(
                                                                            scenario.id,
                                                                            'mapping',
                                                                            val as string
                                                                        )
                                                                    }
                                                                    options={
                                                                        MAPPING_OPTIONS
                                                                    }
                                                                    size="sm"
                                                                />
                                                            </div>
                                                        </div>
                                                        <Input
                                                            label="Description"
                                                            size="sm"
                                                            value={
                                                                scenario.description
                                                            }
                                                            onChange={(e) =>
                                                                updateScenario(
                                                                    scenario.id,
                                                                    'description',
                                                                    e.target
                                                                        .value
                                                                )
                                                            }
                                                        />

                                                        {/* Steps */}
                                                        <div className="space-y-2">
                                                            <div className="flex items-center justify-between">
                                                                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                                    Steps
                                                                </h4>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        addStep(
                                                                            scenario.id
                                                                        )
                                                                    }
                                                                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 transition-colors"
                                                                >
                                                                    <Plus className="w-3 h-3" />
                                                                    Add Step
                                                                </button>
                                                            </div>

                                                            {scenario.steps.map(
                                                                (
                                                                    step,
                                                                    stepIndex
                                                                ) => (
                                                                    <div
                                                                        key={
                                                                            step.id
                                                                        }
                                                                        className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden"
                                                                    >
                                                                        {/* Step Header */}
                                                                        <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/30">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    toggleStep(
                                                                                        step.id
                                                                                    )
                                                                                }
                                                                                className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                                                                            >
                                                                                {expandedSteps.has(
                                                                                    step.id
                                                                                ) ? (
                                                                                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                                                                                ) : (
                                                                                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                                                                                )}
                                                                            </button>
                                                                            <span className="text-xs font-mono text-slate-400">
                                                                                {stepIndex +
                                                                                    1}

                                                                                .
                                                                            </span>
                                                                            <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">
                                                                                {
                                                                                    step.method
                                                                                }
                                                                            </span>
                                                                            <span className="flex-1 text-xs text-slate-600 dark:text-slate-300 truncate font-mono">
                                                                                {
                                                                                    step.endpoint
                                                                                }
                                                                            </span>
                                                                            <div className="flex items-center gap-1">
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        moveStep(
                                                                                            scenario.id,
                                                                                            step.id,
                                                                                            'up'
                                                                                        )
                                                                                    }
                                                                                    disabled={
                                                                                        stepIndex ===
                                                                                        0
                                                                                    }
                                                                                    className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-30"
                                                                                >
                                                                                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 rotate-180" />
                                                                                </button>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        moveStep(
                                                                                            scenario.id,
                                                                                            step.id,
                                                                                            'down'
                                                                                        )
                                                                                    }
                                                                                    disabled={
                                                                                        stepIndex ===
                                                                                        scenario
                                                                                            .steps
                                                                                            .length -
                                                                                            1
                                                                                    }
                                                                                    className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-30"
                                                                                >
                                                                                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                                                                                </button>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        removeStep(
                                                                                            scenario.id,
                                                                                            step.id
                                                                                        )
                                                                                    }
                                                                                    className="p-0.5 rounded hover:bg-rose-100 dark:hover:bg-rose-900/30 text-rose-500 transition-colors"
                                                                                >
                                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                                </button>
                                                                            </div>
                                                                        </div>

                                                                        {/* Step Content */}
                                                                        {expandedSteps.has(
                                                                            step.id
                                                                        ) && (
                                                                            <div className="p-3 space-y-3">
                                                                                <div className="grid grid-cols-3 gap-3">
                                                                                    <Input
                                                                                        label="Name"
                                                                                        size="sm"
                                                                                        value={
                                                                                            step.name
                                                                                        }
                                                                                        onChange={(
                                                                                            e
                                                                                        ) =>
                                                                                            updateStep(
                                                                                                scenario.id,
                                                                                                step.id,
                                                                                                'name',
                                                                                                e
                                                                                                    .target
                                                                                                    .value
                                                                                            )
                                                                                        }
                                                                                    />
                                                                                    <div>
                                                                                        <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                                                                                            Method
                                                                                        </label>
                                                                                        <Select
                                                                                            value={
                                                                                                step.method
                                                                                            }
                                                                                            onChange={(
                                                                                                val
                                                                                            ) =>
                                                                                                updateStep(
                                                                                                    scenario.id,
                                                                                                    step.id,
                                                                                                    'method',
                                                                                                    val as string
                                                                                                )
                                                                                            }
                                                                                            options={
                                                                                                METHOD_OPTIONS
                                                                                            }
                                                                                            size="sm"
                                                                                        />
                                                                                    </div>
                                                                                    <Input
                                                                                        label="Endpoint"
                                                                                        size="sm"
                                                                                        value={
                                                                                            step.endpoint
                                                                                        }
                                                                                        onChange={(
                                                                                            e
                                                                                        ) =>
                                                                                            updateStep(
                                                                                                scenario.id,
                                                                                                step.id,
                                                                                                'endpoint',
                                                                                                e
                                                                                                    .target
                                                                                                    .value
                                                                                            )
                                                                                        }
                                                                                        inputClassName="font-mono text-xs"
                                                                                    />
                                                                                </div>
                                                                                <Textarea
                                                                                    label="Request Body (JSON)"
                                                                                    value={
                                                                                        step.bodyTemplate
                                                                                    }
                                                                                    onChange={(
                                                                                        e
                                                                                    ) =>
                                                                                        updateStep(
                                                                                            scenario.id,
                                                                                            step.id,
                                                                                            'bodyTemplate',
                                                                                            e
                                                                                                .target
                                                                                                .value
                                                                                        )
                                                                                    }
                                                                                    rows={
                                                                                        8
                                                                                    }
                                                                                    inputClassName="font-mono text-xs"
                                                                                    spellCheck={
                                                                                        false
                                                                                    }
                                                                                />
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )
                                                            )}

                                                            {scenario.steps
                                                                .length ===
                                                                0 && (
                                                                <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-4">
                                                                    No steps.
                                                                    Click "Add
                                                                    Step" to
                                                                    create one.
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    )}

                                    {editedCollection.scenarios.length ===
                                        0 && (
                                        <div className="text-center py-8 text-slate-400 dark:text-slate-500">
                                            <p className="text-sm">
                                                No scenarios. Click "Add
                                                Scenario" to create one.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            /* JSON Editor */
                            <div className="space-y-2">
                                {jsonError && (
                                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800">
                                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                                        <span className="text-xs text-rose-700 dark:text-rose-400">
                                            {jsonError}
                                        </span>
                                    </div>
                                )}
                                <Textarea
                                    value={jsonText}
                                    onChange={(e) =>
                                        handleJsonChange(e.target.value)
                                    }
                                    inputClassName="h-[500px] font-mono text-xs resize-none"
                                    spellCheck={false}
                                />
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={handleReset}
                                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            >
                                <RotateCcw className="w-4 h-4" />
                                {t(
                                    'accounting.testRunner.resetToFile',
                                    'Reset to File'
                                )}
                            </button>
                            {hasUnsavedChanges && (
                                <span className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    Unsaved changes
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={handleDownload}
                                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            >
                                <Download className="w-4 h-4" />
                                {t(
                                    'accounting.testRunner.downloadFile',
                                    'Download File'
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={handleApplyChanges}
                                disabled={!!jsonError}
                                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors disabled:opacity-50"
                            >
                                <Save className="w-4 h-4" />
                                {t(
                                    'accounting.testRunner.applyToSession',
                                    'Apply to Session'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )
    }
)

export default TestFileEditor
