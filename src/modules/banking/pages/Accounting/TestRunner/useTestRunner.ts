/**
 * useTestRunner Hook
 * Loads Postman collection and manages test execution
 */

import { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { logger } from '@/utils/logger'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import type {
    ScenarioExecution,
    StepResult,
    StepStatus,
    BatchExecution,
    ScenarioResult,
} from './types'
import { DEFAULT_VARIABLES, getCurrentDate } from './types'
import {
    parsePostmanCollection,
    interpolateBody,
    extractValueByPath,
    type ParsedCollection,
    type ParsedScenario,
    type ParsedStep,
} from './postmanParser'

const STORAGE_KEY = 'accounting-test-variables'
const SESSION_EDITS_KEY = 'accounting-test-session-edits'

/** Result of executing a single step */
interface StepExecutionResult {
    result: StepResult
    extractedVars: Record<string, string>
}

/**
 * Execute a single test step and return the result
 * Shared logic between runScenario and runAllScenarios
 * @param step - The step to execute
 * @param collectionVars - Collection-level variables
 * @param runtimeVars - Runtime variables (extracted from previous steps)
 * @param signal - Optional AbortSignal for request cancellation
 */
async function executeStep(
    step: ParsedStep,
    collectionVars: Record<string, string>,
    runtimeVars: Record<string, string>,
    signal?: AbortSignal
): Promise<StepExecutionResult> {
    const startTime = Date.now()
    const extractedVars: Record<string, string> = {}

    try {
        const body = interpolateBody(
            step.bodyTemplate,
            collectionVars,
            runtimeVars
        )
        const response = await apiClient.post<Record<string, unknown>>(
            step.endpoint,
            body,
            { suppressToast: true, signal }
        )

        const duration = Date.now() - startTime
        const responseData = response.data
        const statusCode =
            (responseData?.statusCode as number) ?? response.status
        const isSuccess = statusCode === 200

        if (isSuccess) {
            // Extract all variables defined in Postman test script
            if (step.variableExtractions.length > 0 && responseData) {
                for (const extraction of step.variableExtractions) {
                    const value = extractValueByPath(
                        responseData,
                        extraction.responsePath
                    )
                    if (value) {
                        extractedVars[extraction.variableName] = value
                        // Also store without prefix for convenience (e.g., "receiptid")
                        const fieldName = extraction.responsePath
                            .split('.')
                            .pop()
                        if (fieldName) {
                            extractedVars[fieldName] = value
                        }
                    }
                }
            }

            return {
                result: {
                    stepId: step.id,
                    status: 'success',
                    response: responseData,
                    duration,
                },
                extractedVars,
            }
        }

        // Check for skippable errors
        const messages = responseData?.message as
            | Array<{ key: string }>
            | undefined
        const isSkippable = messages?.some(
            (m) => m.key === 'RECEIPTSTATUSCHANGENOTALLOWED'
        )

        if (isSkippable) {
            return {
                result: {
                    stepId: step.id,
                    status: 'skipped',
                    response: responseData,
                    error: messages?.[0]?.key,
                    duration,
                },
                extractedVars,
            }
        }

        return {
            result: {
                stepId: step.id,
                status: 'error',
                response: responseData,
                error: messages?.[0]?.key || `Status ${statusCode}`,
                duration,
            },
            extractedVars,
        }
    } catch (error) {
        const duration = Date.now() - startTime

        // Handle aborted requests gracefully
        if (error instanceof Error && error.name === 'AbortError') {
            return {
                result: {
                    stepId: step.id,
                    status: 'skipped',
                    error: 'Request cancelled',
                    duration,
                },
                extractedVars,
            }
        }

        const apiError = error as Error & {
            apiMessages?: Array<{ key: string; value: string }>
        }
        const errorMessage = apiError.message || 'Request failed'
        const apiMessages = apiError.apiMessages

        // Check for skippable errors by key
        const isSkippable =
            apiMessages?.some(
                (m) =>
                    m.key === 'RECEIPTSTATUSCHANGENOTALLOWED' ||
                    m.key?.includes('STATUSCHANGENOTALLOWED') ||
                    m.key?.includes('STATUSNOTALLOWED')
            ) ?? false

        if (isSkippable) {
            return {
                result: {
                    stepId: step.id,
                    status: 'skipped',
                    error: apiMessages?.[0]?.key || errorMessage,
                    duration,
                },
                extractedVars,
            }
        }

        return {
            result: {
                stepId: step.id,
                status: 'error',
                error: apiMessages?.[0]?.key || errorMessage,
                duration,
            },
            extractedVars,
        }
    }
}

// Test category configuration
export type TestCategory =
    | 'receipt'
    | 'policy'
    | 'claim'
    | 'ri'
    | 'commission'
    | 'payout'
    | 'stamp'
    | 'urr'

/**
 * API type determines how entity IDs are extracted:
 * - 'receipt': SaveReceipt flow - extract receiptid from Postman test script variable extractions
 * - 'postaccounting': PostAccountingEntries - extract accountsentryid from response.accountsentryid
 */
export type ApiType = 'receipt' | 'postaccounting'

export interface TestCategoryConfig {
    id: TestCategory
    label: string
    file: string
    enabled: boolean
    /** API type determines extraction logic */
    apiType: ApiType
    /** Label for the extracted entity ID */
    entityIdLabel: string
}

export const TEST_CATEGORIES: TestCategoryConfig[] = [
    {
        id: 'receipt',
        label: 'Receipt',
        file: '/test-data/receipt-test-scenarios.json',
        enabled: true,
        apiType: 'receipt',
        entityIdLabel: 'Receipt ID',
    },
    {
        id: 'policy',
        label: 'Policy',
        file: '/test-data/policy-test-scenarios.json',
        enabled: false,
        apiType: 'postaccounting',
        entityIdLabel: 'Accounting Entry',
    },
    {
        id: 'claim',
        label: 'Claim',
        file: '/test-data/claim-test-scenarios.json',
        enabled: true,
        apiType: 'postaccounting',
        entityIdLabel: 'Accounting Entry',
    },
    {
        id: 'ri',
        label: 'RI',
        file: '/test-data/ri-accounting-test-scenarios.json',
        enabled: true,
        apiType: 'postaccounting',
        entityIdLabel: 'Accounting Entry',
    },
    {
        id: 'commission',
        label: 'Commission',
        file: '/test-data/commission-test-scenarios.json',
        enabled: true,
        apiType: 'postaccounting',
        entityIdLabel: 'Accounting Entry',
    },
    {
        id: 'payout',
        label: 'Payout',
        file: '/test-data/payout-test-scenarios.json',
        enabled: false,
        apiType: 'postaccounting',
        entityIdLabel: 'Accounting Entry',
    },
    {
        id: 'stamp',
        label: 'Stamp',
        file: '/test-data/stamp-test-scenarios.json',
        enabled: false,
        apiType: 'postaccounting',
        entityIdLabel: 'Accounting Entry',
    },
    {
        id: 'urr',
        label: 'URR',
        file: '/test-data/urr-test-scenarios.json',
        enabled: false,
        apiType: 'postaccounting',
        entityIdLabel: 'Accounting Entry',
    },
]

/** Extract accountsentryid from PostAccountingEntries response */
function extractAccountingEntryId(
    responseData: Record<string, unknown>
): string | undefined {
    return extractValueByPath(responseData, 'response.accountsentryid')
}

export interface UseTestRunnerReturn {
    // Category
    activeCategory: TestCategory
    setActiveCategory: (category: TestCategory) => void
    categories: TestCategoryConfig[]
    /** Active category config with entity type info */
    activeCategoryConfig: TestCategoryConfig | undefined

    // Collection data
    collection: ParsedCollection | null
    isLoading: boolean
    loadError: string | null

    // Variables
    variables: Record<string, string>
    setVariables: React.Dispatch<React.SetStateAction<Record<string, string>>>
    updateVariable: (key: string, value: string) => void
    saveVariables: () => void
    resetVariablesToDefaults: () => void
    hasUnsavedChanges: boolean

    // Execution
    execution: ScenarioExecution | null
    isRunning: boolean
    runScenario: (scenario: ParsedScenario) => Promise<void>
    stopExecution: () => void
    resetExecution: () => void
    getStepStatus: (stepId: string) => StepStatus

    // Batch execution (Run All)
    batchExecution: BatchExecution | null
    isRunningAll: boolean
    runAllScenarios: () => Promise<void>
    stopBatchExecution: () => void
    resetBatchExecution: () => void
    getScenarioStatus: (scenarioId: string) => ScenarioResult | undefined

    // Scenario selection for batch run
    selectedScenarioIds: Set<string>
    toggleScenarioSelection: (scenarioId: string) => void
    selectAllScenarios: () => void
    deselectAllScenarios: () => void
    selectedCount: number

    // Session edits (test file)
    hasSessionEdits: boolean
    applySessionEdits: (collection: ParsedCollection) => void
    resetToOriginalFile: () => void

    // Reload
    reloadCollection: () => Promise<void>
}

export function useTestRunner(): UseTestRunnerReturn {
    // Category state
    const [activeCategory, setActiveCategoryState] =
        useState<TestCategory>('receipt')

    const [collection, setCollection] = useState<ParsedCollection | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [loadError, setLoadError] = useState<string | null>(null)

    const [variables, setVariables] =
        useState<Record<string, string>>(DEFAULT_VARIABLES)
    const [savedVariables, setSavedVariables] = useState<
        Record<string, string>
    >({})
    const [execution, setExecution] = useState<ScenarioExecution | null>(null)
    const [isRunning, setIsRunning] = useState(false)

    // Use refs for stop flags so they can be checked during async execution
    const stopRequestedRef = useRef(false)
    // AbortController for cancelling in-flight API requests
    const abortControllerRef = useRef<AbortController | null>(null)

    // Batch execution state
    const [batchExecution, setBatchExecution] = useState<BatchExecution | null>(
        null
    )
    const [isRunningAll, setIsRunningAll] = useState(false)
    const batchStopRequestedRef = useRef(false)
    // AbortController for batch execution
    const batchAbortControllerRef = useRef<AbortController | null>(null)

    // Scenario selection for batch run (default: all selected)
    const [selectedScenarioIds, setSelectedScenarioIds] = useState<Set<string>>(
        new Set()
    )

    // Store file defaults for reset functionality
    const fileDefaultsRef = useRef<Record<string, string>>({})

    // Session edits - store original file collection for reset
    const [hasSessionEdits, setHasSessionEdits] = useState(false)
    const originalCollectionRef = useRef<ParsedCollection | null>(null)

    // Load collection for the specified category
    const loadCollection = useCallback(async (category: TestCategory) => {
        const categoryConfig = TEST_CATEGORIES.find((c) => c.id === category)
        if (!categoryConfig) {
            setLoadError('Category not found')
            return
        }

        if (!categoryConfig.enabled) {
            setCollection(null)
            setLoadError(null)
            setIsLoading(false)
            return
        }

        setIsLoading(true)
        setLoadError(null)

        try {
            const response = await fetch(categoryConfig.file)
            if (!response.ok) {
                throw new Error(`Failed to load: ${response.status}`)
            }

            const data = await response.json()
            const parsed = parsePostmanCollection(data)

            // Build file defaults (from JSON + runtime config)
            const config = getSelectedConfig()
            const fileDefaults: Record<string, string> = {
                ...DEFAULT_VARIABLES,
                ...parsed.variables,
                effectivedate: getCurrentDate(),
                companycode: config.companycode,
                regcode: config.regcode,
            }
            fileDefaultsRef.current = fileDefaults

            // Check for saved variables in sessionStorage
            let savedVars: Record<string, string> = {}
            try {
                const stored = sessionStorage.getItem(STORAGE_KEY)
                if (stored) {
                    savedVars = JSON.parse(stored)
                }
            } catch {
                // Ignore sessionStorage errors
            }

            // Merge: file defaults -> saved vars -> runtime config (runtime always wins)
            const mergedVars: Record<string, string> = {
                ...fileDefaults,
                ...savedVars,
                // Always use current runtime config
                effectivedate: getCurrentDate(),
                companycode: config.companycode,
                regcode: config.regcode,
            }

            setVariables(mergedVars)
            setSavedVariables(savedVars)

            // Store original collection for reset functionality
            originalCollectionRef.current = parsed

            // Check for session edits in sessionStorage
            let collectionToUse = parsed
            try {
                const storedEdits = sessionStorage.getItem(
                    `${SESSION_EDITS_KEY}-${category}`
                )
                if (storedEdits) {
                    const sessionData = JSON.parse(storedEdits) as {
                        collection: ParsedCollection
                        timestamp: number
                    }
                    collectionToUse = sessionData.collection
                    setHasSessionEdits(true)
                } else {
                    setHasSessionEdits(false)
                }
            } catch {
                setHasSessionEdits(false)
            }

            setCollection(collectionToUse)
            // Select all scenarios by default
            setSelectedScenarioIds(
                new Set(collectionToUse.scenarios.map((s) => s.id))
            )
        } catch (err) {
            setLoadError(
                err instanceof Error ? err.message : 'Failed to load collection'
            )
        } finally {
            setIsLoading(false)
        }
    }, [])

    // Load initial category on mount
    useEffect(() => {
        loadCollection(activeCategory)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []) // Only run on mount - category changes are handled by setActiveCategory

    // Set active category and reload collection
    const setActiveCategory = useCallback(
        (category: TestCategory) => {
            if (category === activeCategory) return
            setActiveCategoryState(category)
            // Reset execution state when switching categories
            setExecution(null)
            setBatchExecution(null)
            setIsRunning(false)
            setIsRunningAll(false)
            // Load the new category's collection
            loadCollection(category)
        },
        [activeCategory, loadCollection]
    ) // loadCollection is stable (empty deps)

    const updateVariable = useCallback((key: string, value: string) => {
        setVariables((prev) => ({ ...prev, [key]: value }))
    }, [])

    // Save variables to sessionStorage
    const saveVariables = useCallback(() => {
        // Only save user-configurable variables (exclude system vars)
        const systemVars = [
            'baseUrl',
            'regcode',
            'companycode',
            'effectivedate',
        ]
        const varsToSave: Record<string, string> = {}

        Object.entries(variables).forEach(([key, value]) => {
            if (!systemVars.includes(key)) {
                varsToSave[key] = value
            }
        })

        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(varsToSave))
            setSavedVariables(varsToSave)
        } catch {
            // Ignore sessionStorage errors
        }
    }, [variables])

    // Reset variables to file defaults
    const resetVariablesToDefaults = useCallback(() => {
        const config = getSelectedConfig()
        const defaults: Record<string, string> = {
            ...fileDefaultsRef.current,
            effectivedate: getCurrentDate(),
            companycode: config.companycode,
            regcode: config.regcode,
        }

        setVariables(defaults)
        setSavedVariables({})

        try {
            sessionStorage.removeItem(STORAGE_KEY)
        } catch {
            // Ignore sessionStorage errors
        }
    }, [])

    // Check if there are unsaved changes (memoized to avoid recomputing on every render)
    const hasUnsavedChanges = useMemo(() => {
        const systemVars = [
            'baseUrl',
            'regcode',
            'companycode',
            'effectivedate',
        ]
        const userVars = Object.entries(variables).filter(
            ([key]) => !systemVars.includes(key)
        )

        for (const [key, value] of userVars) {
            if (
                savedVariables[key] !== value &&
                fileDefaultsRef.current[key] !== value
            ) {
                return true
            }
        }
        return false
    }, [variables, savedVariables])

    // Scenario selection functions
    const toggleScenarioSelection = useCallback((scenarioId: string) => {
        setSelectedScenarioIds((prev) => {
            const next = new Set(prev)
            if (next.has(scenarioId)) {
                next.delete(scenarioId)
            } else {
                next.add(scenarioId)
            }
            return next
        })
    }, [])

    const selectAllScenarios = useCallback(() => {
        if (collection) {
            setSelectedScenarioIds(
                new Set(collection.scenarios.map((s) => s.id))
            )
        }
    }, [collection])

    const deselectAllScenarios = useCallback(() => {
        setSelectedScenarioIds(new Set())
    }, [])

    const selectedCount = selectedScenarioIds.size

    const runScenario = useCallback(
        async (scenario: ParsedScenario) => {
            setIsRunning(true)
            stopRequestedRef.current = false

            // Get category config for entity extraction
            const categoryConfig = TEST_CATEGORIES.find(
                (c) => c.id === activeCategory
            )

            // Create new AbortController for this execution
            abortControllerRef.current = new AbortController()
            const { signal } = abortControllerRef.current

            const runtimeVars: Record<string, string> = {}

            setExecution({
                scenarioId: scenario.id,
                status: 'running',
                currentStepIndex: 0,
                stepResults: [],
                startTime: Date.now(),
            })

            for (let i = 0; i < scenario.steps.length; i++) {
                if (stopRequestedRef.current || signal.aborted) {
                    setExecution((prev) =>
                        prev ? { ...prev, status: 'failed' } : null
                    )
                    break
                }

                const step = scenario.steps[i]
                setExecution((prev) =>
                    prev ? { ...prev, currentStepIndex: i } : null
                )

                // Add running step placeholder
                setExecution((prev) => {
                    if (!prev) return null
                    return {
                        ...prev,
                        stepResults: [
                            ...prev.stepResults,
                            { stepId: step.id, status: 'running' },
                        ],
                    }
                })

                // Execute step using shared logic with abort signal
                const { result: stepResult, extractedVars } = await executeStep(
                    step,
                    variables,
                    runtimeVars,
                    signal
                )

                // Merge extracted variables into runtime vars
                Object.assign(runtimeVars, extractedVars)

                // Extract entity ID based on apiType
                if (categoryConfig?.apiType === 'receipt') {
                    // Receipt flow: extract receiptid from test script variables
                    if (runtimeVars.receiptid) {
                        setExecution((prev) =>
                            prev
                                ? { ...prev, receiptId: runtimeVars.receiptid }
                                : null
                        )
                    }
                } else if (
                    categoryConfig?.apiType === 'postaccounting' &&
                    stepResult.response
                ) {
                    // PostAccountingEntries: extract accountsentryid from response
                    const entryId = extractAccountingEntryId(
                        stepResult.response
                    )
                    if (entryId) {
                        setExecution((prev) =>
                            prev
                                ? { ...prev, accountingEntryId: entryId }
                                : null
                        )
                    }
                }

                // Update step result
                setExecution((prev) => {
                    if (!prev) return null
                    const results = [...prev.stepResults]
                    results[results.length - 1] = stepResult
                    return { ...prev, stepResults: results }
                })

                // Stop on error
                if (stepResult.status === 'error') {
                    setExecution((prev) =>
                        prev
                            ? {
                                  ...prev,
                                  status: 'failed',
                                  endTime: Date.now(),
                              }
                            : null
                    )
                    setIsRunning(false)
                    return
                }
            }

            // Mark completed
            setExecution((prev) =>
                prev
                    ? {
                          ...prev,
                          status: 'completed',
                          endTime: Date.now(),
                      }
                    : null
            )
            setIsRunning(false)
        },
        [variables, activeCategory]
    )

    const stopExecution = useCallback(() => {
        stopRequestedRef.current = true
        // Abort any in-flight requests
        abortControllerRef.current?.abort()
        setIsRunning(false)
    }, [])

    const resetExecution = useCallback(() => {
        setExecution(null)
        setIsRunning(false)
        stopRequestedRef.current = false
        abortControllerRef.current = null
    }, [])

    const getStepStatus = useCallback(
        (stepId: string): StepStatus => {
            if (!execution) return 'pending'
            const result = execution.stepResults.find(
                (r) => r.stepId === stepId
            )
            return result?.status || 'pending'
        },
        [execution]
    )

    // Run selected scenarios sequentially
    const runAllScenarios = useCallback(async () => {
        if (!collection) return

        // Get category config for entity extraction
        const categoryConfig = TEST_CATEGORIES.find(
            (c) => c.id === activeCategory
        )

        // Filter to only selected scenarios
        const scenarios = collection.scenarios.filter((s) =>
            selectedScenarioIds.has(s.id)
        )
        if (scenarios.length === 0) return

        setIsRunningAll(true)
        batchStopRequestedRef.current = false

        // Create new AbortController for batch execution
        batchAbortControllerRef.current = new AbortController()
        const { signal } = batchAbortControllerRef.current

        const batch: BatchExecution = {
            status: 'running',
            totalScenarios: scenarios.length,
            completedCount: 0,
            passedCount: 0,
            failedCount: 0,
            currentScenarioIndex: 0,
            results: [],
            startTime: Date.now(),
        }

        setBatchExecution(batch)

        for (let i = 0; i < scenarios.length; i++) {
            if (batchStopRequestedRef.current || signal.aborted) {
                setBatchExecution((prev) =>
                    prev
                        ? { ...prev, status: 'stopped', endTime: Date.now() }
                        : null
                )
                break
            }

            const scenario = scenarios[i]
            setBatchExecution((prev) =>
                prev ? { ...prev, currentScenarioIndex: i } : null
            )

            // Mark scenario as running
            const runningResult: ScenarioResult = {
                scenarioId: scenario.id,
                status: 'running',
            }
            setBatchExecution((prev) => {
                if (!prev) return null
                const results = [...prev.results, runningResult]
                return { ...prev, results }
            })

            const startTime = Date.now()
            let scenarioStatus: ScenarioResult['status'] = 'completed'
            let receiptId: string | undefined
            let accountingEntryId: string | undefined
            let error: string | undefined
            const runtimeVars: Record<string, string> = {}
            const stepResults: StepResult[] = []

            // Run all steps for this scenario
            for (let stepIdx = 0; stepIdx < scenario.steps.length; stepIdx++) {
                const step = scenario.steps[stepIdx]

                if (batchStopRequestedRef.current || signal.aborted) {
                    scenarioStatus = 'skipped'
                    // Mark remaining steps as pending
                    for (let j = stepIdx; j < scenario.steps.length; j++) {
                        stepResults.push({
                            stepId: scenario.steps[j].id,
                            status: 'pending',
                        })
                    }
                    break
                }

                // Execute step using shared logic with abort signal
                const { result: stepResult, extractedVars } = await executeStep(
                    step,
                    variables,
                    runtimeVars,
                    signal
                )

                // Merge extracted variables into runtime vars
                Object.assign(runtimeVars, extractedVars)

                // Extract entity ID based on apiType
                if (categoryConfig?.apiType === 'receipt') {
                    // Receipt flow: extract receiptid from test script variables
                    if (runtimeVars.receiptid) {
                        receiptId = runtimeVars.receiptid
                    }
                } else if (
                    categoryConfig?.apiType === 'postaccounting' &&
                    stepResult.response
                ) {
                    // PostAccountingEntries: extract accountsentryid from response
                    const entryId = extractAccountingEntryId(
                        stepResult.response
                    )
                    if (entryId) {
                        accountingEntryId = entryId
                    }
                }

                stepResults.push(stepResult)

                // Break on error
                if (stepResult.status === 'error') {
                    scenarioStatus = 'failed'
                    error = stepResult.error
                    // Mark remaining steps as pending
                    for (let j = stepIdx + 1; j < scenario.steps.length; j++) {
                        stepResults.push({
                            stepId: scenario.steps[j].id,
                            status: 'pending',
                        })
                    }
                    break
                }
            }

            const duration = Date.now() - startTime

            // Update scenario result with step details
            setBatchExecution((prev) => {
                if (!prev) return null
                const results = [...prev.results]
                results[results.length - 1] = {
                    scenarioId: scenario.id,
                    status: scenarioStatus,
                    receiptId,
                    accountingEntryId,
                    duration,
                    error,
                    stepResults,
                }
                return {
                    ...prev,
                    results,
                    completedCount: prev.completedCount + 1,
                    passedCount:
                        prev.passedCount +
                        (scenarioStatus === 'completed' ? 1 : 0),
                    failedCount:
                        prev.failedCount +
                        (scenarioStatus === 'failed' ? 1 : 0),
                }
            })
        }

        setBatchExecution((prev) =>
            prev
                ? {
                      ...prev,
                      status: batchStopRequestedRef.current
                          ? 'stopped'
                          : 'completed',
                      endTime: Date.now(),
                  }
                : null
        )
        setIsRunningAll(false)
    }, [collection, variables, selectedScenarioIds, activeCategory])

    const stopBatchExecution = useCallback(() => {
        batchStopRequestedRef.current = true
        // Abort any in-flight requests
        batchAbortControllerRef.current?.abort()
        setIsRunningAll(false)
    }, [])

    const resetBatchExecution = useCallback(() => {
        setBatchExecution(null)
        setIsRunningAll(false)
        batchStopRequestedRef.current = false
        batchAbortControllerRef.current = null
    }, [])

    const getScenarioStatus = useCallback(
        (scenarioId: string): ScenarioResult | undefined => {
            return batchExecution?.results.find(
                (r) => r.scenarioId === scenarioId
            )
        },
        [batchExecution]
    )

    // Wrapper for reloading current category
    const reloadCollection = useCallback(() => {
        return loadCollection(activeCategory)
    }, [activeCategory, loadCollection])

    // Apply session edits to collection and save to sessionStorage
    const applySessionEdits = useCallback(
        (editedCollection: ParsedCollection) => {
            setCollection(editedCollection)
            setSelectedScenarioIds(
                new Set(editedCollection.scenarios.map((s) => s.id))
            )
            setHasSessionEdits(true)
            // Save to sessionStorage
            try {
                sessionStorage.setItem(
                    `${SESSION_EDITS_KEY}-${activeCategory}`,
                    JSON.stringify({
                        collection: editedCollection,
                        timestamp: Date.now(),
                    })
                )
            } catch (err) {
                logger.error(
                    'useTestRunner',
                    'Failed to save session edits:',
                    err
                )
            }
        },
        [activeCategory]
    )

    // Reset to original file (discard session edits)
    const resetToOriginalFile = useCallback(() => {
        // Remove from sessionStorage
        try {
            sessionStorage.removeItem(`${SESSION_EDITS_KEY}-${activeCategory}`)
        } catch {
            // Ignore
        }
        setHasSessionEdits(false)
        // Reload from file
        loadCollection(activeCategory)
    }, [activeCategory, loadCollection])

    // Cleanup: abort any in-flight requests when the hook unmounts
    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort()
            batchAbortControllerRef.current?.abort()
        }
    }, [])

    return {
        // Category
        activeCategory,
        setActiveCategory,
        categories: TEST_CATEGORIES,
        activeCategoryConfig: TEST_CATEGORIES.find(
            (c) => c.id === activeCategory
        ),
        // Collection
        collection,
        isLoading,
        loadError,
        // Variables
        variables,
        setVariables,
        updateVariable,
        saveVariables,
        resetVariablesToDefaults,
        hasUnsavedChanges,
        // Single execution
        execution,
        isRunning,
        runScenario,
        stopExecution,
        resetExecution,
        getStepStatus,
        // Batch execution
        batchExecution,
        isRunningAll,
        runAllScenarios,
        stopBatchExecution,
        resetBatchExecution,
        getScenarioStatus,
        // Scenario selection
        selectedScenarioIds,
        toggleScenarioSelection,
        selectAllScenarios,
        deselectAllScenarios,
        selectedCount,
        // Session edits
        hasSessionEdits,
        applySessionEdits,
        resetToOriginalFile,
        // Reload
        reloadCollection,
    }
}

export default useTestRunner
